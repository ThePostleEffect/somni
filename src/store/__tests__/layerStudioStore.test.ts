jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

jest.mock('../../audio/nativeAudioEngine', () => ({
  somniAudioEngine: { play: jest.fn(async () => undefined), pause: jest.fn(async () => undefined), stop: jest.fn(async () => undefined), fadeOut: jest.fn(async () => undefined) },
}));

jest.mock('../../audio/importedAudioLibrary', () => ({
  importedAudioLibrary: {
    importAudio: jest.fn(async () => ({ id: 'asset-1', name: 'Imported rain.m4a', uri: 'file:///somni/imported-rain.m4a', mimeType: 'audio/mp4', size: 1000, createdAt: 123, temporary: false })),
  },
}));

import { somniAudioEngine } from '../../audio/nativeAudioEngine';
import { useSomniStore } from '../useSomniStore';

describe('Layer Studio store', () => {
  beforeEach(() => {
    useSomniStore.setState(useSomniStore.getInitialState(), true);
    jest.clearAllMocks();
  });

  it('does not preview an empty draft', async () => {
    useSomniStore.getState().layerDraft.builtInLayers.forEach((layer) => {
      useSomniStore.getState().updateLayerDraftBuiltIn(layer.id, { enabled: false });
    });

    await useSomniStore.getState().startLayerPreview();

    expect(somniAudioEngine.play).not.toHaveBeenCalled();
    expect(useSomniStore.getState().audioError).toBe('Add or enable a sound to begin.');
  });

  it('saves and replays a layer mix snapshot instead of current draft layers', async () => {
    useSomniStore.getState().updateLayerDraftName('Saved Rain');
    useSomniStore.getState().updateLayerDraftBuiltIn('rain', { enabled: true, volume: 0.2 });
    useSomniStore.getState().updateLayerDraftBuiltIn('ocean', { enabled: false });
    const saved = useSomniStore.getState().saveLayerMix();

    expect(saved).toBeTruthy();

    useSomniStore.getState().updateLayerDraftBuiltIn('rain', { enabled: false });
    useSomniStore.getState().updateLayerDraftBuiltIn('ocean', { enabled: true, volume: 0.9 });

    await useSomniStore.getState().startSession(saved!.id);

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.title).toBe('Saved Rain');
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'rain').enabled).toBe(true);
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'ocean').enabled).toBe(false);
  });

  it('saves a layer mix with an explicit modal name in one action', () => {
    const saved = useSomniStore.getState().saveLayerMix('Modal Named Mix');

    expect(saved?.title).toBe('Modal Named Mix');
    expect(useSomniStore.getState().layerDraft.name).toBe('Modal Named Mix');
  });

  it('imports a picked sound into the draft and resolves it to a playable URI for preview', async () => {
    useSomniStore.getState().layerDraft.builtInLayers.forEach((layer) => {
      useSomniStore.getState().updateLayerDraftBuiltIn(layer.id, { enabled: false });
    });

    await useSomniStore.getState().importLayerAudio({ name: 'Imported rain.m4a', uri: 'file:///cache/imported-rain.m4a', mimeType: 'audio/mp4', lastModified: 123 });
    await useSomniStore.getState().startLayerPreview();

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(useSomniStore.getState().layerDraft.importedLayers[0].assetId).toBe('asset-1');
    expect(played.importedLayers[0].assetId).toBe('file:///somni/imported-rain.m4a');
  });

  it('sends updated layer volume to the active preview without stopping playback state', async () => {
    await useSomniStore.getState().startLayerPreview();
    jest.clearAllMocks();

    useSomniStore.getState().updateLayerDraftBuiltIn('rain', { volume: 0.82 });

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(useSomniStore.getState().layerPreviewStatus).toBe('playing');
    expect(useSomniStore.getState().isPlaying).toBe(true);
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'rain').volume).toBe(0.82);
    expect(somniAudioEngine.stop).not.toHaveBeenCalled();
  });

  it('fades out the active session and clears playback controls', async () => {
    await useSomniStore.getState().startSession('sleep');

    await useSomniStore.getState().fadeOut();

    expect(somniAudioEngine.fadeOut).toHaveBeenCalledWith(4000);
    expect(useSomniStore.getState().isPlaying).toBe(false);
    expect(useSomniStore.getState().activeSessionId).toBeNull();
    expect(useSomniStore.getState().layerPreviewStatus).toBe('ready');
  });

  it('uses Layer Studio controls to edit the active session without replacing its binaural tone', async () => {
    await useSomniStore.getState().startSession('sleep');
    useSomniStore.getState().prepareLayerStudioForActiveSession();
    jest.clearAllMocks();

    useSomniStore.getState().updateLayerDraftBuiltIn('pink-noise', { enabled: true, volume: 0.44 });

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(useSomniStore.getState().activeSessionId).toBe('sleep');
    expect(useSomniStore.getState().layerPreviewStatus).toBe('ready');
    expect(played.id).toBe('sleep');
    expect(played.binauralEnabled).toBe(true);
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'pink-noise')).toMatchObject({ enabled: true, volume: 0.44 });
    expect(somniAudioEngine.stop).not.toHaveBeenCalled();
  });

  it('adds imported Layer Studio sounds to the active session while it is playing', async () => {
    await useSomniStore.getState().startSession('sleep');
    useSomniStore.getState().prepareLayerStudioForActiveSession();
    jest.clearAllMocks();

    await useSomniStore.getState().importLayerAudio({ name: 'Imported rain.m4a', uri: 'file:///cache/imported-rain.m4a', mimeType: 'audio/mp4', lastModified: 123 });

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(useSomniStore.getState().activeSessionId).toBe('sleep');
    expect(played.importedLayers[0]).toMatchObject({ assetId: 'file:///somni/imported-rain.m4a', enabled: true });
    expect(played.binauralEnabled).toBe(true);
  });
});
