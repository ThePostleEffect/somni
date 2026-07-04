import { resolveStageAudio } from '../domain/journeyBlocks';
import type { AmbientLayer, BinauralSettings, ImportedMixSource, SomniSession } from '../domain/types';
import { logSoundDiagnostic, type SoundDiagnosticReport } from './audioDiagnostics';

export type AudioSourceRef = string | number;

export interface ManagedAudioPlayer {
  loop: boolean;
  volume: number;
  duration?: number;
  currentTime?: number;
  play(): void;
  pause(): void;
  replace(source: AudioSourceRef): void;
  seekTo(seconds: number): Promise<void>;
  updateTone?(settings: BinauralSettings): void;
  remove?(): void;
}

export interface LayerLoopConfig {
  loopMode: 'crossfade' | 'normal' | 'procedural';
  crossfadeSeconds: number;
  durationSeconds?: number;
}

interface AudioDependencies {
  createPlayer(source: AudioSourceRef): ManagedAudioPlayer;
  createTonePlayer?: (settings: BinauralSettings) => ManagedAudioPlayer;
  createProceduralLayerPlayer?: (layer: AmbientLayer, config: LayerLoopConfig) => ManagedAudioPlayer | undefined;
  resolveToneSource(settings: BinauralSettings): AudioSourceRef;
  resolveLayerSource(layer: AmbientLayer): AudioSourceRef;
  resolveLayerLoopConfig?: (layer: AmbientLayer) => LayerLoopConfig;
  resolveLayerDiagnosticReport?: (layer: AmbientLayer, source: AudioSourceRef, config: LayerLoopConfig, assignedVolume: number, playbackStarted: boolean) => SoundDiagnosticReport;
  resolveImportedSource?: (layer: ImportedMixSource) => AudioSourceRef;
  retainToneSource?: (source: AudioSourceRef) => void;
  releaseToneSource?: (source: AudioSourceRef) => void;
}

export interface SomniAudioEngine {
  play(session: SomniSession): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  fadeOut(durationMs?: number): Promise<void>;
}

const LIVE_LAYER_RAMP_MS = 250;
const DEFAULT_LAYER_FADE_IN_MS = 2000;
const JOURNEY_STAGE_CROSSFADE_MS = 4000;

export function createSomniAudioEngine(dependencies: AudioDependencies): SomniAudioEngine {
  const players = new Map<string, { player: ManagedAudioPlayer; source: AudioSourceRef }>();
  const ambientLoops = new Map<string, { keys: [string, string]; source: AudioSourceRef; activeIndex: 0 | 1; targetVolume: number; durationMs: number; crossfadeMs: number }>();
  let activePlayerKeys = new Set<string>();
  let timers: Array<ReturnType<typeof setTimeout>> = [];
  let timelineResolves: Array<() => void> = [];
  let toneSequence = 0;
  let activeToneKey = 'tone:0';

  function getPlayer(key: string, source: AudioSourceRef) {
    const existing = players.get(key);
    if (existing) {
      if (existing.source !== source) {
        existing.player.replace(source);
        existing.source = source;
      }
      return existing.player;
    }
    const player = dependencies.createPlayer(source);
    players.set(key, { player, source });
    return player;
  }

  function ignoreCleanupError(action: () => void | Promise<void>) {
    try {
      const result = action();
      if (result instanceof Promise) void result.catch(() => undefined);
    } catch {
      // Best-effort player cleanup should be idempotent during rapid retunes.
    }
  }

  function releasePlayer(key: string) {
    const entry = players.get(key);
    if (!entry) return;
    players.delete(key);
    activePlayerKeys.delete(key);
    if (key.startsWith('tone:')) dependencies.releaseToneSource?.(entry.source);
    ignoreCleanupError(() => { entry.player.volume = 0; });
    ignoreCleanupError(() => entry.player.pause());
    ignoreCleanupError(() => entry.player.seekTo(0));
    ignoreCleanupError(() => entry.player.remove?.());
  }

  function isProceduralSource(source: AudioSourceRef) {
    return typeof source === 'string' && source.startsWith('procedural://');
  }

  function shouldHardRelease(key: string, source: AudioSourceRef) {
    return key.startsWith('tone:') || isProceduralSource(source);
  }

  function clearTimeline() {
    timers.forEach(clearTimeout);
    timers = [];
    timelineResolves.forEach((resolve) => resolve());
    timelineResolves = [];
  }

  function schedule(callback: () => void, delay: number) {
    const timer = setTimeout(callback, delay);
    timers.push(timer);
  }

  function clamp(value: number, minimum = 0, maximum = 1) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function equalPowerIn(progress: number, targetVolume: number) {
    return Math.sin(clamp(progress) * Math.PI / 2) * targetVolume;
  }

  function equalPowerOut(progress: number, targetVolume: number) {
    return Math.cos(clamp(progress) * Math.PI / 2) * targetVolume;
  }

  function layerDurationMs(player: ManagedAudioPlayer, config: LayerLoopConfig) {
    const durationSeconds = config.durationSeconds ?? player.duration ?? 0;
    return Math.max(0, durationSeconds * 1000);
  }

  function rampEqualPower(fromPlayer: ManagedAudioPlayer, toPlayer: ManagedAudioPlayer, targetVolume: number, durationMs: number, onComplete?: () => void) {
    const steps = 24;
    for (let step = 1; step <= steps; step += 1) schedule(() => {
      const progress = step / steps;
      fromPlayer.volume = equalPowerOut(progress, targetVolume);
      toPlayer.volume = equalPowerIn(progress, targetVolume);
      if (step === steps) onComplete?.();
    }, durationMs * step / steps);
  }

  function startTone(settings: BinauralSettings, crossfade: boolean) {
    if (dependencies.createTonePlayer) {
      const existing = players.get(activeToneKey);
      const player = existing?.player ?? dependencies.createTonePlayer(settings);
      if (!existing) players.set(activeToneKey, { player, source: 'live-tone' });
      player.loop = true;
      player.updateTone?.(settings);
      player.volume = 1;
      if (!activePlayerKeys.has(activeToneKey)) player.play();
      return activeToneKey;
    }

    const source = dependencies.resolveToneSource(settings);
    const activeTone = players.get(activeToneKey);
    const sourceChanged = activeTone !== undefined && activeTone.source !== source;
    const shouldCrossfade = crossfade || (sourceChanged && activePlayerKeys.has(activeToneKey));
    const previousKey = activeToneKey;
    const nextKey = shouldCrossfade ? `tone:${++toneSequence}` : activeToneKey;
    const existingNext = players.get(nextKey);
    const previousNextSource = existingNext?.source;
    const next = getPlayer(nextKey, source);
    if (previousNextSource !== source) {
      if (previousNextSource !== undefined) dependencies.releaseToneSource?.(previousNextSource);
      dependencies.retainToneSource?.(source);
    }
    next.loop = true;
    next.volume = shouldCrossfade ? 0 : 1;
    if (shouldCrossfade || !activePlayerKeys.has(nextKey)) next.play();
    if (shouldCrossfade) {
      const previous = players.get(previousKey)?.player;
      const previousVolume = previous?.volume ?? 1;
      const steps = 20;
      for (let step = 1; step <= steps; step += 1) schedule(() => {
        const progress = step / steps;
        next.volume = equalPowerIn(progress, 1);
        if (previous) previous.volume = equalPowerOut(progress, previousVolume);
        if (step === steps) releasePlayer(previousKey);
      }, step * 100);
      activeToneKey = nextKey;
    }
    return nextKey;
  }

  function rampVolume(player: ManagedAudioPlayer, from: number, to: number, durationMs: number, onComplete?: () => void) {
    const steps = 20;
    player.volume = from;
    for (let step = 1; step <= steps; step += 1) schedule(() => {
      player.volume = from + (to - from) * step / steps;
      if (step === steps) onComplete?.();
    }, durationMs * step / steps);
  }

  function setLayerVolume(player: ManagedAudioPlayer, targetVolume: number, retained: boolean, fadeInMs = 0, retainedRampMs = LIVE_LAYER_RAMP_MS) {
    if (!retained) {
      if (fadeInMs > 0) {
        rampVolume(player, 0, targetVolume, fadeInMs);
        return;
      }
      player.volume = targetVolume;
      return;
    }
    rampVolume(player, player.volume, targetVolume, retainedRampMs);
  }

  function fadeOutAndPause(player: ManagedAudioPlayer, durationMs = LIVE_LAYER_RAMP_MS) {
    rampVolume(player, player.volume, 0, durationMs, () => player.pause());
  }

  function fadeOutAndRelease(key: string, durationMs: number) {
    const entry = players.get(key);
    if (!entry) return;
    rampVolume(entry.player, entry.player.volume, 0, durationMs, () => releasePlayer(key));
  }

  function reportLayer(layer: AmbientLayer, source: AudioSourceRef, config: LayerLoopConfig, assignedVolume: number, playbackStarted: boolean) {
    const report = dependencies.resolveLayerDiagnosticReport?.(layer, source, config, assignedVolume, playbackStarted);
    if (report) logSoundDiagnostic(report);
  }

  function scheduleAmbientCrossfade(loopKey: string) {
    const loop = ambientLoops.get(loopKey);
    if (!loop || loop.durationMs <= 0) return;
    const delayMs = Math.max(1000, loop.durationMs - loop.crossfadeMs);
    schedule(() => {
      const currentLoop = ambientLoops.get(loopKey);
      if (!currentLoop || !currentLoop.keys.every((key) => activePlayerKeys.has(key))) return;
      const fromIndex = currentLoop.activeIndex;
      const toIndex = fromIndex === 0 ? 1 : 0;
      const fromPlayer = players.get(currentLoop.keys[fromIndex])?.player;
      const toPlayer = players.get(currentLoop.keys[toIndex])?.player;
      if (!fromPlayer || !toPlayer) return;
      void toPlayer.seekTo(0);
      toPlayer.loop = false;
      toPlayer.volume = 0;
      toPlayer.play();
      rampEqualPower(fromPlayer, toPlayer, currentLoop.targetVolume, currentLoop.crossfadeMs, () => {
        fromPlayer.pause();
        void fromPlayer.seekTo(0);
        currentLoop.activeIndex = toIndex as 0 | 1;
        scheduleAmbientCrossfade(loopKey);
      });
    }, delayMs);
  }

  function startCrossfadeLayer(key: string, layer: AmbientLayer, source: AudioSourceRef, targetVolume: number, config: LayerLoopConfig, transitionFadeMs = 0) {
    const keys: [string, string] = [`${key}:a`, `${key}:b`];
    const first = getPlayer(keys[0], source);
    const second = getPlayer(keys[1], source);
    first.loop = false;
    second.loop = false;
    const existing = ambientLoops.get(key);
    const retained = existing?.source === source && existing.keys.every((loopKey) => activePlayerKeys.has(loopKey));
    const crossfadeMs = Math.max(500, config.crossfadeSeconds * 1000);
    const durationMs = Math.max(crossfadeMs + 1000, layerDurationMs(first, config));

    if (retained) {
      existing.targetVolume = targetVolume;
      existing.durationMs = durationMs;
      existing.crossfadeMs = Math.min(crossfadeMs, durationMs - 500);
      const active = players.get(existing.keys[existing.activeIndex])?.player;
      const standby = players.get(existing.keys[existing.activeIndex === 0 ? 1 : 0])?.player;
      if (active) setLayerVolume(active, targetVolume, true, 0, transitionFadeMs || LIVE_LAYER_RAMP_MS);
      if (standby) standby.volume = 0;
      scheduleAmbientCrossfade(key);
      return new Set(existing.keys);
    }

    void first.seekTo(0);
    void second.seekTo(0);
    const fadeInMs = transitionFadeMs || (layer.fade ? DEFAULT_LAYER_FADE_IN_MS : 0);
    first.volume = fadeInMs > 0 ? 0 : targetVolume;
    second.volume = 0;
    first.play();
    if (fadeInMs > 0) rampVolume(first, 0, targetVolume, fadeInMs);
    ambientLoops.set(key, { keys, source, activeIndex: 0, targetVolume, durationMs, crossfadeMs: Math.min(crossfadeMs, durationMs - 500) });
    scheduleAmbientCrossfade(key);
    return new Set(keys);
  }

  function startProceduralLayer(key: string, layer: AmbientLayer, targetVolume: number, config: LayerLoopConfig, transitionFadeMs = 0) {
    const source = `procedural://${layer.id}`;
    const existing = players.get(key);
    const player = existing?.player ?? dependencies.createProceduralLayerPlayer?.(layer, config);
    if (!player) return null;
    if (!existing) players.set(key, { player, source });
    player.loop = false;
    const retained = activePlayerKeys.has(key);
    if (!retained) {
      const fadeInMs = transitionFadeMs || (layer.fade ? DEFAULT_LAYER_FADE_IN_MS : 0);
      player.volume = fadeInMs > 0 ? 0 : targetVolume;
      player.play();
      if (fadeInMs > 0) rampVolume(player, 0, targetVolume, fadeInMs);
    } else {
      setLayerVolume(player, targetVolume, true, 0, transitionFadeMs || LIVE_LAYER_RAMP_MS);
    }
    return { key, source };
  }

  function stageBeatHz(session: SomniSession, stageBeatHz?: number) {
    return session.mode === 'journey' ? stageBeatHz ?? session.binaural.beatHz : session.binaural.beatHz;
  }

  function playbackVolume(session: SomniSession) {
    return Math.max(0, Math.min(1, session.playbackVolume ?? 1));
  }

  return {
    async play(session) {
      clearTimeline();
      const masterVolume = playbackVolume(session);
      const playStageAudio = (stage = session.stages[0], crossfadeTone = false, transitionFadeMs = 0) => {
        const stageAudio = session.mode === 'journey' && stage
          ? resolveStageAudio(session, stage)
          : {
              binauralEnabled: session.binauralEnabled ?? true,
              binaural: { ...session.binaural, beatHz: stageBeatHz(session, stage?.beatHz) },
              ambientLayers: session.ambientLayers,
              importedLayers: session.importedLayers ?? [],
            };
        const stageKeys = new Set<string>();
        if (stageAudio.binauralEnabled) {
          const previousToneKey = activeToneKey;
          const nextToneKey = startTone({ ...stageAudio.binaural, masterVolume: stageAudio.binaural.masterVolume * masterVolume }, crossfadeTone);
          stageKeys.add(nextToneKey);
          if (previousToneKey !== nextToneKey) stageKeys.add(previousToneKey);
        }

        stageAudio.ambientLayers.filter((layer) => layer.enabled).forEach((layer) => {
          const key = `layer:${layer.id}`;
          const source = dependencies.resolveLayerSource(layer);
          const loopConfig = dependencies.resolveLayerLoopConfig?.(layer) ?? { loopMode: 'normal' as const, crossfadeSeconds: 0 };
          const targetVolume = Math.max(0, Math.min(1, layer.volume * masterVolume));
          if (loopConfig.loopMode === 'procedural') {
            const procedural = startProceduralLayer(key, layer, targetVolume, loopConfig, transitionFadeMs);
            if (procedural) {
              stageKeys.add(procedural.key);
              reportLayer(layer, procedural.source, loopConfig, targetVolume, true);
              return;
            }
            const fallbackConfig = { ...loopConfig, loopMode: 'crossfade' as const, crossfadeSeconds: Math.max(12, loopConfig.crossfadeSeconds) };
            startCrossfadeLayer(key, layer, source, targetVolume, fallbackConfig, transitionFadeMs).forEach((loopKey) => stageKeys.add(loopKey));
            reportLayer(layer, source, fallbackConfig, targetVolume, true);
            return;
          }
          if (loopConfig?.loopMode === 'crossfade') {
            startCrossfadeLayer(key, layer, source, targetVolume, loopConfig, transitionFadeMs).forEach((loopKey) => stageKeys.add(loopKey));
            reportLayer(layer, source, loopConfig, targetVolume, true);
            return;
          }
          const wasActive = activePlayerKeys.has(key);
          const existing = players.get(key);
          const player = getPlayer(key, source);
          player.loop = true;
          const retained = wasActive && existing?.source === source;
          if (!retained) player.play();
          const fadeInMs = transitionFadeMs || (!retained && layer.fade ? DEFAULT_LAYER_FADE_IN_MS : 0);
          setLayerVolume(player, targetVolume, retained, fadeInMs, transitionFadeMs || LIVE_LAYER_RAMP_MS);
          stageKeys.add(key);
          reportLayer(layer, source, loopConfig, targetVolume, !retained || wasActive);
        });

        stageAudio.importedLayers.filter((layer) => layer.enabled).forEach((layer) => {
          if (!dependencies.resolveImportedSource) throw new Error(`Missing imported audio resolver for ${layer.name}.`);
          const key = `imported:${layer.id}`;
          const source = dependencies.resolveImportedSource(layer);
          const wasActive = activePlayerKeys.has(key);
          const existing = players.get(key);
          const player = getPlayer(key, source);
          player.loop = layer.loop;
          const targetVolume = Math.max(0, Math.min(1, layer.volume * masterVolume));
          const retained = wasActive && existing?.source === source;
          if (!retained) player.play();
          const fadeInMs = transitionFadeMs || (!retained && layer.fade ? DEFAULT_LAYER_FADE_IN_MS : 0);
          setLayerVolume(player, targetVolume, retained, fadeInMs, transitionFadeMs || LIVE_LAYER_RAMP_MS);
          stageKeys.add(key);
        });

        return stageKeys;
      };

      const cleanupInactive = (keys: Set<string>, fadeMs = LIVE_LAYER_RAMP_MS, fadeHardRelease = false) => {
        players.forEach(({ player, source }, key) => {
          if (!keys.has(key) && activePlayerKeys.has(key)) {
            if (shouldHardRelease(key, source)) {
              if (fadeHardRelease) {
                fadeOutAndRelease(key, fadeMs);
                return;
              }
              releasePlayer(key);
              return;
            }
            fadeOutAndPause(player, fadeMs);
          }
        });
        ambientLoops.forEach((loop, loopKey) => {
          if (!loop.keys.some((key) => keys.has(key))) ambientLoops.delete(loopKey);
        });
      };

      const activeKeys = playStageAudio(session.stages[0], false);

      let stageDelay = 0;
      if (session.mode === 'journey') {
        session.stages.slice(0, -1).forEach((stage, index) => {
          stageDelay += Math.max(0, stage.durationMinutes) * 60_000;
          const nextStage = session.stages[index + 1];
          schedule(() => {
            const nextKeys = playStageAudio(nextStage, true, JOURNEY_STAGE_CROSSFADE_MS);
            cleanupInactive(nextKeys, JOURNEY_STAGE_CROSSFADE_MS, true);
            activePlayerKeys = nextKeys;
          }, stageDelay);
        });
      }

      cleanupInactive(activeKeys);
      activePlayerKeys = activeKeys;

      const totalMinutes = session.stages.reduce((sum, stage) => sum + Math.max(0, stage.durationMinutes), 0);
      if (session.fade.enabled && session.fade.durationMinutes > 0 && session.fade.durationMinutes < totalMinutes) {
        const fadeDurationMs = session.fade.durationMinutes * 60_000;
        schedule(() => players.forEach(({ player }) => rampVolume(player, player.volume, 0, fadeDurationMs, () => player.pause())), (totalMinutes - session.fade.durationMinutes) * 60_000);
      }
    },
    async pause() {
      clearTimeline();
      players.forEach(({ player }) => player.pause());
      activePlayerKeys = new Set();
      ambientLoops.clear();
    },
    async stop() {
      clearTimeline();
      [...players.entries()].filter(([key, entry]) => shouldHardRelease(key, entry.source)).forEach(([key]) => releasePlayer(key));
      players.forEach(({ player }) => {
        rampVolume(player, player.volume, 0, 300, () => {
          player.pause();
          void player.seekTo(0);
        });
      });
      activePlayerKeys = new Set();
      ambientLoops.clear();
    },
    async fadeOut(durationMs = 4000) {
      clearTimeline();
      const activeEntries = [...players.entries()];
      if (!activeEntries.length) {
        activePlayerKeys = new Set();
        return;
      }
      await new Promise<void>((resolve) => {
        let remaining = activeEntries.length;
        timelineResolves.push(resolve);
        activeEntries.forEach(([key, { player }]) => {
          rampVolume(player, player.volume, 0, durationMs, () => {
            if (key.startsWith('tone:')) releasePlayer(key);
            else player.pause();
            remaining -= 1;
            if (remaining === 0) {
              timelineResolves = timelineResolves.filter((item) => item !== resolve);
              activePlayerKeys = new Set();
              resolve();
            }
          });
        });
      });
    },
  };
}
