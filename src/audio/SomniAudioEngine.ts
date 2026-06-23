import type { AmbientLayer, BinauralSettings, ImportedMixSource, SomniSession } from '../domain/types';

export type AudioSourceRef = string | number;

export interface ManagedAudioPlayer {
  loop: boolean;
  volume: number;
  play(): void;
  pause(): void;
  replace(source: AudioSourceRef): void;
  seekTo(seconds: number): Promise<void>;
}

interface AudioDependencies {
  createPlayer(source: AudioSourceRef): ManagedAudioPlayer;
  resolveToneSource(settings: BinauralSettings): AudioSourceRef;
  resolveLayerSource(layer: AmbientLayer): AudioSourceRef;
  resolveImportedSource?: (layer: ImportedMixSource) => AudioSourceRef;
}

export interface SomniAudioEngine {
  play(session: SomniSession): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  fadeOut(durationMs?: number): Promise<void>;
}

export function createSomniAudioEngine(dependencies: AudioDependencies): SomniAudioEngine {
  const players = new Map<string, { player: ManagedAudioPlayer; source: AudioSourceRef }>();
  let activePlayerKeys = new Set<string>();
  let timers: Array<ReturnType<typeof setTimeout>> = [];
  let timelineResolves: Array<() => void> = [];
  let activeToneKey = 'tone:a';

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

  function startTone(settings: BinauralSettings, crossfade: boolean) {
    const source = dependencies.resolveToneSource(settings);
    const activeTone = players.get(activeToneKey);
    const shouldCrossfade = crossfade || (activeTone !== undefined && activeTone.source !== source && activePlayerKeys.has(activeToneKey));
    const previousKey = activeToneKey;
    const nextKey = shouldCrossfade ? (activeToneKey === 'tone:a' ? 'tone:b' : 'tone:a') : activeToneKey;
    const next = getPlayer(nextKey, source);
    next.loop = true;
    next.volume = shouldCrossfade ? 0 : 1;
    if (shouldCrossfade || !activePlayerKeys.has(nextKey)) next.play();
    if (shouldCrossfade) {
      const previous = players.get(previousKey)?.player;
      const steps = 20;
      for (let step = 1; step <= steps; step += 1) schedule(() => {
        next.volume = step / steps;
        if (previous) previous.volume = 1 - step / steps;
        if (step === steps) previous?.pause();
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

  function setLayerVolume(player: ManagedAudioPlayer, targetVolume: number, retained: boolean, shouldFadeIn: boolean) {
    if (shouldFadeIn) {
      rampVolume(player, 0, targetVolume, 2000);
      return;
    }
    if (!retained) {
      player.volume = targetVolume;
      return;
    }
    rampVolume(player, player.volume, targetVolume, 250);
  }

  function fadeOutAndPause(player: ManagedAudioPlayer) {
    rampVolume(player, player.volume, 0, 250, () => player.pause());
  }

  function stageBeatHz(session: SomniSession, stageBeatHz?: number) {
    return session.mode === 'journey' ? stageBeatHz ?? session.binaural.beatHz : session.binaural.beatHz;
  }

  return {
    async play(session) {
      clearTimeline();
      const activeKeys = new Set<string>();
      const firstStage = session.stages[0];
      const shouldPlayTone = session.binauralEnabled ?? true;
      if (shouldPlayTone) {
        const previousToneKey = activeToneKey;
        const nextToneKey = startTone({ ...session.binaural, beatHz: stageBeatHz(session, firstStage?.beatHz) }, false);
        activeKeys.add(nextToneKey);
        if (previousToneKey !== nextToneKey) activeKeys.add(previousToneKey);
      }

      let stageDelay = 0;
      if (shouldPlayTone) {
        session.stages.slice(0, -1).forEach((stage, index) => {
          stageDelay += Math.max(0, stage.durationMinutes) * 60_000;
          const nextStage = session.stages[index + 1];
          schedule(() => startTone({ ...session.binaural, beatHz: stageBeatHz(session, nextStage.beatHz) }, true), stageDelay);
        });
      }

      session.ambientLayers.filter((layer) => layer.enabled).forEach((layer) => {
        const key = `layer:${layer.id}`;
        const wasActive = activePlayerKeys.has(key);
        const existing = players.get(key);
        const source = dependencies.resolveLayerSource(layer);
        const player = getPlayer(key, source);
        player.loop = true;
        const targetVolume = Math.max(0, Math.min(1, layer.volume));
        const retained = wasActive && existing?.source === source;
        if (!retained) player.play();
        setLayerVolume(player, targetVolume, retained, layer.fade && !retained);
        activeKeys.add(key);
      });

      (session.importedLayers ?? []).filter((layer) => layer.enabled).forEach((layer) => {
        if (!dependencies.resolveImportedSource) throw new Error(`Missing imported audio resolver for ${layer.name}.`);
        const key = `imported:${layer.id}`;
        const source = dependencies.resolveImportedSource(layer);
        const wasActive = activePlayerKeys.has(key);
        const existing = players.get(key);
        const player = getPlayer(key, source);
        player.loop = layer.loop;
        const targetVolume = Math.max(0, Math.min(1, layer.volume));
        const retained = wasActive && existing?.source === source;
        if (!retained) player.play();
        setLayerVolume(player, targetVolume, retained, layer.fade && !retained);
        activeKeys.add(key);
      });

      players.forEach(({ player }, key) => {
        if (!activeKeys.has(key) && activePlayerKeys.has(key)) fadeOutAndPause(player);
      });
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
    },
    async stop() {
      clearTimeline();
      await Promise.all([...players.values()].map(async ({ player }) => {
        player.pause();
        await player.seekTo(0);
      }));
      activePlayerKeys = new Set();
    },
    async fadeOut(durationMs = 4000) {
      clearTimeline();
      const activePlayers = [...players.values()].map(({ player }) => player);
      if (!activePlayers.length) {
        activePlayerKeys = new Set();
        return;
      }
      await new Promise<void>((resolve) => {
        let remaining = activePlayers.length;
        timelineResolves.push(resolve);
        activePlayers.forEach((player) => {
          rampVolume(player, player.volume, 0, durationMs, () => {
            player.pause();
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
