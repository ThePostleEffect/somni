export type SoundLoopMode = 'crossfade' | 'normal' | 'procedural';

export interface SoundManifestEntry {
  id: string;
  displayName: string;
  filePath: string;
  category: string;
  defaultVolume: number;
  crossfadeSeconds: number;
  loopMode: SoundLoopMode;
  durationSeconds?: number;
  proceduralId?: string;
}

const longNatureCrossfadeSeconds = 8;

export const soundManifest: Record<string, SoundManifestEntry> = {
  rain: { id: 'rain', displayName: 'Rain', filePath: 'assets/audio/ambient/heavy-rain.m4a', category: 'nature', defaultVolume: 0.32, crossfadeSeconds: longNatureCrossfadeSeconds, loopMode: 'crossfade', durationSeconds: 180 },
  'heavy-rain': { id: 'heavy-rain', displayName: 'Heavy Rain', filePath: 'assets/audio/ambient/rain.m4a', category: 'nature', defaultVolume: 0.45, crossfadeSeconds: longNatureCrossfadeSeconds, loopMode: 'crossfade', durationSeconds: 180 },
  ocean: { id: 'ocean', displayName: 'Ocean Waves', filePath: 'assets/audio/ambient/ocean.m4a', category: 'nature', defaultVolume: 0.3, crossfadeSeconds: longNatureCrossfadeSeconds, loopMode: 'crossfade', durationSeconds: 180 },
  forest: { id: 'forest', displayName: 'Forest', filePath: 'assets/audio/ambient/forest.m4a', category: 'nature', defaultVolume: 0.36, crossfadeSeconds: longNatureCrossfadeSeconds, loopMode: 'crossfade', durationSeconds: 180 },
  river: { id: 'river', displayName: 'River', filePath: 'assets/audio/ambient/river.m4a', category: 'nature', defaultVolume: 0.32, crossfadeSeconds: longNatureCrossfadeSeconds, loopMode: 'crossfade', durationSeconds: 180 },
  fireplace: { id: 'fireplace', displayName: 'Fireplace', filePath: 'assets/audio/ambient/fireplace.m4a', category: 'nature', defaultVolume: 0.28, crossfadeSeconds: longNatureCrossfadeSeconds, loopMode: 'crossfade', durationSeconds: 180 },
  space: { id: 'space', displayName: 'Space Ambience', filePath: 'assets/audio/ambient/space.m4a', category: 'atmosphere', defaultVolume: 0.35, crossfadeSeconds: 0, loopMode: 'procedural', durationSeconds: 180, proceduralId: 'space-drone' },
  thunder: { id: 'thunder', displayName: 'Thunder Storm', filePath: 'assets/audio/ambient/thunder.m4a', category: 'nature', defaultVolume: 0.25, crossfadeSeconds: longNatureCrossfadeSeconds, loopMode: 'crossfade', durationSeconds: 180 },
  'white-noise': { id: 'white-noise', displayName: 'White Noise', filePath: 'assets/audio/ambient/white-noise.m4a', category: 'noise', defaultVolume: 0.32, crossfadeSeconds: longNatureCrossfadeSeconds, loopMode: 'crossfade', durationSeconds: 180 },
  binaural: { id: 'binaural', displayName: 'Binaural Tone', filePath: 'procedural://binaural', category: 'tone', defaultVolume: 0.8, crossfadeSeconds: 0, loopMode: 'procedural' },
};

export function getSoundManifestEntry(id: string): SoundManifestEntry | undefined {
  return soundManifest[id];
}
