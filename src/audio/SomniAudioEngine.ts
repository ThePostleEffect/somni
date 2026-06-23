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
}

export function createSomniAudioEngine(dependencies: AudioDependencies): SomniAudioEngine {
  const players = new Map<string, { player: ManagedAudioPlayer; source: AudioSourceRef }>();
  let timers: Array<ReturnType<typeof setTimeout>> = [];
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
  }

  function schedule(callback: () => void, delay: number) {
    const timer = setTimeout(callback, delay);
    timers.push(timer);
  }

  function startTone(settings: BinauralSettings, crossfade: boolean) {
    const previousKey = activeToneKey;
    const nextKey = crossfade ? (activeToneKey === 'tone:a' ? 'tone:b' : 'tone:a') : activeToneKey;
    const next = getPlayer(nextKey, dependencies.resolveToneSource(settings));
    next.loop = true;
    next.volume = crossfade ? 0 : 1;
    next.play();
    if (crossfade) {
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

  return {
    async play(session) {
      clearTimeline();
      const activeKeys = new Set<string>();
      const firstStage = session.stages[0];
      const shouldPlayTone = session.binauralEnabled ?? true;
      if (shouldPlayTone) {
        activeKeys.add(startTone({ ...session.binaural, beatHz: firstStage?.beatHz ?? session.binaural.beatHz }, false));
      }

      let stageDelay = 0;
      if (shouldPlayTone) {
        session.stages.slice(0, -1).forEach((stage, index) => {
          stageDelay += Math.max(0, stage.durationMinutes) * 60_000;
          const nextStage = session.stages[index + 1];
          schedule(() => startTone({ ...session.binaural, beatHz: nextStage.beatHz ?? session.binaural.beatHz }, true), stageDelay);
        });
      }

      session.ambientLayers.filter((layer) => layer.enabled).forEach((layer) => {
        const key = `layer:${layer.id}`;
        const player = getPlayer(key, dependencies.resolveLayerSource(layer));
        player.loop = true;
        const targetVolume = Math.max(0, Math.min(1, layer.volume));
        player.volume = layer.fade ? 0 : targetVolume;
        player.play();
        if (layer.fade) rampVolume(player, 0, targetVolume, 2000);
        activeKeys.add(key);
      });

      (session.importedLayers ?? []).filter((layer) => layer.enabled).forEach((layer) => {
        if (!dependencies.resolveImportedSource) throw new Error(`Missing imported audio resolver for ${layer.name}.`);
        const key = `imported:${layer.id}`;
        const player = getPlayer(key, dependencies.resolveImportedSource(layer));
        player.loop = layer.loop;
        const targetVolume = Math.max(0, Math.min(1, layer.volume));
        player.volume = layer.fade ? 0 : targetVolume;
        player.play();
        if (layer.fade) rampVolume(player, 0, targetVolume, 2000);
        activeKeys.add(key);
      });

      players.forEach(({ player }, key) => {
        if (!activeKeys.has(key)) player.pause();
      });

      const totalMinutes = session.stages.reduce((sum, stage) => sum + Math.max(0, stage.durationMinutes), 0);
      if (session.fade.enabled && session.fade.durationMinutes > 0 && session.fade.durationMinutes < totalMinutes) {
        const fadeDurationMs = session.fade.durationMinutes * 60_000;
        schedule(() => players.forEach(({ player }) => rampVolume(player, player.volume, 0, fadeDurationMs, () => player.pause())), (totalMinutes - session.fade.durationMinutes) * 60_000);
      }
    },
    async pause() {
      clearTimeline();
      players.forEach(({ player }) => player.pause());
    },
    async stop() {
      clearTimeline();
      await Promise.all([...players.values()].map(async ({ player }) => {
        player.pause();
        await player.seekTo(0);
      }));
    },
  };
}
