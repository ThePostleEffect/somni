import type { AmbientLayer } from '../domain/types';
import type { AudioSourceRef, LayerLoopConfig } from './SomniAudioEngine';
import { decodedAmbientAssetDiagnostics } from './assetDiagnostics';
import { getSoundManifestEntry } from './soundManifest';

export interface SoundDiagnosticReport {
  soundId: string;
  displayName: string;
  filePath: string;
  resolvedSource: string;
  loaded: boolean;
  duration: number;
  peakAmplitude: number;
  rmsLevel: number;
  defaultVolume: number;
  assignedVolume: number;
  loopMode: LayerLoopConfig['loopMode'];
  crossfadeSeconds: number;
  playbackStarted: boolean;
  problemsFound: string[];
}

let diagnosticsEnabled = false;

export function setAudioDiagnosticsEnabled(enabled: boolean) {
  diagnosticsEnabled = enabled;
}

export function isAudioDiagnosticsEnabled() {
  const scope = globalThis as typeof globalThis & { __SOMNI_AUDIO_DEBUG__?: boolean; localStorage?: { getItem(key: string): string | null } };
  return diagnosticsEnabled || scope.__SOMNI_AUDIO_DEBUG__ === true || scope.localStorage?.getItem('somni-audio-debug') === 'true';
}

export function buildSoundDiagnosticReport(layer: AmbientLayer, source: AudioSourceRef, config: LayerLoopConfig, assignedVolume: number, playbackStarted: boolean): SoundDiagnosticReport {
  const manifest = getSoundManifestEntry(layer.id);
  const decoded = decodedAmbientAssetDiagnostics[layer.id];
  const problemsFound: string[] = [];
  if (!manifest) problemsFound.push('Missing manifest entry.');
  if (!decoded && config.loopMode !== 'procedural') problemsFound.push('Missing decoded asset diagnostics.');
  if ((decoded?.durationSeconds ?? 0) <= 0 && config.loopMode !== 'procedural') problemsFound.push('Decoded duration is zero.');
  if ((decoded?.peakAmplitude ?? 0) <= 0 && config.loopMode !== 'procedural') problemsFound.push('Decoded peak amplitude is zero.');
  if ((decoded?.rmsLevel ?? 0) <= 0 && config.loopMode !== 'procedural') problemsFound.push('Decoded RMS level is zero.');
  if (assignedVolume <= 0) problemsFound.push('Assigned playback volume is zero.');
  if (!playbackStarted) problemsFound.push('Playback did not start.');
  if (config.loopMode === 'normal') problemsFound.push('Ambient layer is using hard native looping.');

  return {
    soundId: layer.id,
    displayName: manifest?.displayName ?? layer.name,
    filePath: manifest?.filePath ?? 'missing',
    resolvedSource: String(source),
    loaded: config.loopMode === 'procedural' || Boolean(decoded),
    duration: config.loopMode === 'procedural' ? Number.POSITIVE_INFINITY : decoded?.durationSeconds ?? 0,
    peakAmplitude: config.loopMode === 'procedural' ? 1 : decoded?.peakAmplitude ?? 0,
    rmsLevel: config.loopMode === 'procedural' ? 0.18 : decoded?.rmsLevel ?? 0,
    defaultVolume: manifest?.defaultVolume ?? layer.volume,
    assignedVolume,
    loopMode: config.loopMode,
    crossfadeSeconds: config.crossfadeSeconds,
    playbackStarted,
    problemsFound,
  };
}

export function logSoundDiagnostic(report: SoundDiagnosticReport) {
  if (!isAudioDiagnosticsEnabled()) return;
  console.info('[Somni audio diagnostic]', report);
}
