import type { AmbientLayer } from '../domain/types';
import { buildSoundDiagnosticReport } from './audioDiagnostics';
import { getSoundManifestEntry } from './soundManifest';
import type { AudioSourceRef, LayerLoopConfig } from './SomniAudioEngine';

const ambient: Record<string, number> = {
  rain: require('../../assets/audio/ambient/heavy-rain.m4a'),
  'heavy-rain': require('../../assets/audio/ambient/rain.m4a'),
  ocean: require('../../assets/audio/ambient/ocean.m4a'),
  forest: require('../../assets/audio/ambient/forest.m4a'),
  river: require('../../assets/audio/ambient/river.m4a'),
  fireplace: require('../../assets/audio/ambient/fireplace.m4a'),
  space: require('../../assets/audio/ambient/space.m4a'),
  thunder: require('../../assets/audio/ambient/thunder.m4a'),
  'white-noise': require('../../assets/audio/ambient/white-noise.m4a'),
};

export function resolveLayerSource(layer: AmbientLayer): number {
  const source = ambient[layer.id];
  if (!source) throw new Error(`Missing bundled audio for ${layer.name}.`);
  return source;
}

export function resolveLayerLoopConfig(layer: AmbientLayer) {
  const entry = getSoundManifestEntry(layer.id);
  if (!entry) throw new Error(`Missing sound manifest entry for ${layer.name}.`);
  return {
    loopMode: entry.loopMode,
    crossfadeSeconds: entry.crossfadeSeconds,
    durationSeconds: entry.durationSeconds,
  };
}

export function resolveLayerDiagnosticReport(layer: AmbientLayer, source: AudioSourceRef, config: LayerLoopConfig, assignedVolume: number, playbackStarted: boolean) {
  return buildSoundDiagnosticReport(layer, source, config, assignedVolume, playbackStarted);
}
