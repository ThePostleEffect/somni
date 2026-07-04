import type { AmbientLayer, BinauralSettings, SomniSession } from '../domain/types';
import { getSoundManifestEntry } from '../audio/soundManifest';

export const layerCatalog: AmbientLayer[] = [
  ['rain', 'Rain', 'rainy'], ['heavy-rain', 'Heavy Rain', 'thunderstorm'], ['ocean', 'Ocean Waves', 'water'],
  ['forest', 'Forest', 'leaf'], ['river', 'River', 'water-outline'],
  ['fireplace', 'Fireplace', 'flame'], ['space', 'Space Ambience', 'planet'],
  ['thunder', 'Thunder Storm', 'thunderstorm-outline'], ['white-noise', 'White Noise', 'radio'],
].map(([id, name, icon], index) => ({ id, name, icon, enabled: index === 0, volume: getSoundManifestEntry(id)?.defaultVolume ?? 0.35, stereo: 'center', movement: false, fade: true } as AmbientLayer));

const binaural = (beatHz: number): BinauralSettings => ({ baseHz: 180, beatHz, stereoSeparation: 1, leftVolume: 0.82, rightVolume: 0.82, masterVolume: 0.8, organicMode: 'gentle', driftAmount: 0.16, driftSpeed: 0.18, randomization: 0.08, waveType: 'sine', pulseShape: 'breathing', blend: 0.35, warmth: 0.45 });
const createSimple = (id: string, title: string, subtitle: string, minutes: number, beatHz: number, icon: string, color: string, layerId?: string): SomniSession => ({
  id, title, subtitle, mode: 'simple', durationMinutes: minutes, stages: [{ id: `${id}-stage`, name: title, durationMinutes: minutes, beatHz, description: subtitle }], binauralEnabled: true, binaural: binaural(beatHz), ambientLayers: layerCatalog.map((layer) => ({ ...layer, enabled: layerId ? layer.id === layerId : false })), asmrTriggers: [], fade: { enabled: true, durationMinutes: 8 }, favorite: false, icon, color, builtIn: true,
});

export const simplePresets: SomniSession[] = [
  createSimple('sleep', 'Sleep', 'Unwind into a quiet night', 30, 3, 'moon', '#8275E8'),
  createSimple('deep-sleep', 'Deep Sleep', 'Settle into deeper rest', 45, 2, 'cloud', '#557CCB', 'rain'),
  createSimple('relaxation', 'Relaxation', 'Release the day gently', 30, 8, 'water', '#4F91B7', 'rain'),
  createSimple('meditation', 'Meditation', 'Return to a calmer center', 20, 7, 'flower', '#8D69BD', 'rain'),
  createSimple('focus', 'Focus', 'A steady space for clarity', 25, 14, 'radio-button-on', '#5B91B7', 'white-noise'),
  createSimple('study', 'Study', 'Sustained calm attention', 40, 12, 'book', '#527DAA', 'rain'),
  createSimple('creativity', 'Creativity', 'Open a spacious frame of mind', 30, 10, 'color-palette', '#B06BA2', 'rain'),
  createSimple('anxiety-relief', 'Anxiety Relief', 'Slow down and feel grounded', 20, 6, 'heart', '#6AA99B', 'rain'),
];

const journey = (id: string, title: string, subtitle: string, stages: Array<[string, number, number]>): SomniSession => {
  const durationMinutes = stages.reduce((sum, [, duration]) => sum + duration, 0);
  return { ...createSimple(id, title, subtitle, durationMinutes, 3, 'git-branch', '#8B7DE0'), mode: 'journey', stages: stages.map(([name, duration, beatHz], index) => ({ id: `${id}-${index}`, name, durationMinutes: duration, beatHz, description: index === 0 ? 'Unwind and relax' : index === stages.length - 1 ? 'Restful and steady' : 'Let go and drift' })) };
};

export const journeyPresets = [
  journey('fast-sleeper', 'Fast Sleeper', 'Fall asleep faster and stay asleep', [['Calm Mind', 5, 10], ['Drift Off', 10, 6], ['Deep Sleep', 10, 2.5], ['Stay Asleep', 5, 1.5]]),
  journey('light-sleeper', 'Light Sleeper', 'A soft, gradual descent', [['Settle', 10, 10], ['Float', 15, 6], ['Rest', 35, 2]]),
  journey('deep-sleeper', 'Deep Sleeper', 'A long restorative arc', [['Calm', 10, 9], ['Drift', 20, 5], ['Deep Rest', 60, 1.5]]),
  journey('recovery-sleep', 'Recovery Sleep', 'Extra space to restore', [['Release', 15, 8], ['Restore', 60, 2], ['Ambient Hold', 30, 1]]),
  journey('anxiety-sleep', 'Anxiety Sleep', 'Ground, soften, and drift', [['Ground', 10, 8], ['Soften', 15, 6], ['Sleep', 35, 2]]),
  journey('meditation-sleep', 'Meditation Sleep', 'Mindful awareness into rest', [['Notice', 15, 10], ['Let Go', 15, 6], ['Sleep', 30, 2]]),
];
export const customJourneyPreset: SomniSession = {
  ...createSimple('custom-journey', 'Custom Journey', 'Start with a blank timeline', 0, 3, 'git-branch', '#8B7DE0'),
  mode: 'journey',
  stages: [],
  ambientLayers: layerCatalog.map((layer) => ({ ...layer, enabled: false })),
};
export const allBuiltInPresets = [...simplePresets, ...journeyPresets];
