import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';
import { createSomniAudioEngine } from './SomniAudioEngine';
import { resolveLayerDiagnosticReport, resolveLayerLoopConfig, resolveLayerSource } from './audioAssets';
import { createRenderedToneSource, releaseRenderedToneSource, retainRenderedToneSource } from './renderedToneSource';
import { createWebBinauralTonePlayer } from './webBinauralTonePlayer';
import { createWebProceduralAmbientPlayer } from './webProceduralAmbientPlayer';

export const somniAudioEngine = createSomniAudioEngine({
  createPlayer: (source) => createAudioPlayer(source, { keepAudioSessionActive: true }),
  ...(Platform.OS === 'web' ? { createTonePlayer: createWebBinauralTonePlayer } : {}),
  ...(Platform.OS === 'web' ? { createProceduralLayerPlayer: createWebProceduralAmbientPlayer } : {}),
  resolveToneSource: createRenderedToneSource,
  resolveLayerSource,
  resolveLayerLoopConfig,
  resolveLayerDiagnosticReport,
  resolveImportedSource: (layer) => layer.assetId,
  retainToneSource: retainRenderedToneSource,
  releaseToneSource: releaseRenderedToneSource,
});

export async function initializeAudioSession() {
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
  });
}
