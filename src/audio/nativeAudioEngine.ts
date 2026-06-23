import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { createSomniAudioEngine } from './SomniAudioEngine';
import { resolveLayerSource } from './audioAssets';
import { createRenderedToneSource } from './renderedToneSource';

export const somniAudioEngine = createSomniAudioEngine({
  createPlayer: (source) => createAudioPlayer(source, { keepAudioSessionActive: true }),
  resolveToneSource: createRenderedToneSource,
  resolveLayerSource,
  resolveImportedSource: (layer) => layer.assetId,
});

export async function initializeAudioSession() {
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
  });
}
