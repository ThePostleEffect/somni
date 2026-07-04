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
import { simplePresets } from '../../data/presets';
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

  it('deletes a custom saved session from the favorites library', () => {
    const saved = useSomniStore.getState().saveLayerMix('Delete Me');

    useSomniStore.getState().deleteSavedSession(saved!.id);

    expect(useSomniStore.getState().sessions.some((session) => session.id === saved!.id)).toBe(false);
    expect(useSomniStore.getState().savedSessionIds).not.toContain(saved!.id);
  });

  it('removes built-in presets from favorites without deleting the preset itself', () => {
    useSomniStore.getState().toggleFavorite('sleep');

    useSomniStore.getState().deleteSavedSession('sleep');

    const sleep = useSomniStore.getState().sessions.find((session) => session.id === 'sleep');
    expect(sleep).toBeTruthy();
    expect(sleep?.favorite).toBe(false);
  });

  it('deletes all selected saved sessions and stops playback when the active saved session is removed', async () => {
    const first = useSomniStore.getState().saveLayerMix('First Mix')!;
    const second = useSomniStore.getState().saveLayerMix('Second Mix')!;
    await useSomniStore.getState().startSession(first.id);
    jest.clearAllMocks();

    useSomniStore.getState().deleteSavedSessions([first.id, second.id]);

    expect(useSomniStore.getState().sessions.some((session) => session.id === first.id || session.id === second.id)).toBe(false);
    expect(useSomniStore.getState().activeSessionId).toBeNull();
    expect(useSomniStore.getState().isPlaying).toBe(false);
    expect(somniAudioEngine.stop).toHaveBeenCalledTimes(1);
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

    expect(somniAudioEngine.fadeOut).toHaveBeenCalledWith(480000);
    expect(useSomniStore.getState().isPlaying).toBe(false);
    expect(useSomniStore.getState().activeSessionId).toBeNull();
    expect(useSomniStore.getState().layerPreviewStatus).toBe('ready');
  });

  it('uses the Settings fade-out duration when fading active playback', async () => {
    useSomniStore.getState().updateSettings({ fadeMinutes: 3 });
    await useSomniStore.getState().startSession('sleep');
    jest.clearAllMocks();

    await useSomniStore.getState().fadeOut();

    expect(somniAudioEngine.fadeOut).toHaveBeenCalledWith(180000);
  });

  it('resumes a paused Layer Studio preview instead of falling back to Sleep', async () => {
    useSomniStore.getState().updateLayerDraftName('Preview Mix');
    await useSomniStore.getState().startLayerPreview();
    const previewId = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0].id;
    await useSomniStore.getState().pauseLayerPreview();
    jest.clearAllMocks();

    await useSomniStore.getState().togglePlayback();

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.id).toBe(previewId);
    expect(played.mode).toBe('layers');
    expect(played.title).toBe('Preview Mix');
    expect(played.id).not.toBe('sleep');
    expect(useSomniStore.getState().isPlaying).toBe(true);
  });

  it('resumes a paused saved session only when its saved session id is valid', async () => {
    await useSomniStore.getState().startSession('sleep');
    await useSomniStore.getState().togglePlayback();
    jest.clearAllMocks();

    await useSomniStore.getState().togglePlayback();

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.id).toBe('sleep');
    expect(useSomniStore.getState().activeSessionId).toBe('sleep');
    expect(useSomniStore.getState().isPlaying).toBe(true);
  });

  it('keeps a paused saved session resumable for the floating capsule play button', async () => {
    await useSomniStore.getState().startSession('sleep');

    await useSomniStore.getState().togglePlayback();

    expect(useSomniStore.getState().activePlaybackContext).toEqual({ type: 'session', id: 'sleep' });
    expect(useSomniStore.getState().activeSessionId).toBe('sleep');
    expect(useSomniStore.getState().isPlaying).toBe(false);
    expect(somniAudioEngine.pause).toHaveBeenCalledTimes(1);
  });

  it('clears playback context when the floating capsule close button stops playback', async () => {
    await useSomniStore.getState().startLayerPreview();

    useSomniStore.getState().stop();

    expect(useSomniStore.getState().activePlaybackContext).toBeNull();
    expect(useSomniStore.getState().activeSessionId).toBeNull();
    expect(useSomniStore.getState().activeLayerPreviewSession).toBeNull();
    expect(useSomniStore.getState().isPlaying).toBe(false);
    expect(useSomniStore.getState().layerPreviewStatus).toBe('ready');
    expect(somniAudioEngine.stop).toHaveBeenCalledTimes(1);
  });

  it('starting a saved session replaces an active Layer Studio preview context', async () => {
    await useSomniStore.getState().startLayerPreview();
    jest.clearAllMocks();

    await useSomniStore.getState().startSession('focus');

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.id).toBe('focus');
    expect(useSomniStore.getState().activeSessionId).toBe('focus');
    expect(useSomniStore.getState().layerPreviewStatus).toBe('ready');
  });

  it('starting a Layer Studio preview replaces an active saved session context', async () => {
    await useSomniStore.getState().startSession('sleep');
    jest.clearAllMocks();

    await useSomniStore.getState().startLayerPreview();

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.mode).toBe('layers');
    expect(played.id).not.toBe('sleep');
    expect(useSomniStore.getState().activeSessionId).toBeNull();
    expect(useSomniStore.getState().layerPreviewStatus).toBe('playing');
  });

  it('does not fall back to Sleep when the active saved session id is invalid', async () => {
    useSomniStore.setState({ activeSessionId: 'missing-session', isPlaying: false });

    await useSomniStore.getState().togglePlayback();

    expect(somniAudioEngine.play).not.toHaveBeenCalled();
    expect(useSomniStore.getState().activeSessionId).toBeNull();
    expect(useSomniStore.getState().isPlaying).toBe(false);
  });

  it('starts the home default as binaural-only with no ambient layers', async () => {
    await useSomniStore.getState().startSession('sleep');

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.binauralEnabled ?? true).toBe(true);
    expect(played.ambientLayers.every((layer: { enabled: boolean }) => !layer.enabled)).toBe(true);
  });

  it('starts a temporary binaural live session without adding it to durable sessions', async () => {
    const live = {
      ...simplePresets[0],
      id: 'binaural-live',
      title: 'Delta Studio',
      favorite: false,
      builtIn: false,
    };

    await useSomniStore.getState().startTemporarySession(live);

    expect(useSomniStore.getState().activePlaybackContext).toEqual({ type: 'temporarySession', id: 'binaural-live' });
    expect(useSomniStore.getState().activeSessionId).toBe('binaural-live');
    expect(useSomniStore.getState().activeTemporarySession?.title).toBe('Delta Studio');
    expect(useSomniStore.getState().sessions.some((session) => session.id === 'binaural-live')).toBe(false);
    expect(useSomniStore.getState().savedSessionIds).not.toContain('binaural-live');
    expect((somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0].title).toBe('Delta Studio');
  });

  it('does not persist temporary playback session snapshots', async () => {
    await useSomniStore.getState().startTemporarySession({
      ...simplePresets[0],
      id: 'sound-preview-rain',
      title: 'Rain',
      favorite: false,
      builtIn: false,
    });

    const partialize = useSomniStore.persist.getOptions().partialize as (state: ReturnType<typeof useSomniStore.getState>) => Partial<ReturnType<typeof useSomniStore.getState>>;
    const persisted = partialize(useSomniStore.getState());

    expect(persisted.sessions?.some((session) => session.id === 'sound-preview-rain')).toBe(false);
    expect('activeTemporarySession' in persisted).toBe(false);
    expect('activePlaybackContext' in persisted).toBe(false);
  });

  it('migrates persisted built-in Sleep sessions to the current binaural-only preset', () => {
    const oldSleep = {
      ...simplePresets[0],
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' })),
      builtIn: true,
    };

    const migrated = useSomniStore.persist.getOptions().migrate?.({ sessions: [oldSleep] }, 4) as ReturnType<typeof useSomniStore.getState>;

    const sleep = migrated.sessions.find((session) => session.id === 'sleep');
    expect(sleep?.ambientLayers.every((layer) => !layer.enabled)).toBe(true);
  });

  it('removes old persisted temporary live sessions during migration', () => {
    const oldLiveSessions = [
      { ...simplePresets[0], id: 'binaural-live', title: 'Old Binaural Live', builtIn: false, favorite: false },
      { ...simplePresets[0], id: 'journey-live', title: 'Old Journey Live', builtIn: false, favorite: false },
      { ...simplePresets[0], id: 'sound-preview-rain', title: 'Old Rain Preview', builtIn: false, favorite: false },
      { ...simplePresets[0], id: 'real-saved-session', title: 'Real Saved Session', builtIn: false, favorite: true },
    ];

    const migrated = useSomniStore.persist.getOptions().migrate?.({
      sessions: oldLiveSessions,
      savedSessionIds: oldLiveSessions.map((session) => session.id),
    }, 7) as ReturnType<typeof useSomniStore.getState>;

    expect(migrated.sessions.map((session) => session.id)).not.toEqual(expect.arrayContaining(['binaural-live', 'journey-live', 'sound-preview-rain']));
    expect(migrated.sessions.find((session) => session.id === 'real-saved-session')).toBeTruthy();
    expect(migrated.savedSessionIds).toEqual(['real-saved-session']);
  });

  it('restores Somni layer choices when a persisted layer draft has no built-in layers', () => {
    const emptyDraft = {
      ...useSomniStore.getInitialState().layerDraft,
      builtInLayers: [],
      binauralEnabled: true,
    };

    const migrated = useSomniStore.persist.getOptions().migrate?.({ layerDraft: emptyDraft }, 5) as ReturnType<typeof useSomniStore.getState>;

    expect(migrated.layerDraft.builtInLayers.map((layer) => layer.id)).toEqual(expect.arrayContaining(['rain', 'forest', 'river', 'space']));
    expect(migrated.layerDraft.builtInLayers.length).toBeGreaterThan(0);
  });

  it('removes retired ambient layers from persisted drafts and saved sessions', () => {
    const oldLayer = { ...useSomniStore.getInitialState().layerDraft.builtInLayers[0], id: 'pink-noise', name: 'Pink Noise', enabled: true };
    const oldDraft = { ...useSomniStore.getInitialState().layerDraft, builtInLayers: [oldLayer] };
    const oldSession = {
      ...simplePresets[0],
      id: 'old-layer-mix',
      builtIn: false,
      favorite: true,
      ambientLayers: [oldLayer],
    };

    const migrated = useSomniStore.persist.getOptions().migrate?.({ layerDraft: oldDraft, sessions: [oldSession] }, 6) as ReturnType<typeof useSomniStore.getState>;

    const draftIds = migrated.layerDraft.builtInLayers.map((layer) => layer.id);
    const saved = migrated.sessions.find((session) => session.id === 'old-layer-mix');
    expect(draftIds).not.toContain('pink-noise');
    expect(saved?.ambientLayers.map((layer) => layer.id)).not.toContain('pink-noise');
    expect(saved?.ambientLayers.map((layer) => layer.id)).toEqual(expect.arrayContaining(['rain', 'heavy-rain', 'white-noise']));
  });

  it('uses Layer Studio controls to edit the active session without replacing its binaural tone', async () => {
    await useSomniStore.getState().startSession('sleep');
    useSomniStore.getState().prepareLayerStudioForActiveSession();
    jest.clearAllMocks();

    useSomniStore.getState().updateLayerDraftBuiltIn('white-noise', { enabled: true, volume: 0.44 });

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(useSomniStore.getState().activeSessionId).toBe('sleep');
    expect(useSomniStore.getState().layerPreviewStatus).toBe('ready');
    expect(played.id).toBe('sleep');
    expect(played.binauralEnabled).toBe(true);
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'white-noise')).toMatchObject({ enabled: true, volume: 0.44 });
    expect(somniAudioEngine.stop).not.toHaveBeenCalled();
  });

  it('starts an active paused session immediately when a built-in layer is turned on', async () => {
    await useSomniStore.getState().startSession('sleep');
    await useSomniStore.getState().pauseLayerPreview();
    useSomniStore.getState().prepareLayerStudioForActiveSession();
    jest.clearAllMocks();

    useSomniStore.getState().updateLayerDraftBuiltIn('rain', { enabled: true });

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(useSomniStore.getState().activeSessionId).toBe('sleep');
    expect(useSomniStore.getState().isPlaying).toBe(true);
    expect(played.id).toBe('sleep');
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'rain')).toMatchObject({ enabled: true });
    expect(somniAudioEngine.pause).not.toHaveBeenCalled();
    expect(somniAudioEngine.stop).not.toHaveBeenCalled();
  });

  it('starts an active paused session immediately when an imported layer is turned on', async () => {
    await useSomniStore.getState().startSession('sleep');
    await useSomniStore.getState().importLayerAudio({ name: 'Imported rain.m4a', uri: 'file:///cache/imported-rain.m4a', mimeType: 'audio/mp4', lastModified: 123 });
    const importedId = useSomniStore.getState().layerDraft.importedLayers[0].id;
    useSomniStore.getState().updateLayerDraftImported(importedId, { enabled: false });
    await useSomniStore.getState().pauseLayerPreview();
    useSomniStore.getState().prepareLayerStudioForActiveSession();
    jest.clearAllMocks();

    useSomniStore.getState().updateLayerDraftImported(importedId, { enabled: true });

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(useSomniStore.getState().isPlaying).toBe(true);
    expect(played.importedLayers[0]).toMatchObject({ enabled: true });
    expect(somniAudioEngine.pause).not.toHaveBeenCalled();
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

  it('updates master playback volume for the active session without pausing or stopping', async () => {
    await useSomniStore.getState().startSession('sleep');
    jest.clearAllMocks();

    useSomniStore.getState().updatePlaybackVolume(0.42);

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(useSomniStore.getState().playbackVolume).toBe(0.42);
    expect(played.id).toBe('sleep');
    expect(played.playbackVolume).toBe(0.42);
    expect(somniAudioEngine.pause).not.toHaveBeenCalled();
    expect(somniAudioEngine.stop).not.toHaveBeenCalled();
  });

  it('updates the active saved session ambient layer used for playback without touching global layer state', async () => {
    await useSomniStore.getState().startSession('sleep');
    const globalRainBefore = useSomniStore.getState().layers.find((layer) => layer.id === 'rain')?.enabled;
    jest.clearAllMocks();

    const updated = useSomniStore.getState().updateActiveSessionAmbientLayer('rain', { enabled: true, volume: 0.67 });

    const sleep = useSomniStore.getState().sessions.find((session) => session.id === 'sleep');
    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(updated).toBe(true);
    expect(useSomniStore.getState().layers.find((layer) => layer.id === 'rain')?.enabled).toBe(globalRainBefore);
    expect(sleep?.ambientLayers.find((layer) => layer.id === 'rain')).toMatchObject({ enabled: true, volume: 0.67 });
    expect(played.id).toBe('sleep');
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'rain')).toMatchObject({ enabled: true, volume: 0.67 });
  });

  it('updates a paused active saved session layer without resuming until normal playback resume', async () => {
    await useSomniStore.getState().startSession('sleep');
    await useSomniStore.getState().togglePlayback();
    jest.clearAllMocks();

    const updated = useSomniStore.getState().updateActiveSessionAmbientLayer('rain', { enabled: true });

    const sleep = useSomniStore.getState().sessions.find((session) => session.id === 'sleep');
    expect(updated).toBe(true);
    expect(useSomniStore.getState().isPlaying).toBe(false);
    expect(somniAudioEngine.play).not.toHaveBeenCalled();
    expect(sleep?.ambientLayers.find((layer) => layer.id === 'rain')?.enabled).toBe(true);

    await useSomniStore.getState().togglePlayback();

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.id).toBe('sleep');
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'rain')).toMatchObject({ enabled: true });
  });

  it('ignores Player ambient updates outside a valid saved session playback context', async () => {
    await useSomniStore.getState().startLayerPreview();
    jest.clearAllMocks();

    const updated = useSomniStore.getState().updateActiveSessionAmbientLayer('rain', { enabled: true });

    expect(updated).toBe(false);
    expect(useSomniStore.getState().activePlaybackContext?.type).toBe('layerPreview');
    expect(useSomniStore.getState().sessions.find((session) => session.id === 'sleep')?.ambientLayers.find((layer) => layer.id === 'rain')?.enabled).toBe(false);
    expect(somniAudioEngine.play).not.toHaveBeenCalled();
  });

  it('blocks saving a layer mix that contains temporary web imported audio', () => {
    useSomniStore.setState((state) => ({
      managedAudioAssets: [{ id: 'asset-temp', name: 'Browser piano.mp3', uri: 'blob:preview-url', mimeType: 'audio/mpeg', createdAt: 123, temporary: true }],
      layerDraft: {
        ...state.layerDraft,
        importedLayers: [{
          id: 'imported-asset-temp',
          assetId: 'asset-temp',
          name: 'Browser piano.mp3',
          enabled: true,
          volume: 0.45,
          stereo: 'center',
          movement: false,
          fade: false,
          loop: true,
          sourceType: 'imported',
        }],
      },
    }));

    const saved = useSomniStore.getState().saveLayerMix('Temporary Mix');

    expect(saved).toBeNull();
    expect(useSomniStore.getState().sessions.some((session) => session.title === 'Temporary Mix')).toBe(false);
    expect(useSomniStore.getState().audioError).toContain('temporary imported sound');
  });

  it('blocks saving a session that contains temporary imported audio', () => {
    useSomniStore.setState({
      managedAudioAssets: [{ id: 'asset-temp', name: 'Browser piano.mp3', uri: 'blob:preview-url', mimeType: 'audio/mpeg', createdAt: 123, temporary: true }],
    });

    const saved = useSomniStore.getState().saveSession({
      ...simplePresets[0],
      id: 'session-temp-import',
      title: 'Temporary Import Session',
      builtIn: false,
      importedLayers: [{
        id: 'imported-asset-temp',
        assetId: 'asset-temp',
        name: 'Browser piano.mp3',
        enabled: true,
        volume: 0.45,
        stereo: 'center',
        movement: false,
        fade: false,
        loop: true,
        sourceType: 'imported',
      }],
    });

    expect(saved).toBe(false);
    expect(useSomniStore.getState().sessions.some((session) => session.id === 'session-temp-import')).toBe(false);
    expect(useSomniStore.getState().audioError).toContain('temporary imported sound');
  });

  it('does not persist managed blob assets or imported layer references to them', () => {
    const tempLayer = {
      id: 'imported-asset-temp',
      assetId: 'asset-temp',
      name: 'Browser piano.mp3',
      enabled: true,
      volume: 0.45,
      stereo: 'center' as const,
      movement: false,
      fade: false,
      loop: true,
      sourceType: 'imported' as const,
    };
    useSomniStore.setState((state) => ({
      managedAudioAssets: [
        { id: 'asset-temp', name: 'Browser piano.mp3', uri: 'blob:preview-url', mimeType: 'audio/mpeg', createdAt: 123, temporary: true },
        { id: 'asset-durable', name: 'Native rain.m4a', uri: 'file:///somni/audio/rain.m4a', mimeType: 'audio/mp4', createdAt: 456, temporary: false },
      ],
      layerDraft: { ...state.layerDraft, importedLayers: [tempLayer] },
      sessions: [...state.sessions, { ...simplePresets[0], id: 'session-temp-import', builtIn: false, importedLayers: [tempLayer] }],
    }));

    const partialize = useSomniStore.persist.getOptions().partialize as (state: ReturnType<typeof useSomniStore.getState>) => Partial<ReturnType<typeof useSomniStore.getState>>;
    const persisted = partialize(useSomniStore.getState());

    expect(persisted.managedAudioAssets?.map((asset) => asset.id)).toEqual(['asset-durable']);
    expect(persisted.managedAudioAssets?.some((asset) => asset.uri.startsWith('blob:'))).toBe(false);
    expect(persisted.layerDraft?.importedLayers).toEqual([]);
    expect(persisted.sessions?.find((session) => session.id === 'session-temp-import')?.importedLayers).toEqual([]);
  });

  it('blocks saving a journey block template that contains temporary imported audio', () => {
    useSomniStore.setState({
      managedAudioAssets: [{ id: 'asset-temp', name: 'Browser piano.mp3', uri: 'blob:preview-url', mimeType: 'audio/mpeg', createdAt: 123, temporary: true }],
    });
    const stage = {
      ...simplePresets[0].stages[0],
      importedLayers: [{
        id: 'imported-asset-temp',
        assetId: 'asset-temp',
        name: 'Browser piano.mp3',
        enabled: true,
        volume: 0.45,
        stereo: 'center' as const,
        movement: false,
        fade: false,
        loop: true,
        sourceType: 'imported' as const,
      }],
    };

    const saved = useSomniStore.getState().saveJourneyBlockTemplate(stage);

    expect(saved).toBeNull();
    expect(useSomniStore.getState().journeyBlockTemplates).toEqual([]);
    expect(useSomniStore.getState().audioError).toContain('temporary imported sound');
  });
});
