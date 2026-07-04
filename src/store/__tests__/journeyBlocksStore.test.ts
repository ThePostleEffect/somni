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

import { journeyPresets } from '../../data/presets';
import { prepareJourneyStageForEditing } from '../../domain/journeyBlocks';
import { somniAudioEngine } from '../../audio/nativeAudioEngine';
import { useSomniStore } from '../useSomniStore';

describe('Journey block store actions', () => {
  beforeEach(() => {
    useSomniStore.setState(useSomniStore.getInitialState(), true);
    jest.clearAllMocks();
  });

  it('saves a stage as a reusable journey block template', () => {
    const stage = prepareJourneyStageForEditing(journeyPresets[0], journeyPresets[0].stages[0]);

    const template = useSomniStore.getState().saveJourneyBlockTemplate(stage);

    expect(template).not.toBeNull();
    if (!template) throw new Error('Expected durable journey block template to save.');
    expect(template.name).toBe(stage.name);
    expect(useSomniStore.getState().journeyBlockTemplates).toHaveLength(1);
    expect(useSomniStore.getState().journeyBlockTemplates[0].ambientLayers).not.toBe(stage.ambientLayers);
  });

  it('creates a new timeline stage from a saved block template', () => {
    const stage = prepareJourneyStageForEditing(journeyPresets[0], journeyPresets[0].stages[0]);
    const template = useSomniStore.getState().saveJourneyBlockTemplate({ ...stage, binauralEnabled: false });

    expect(template).not.toBeNull();
    if (!template) throw new Error('Expected durable journey block template to save.');
    const restored = useSomniStore.getState().createStageFromJourneyBlockTemplate(template.id, 1700000000000);

    expect(restored).toMatchObject({ id: 'journey-stage-1700000000000', name: template.name, binauralEnabled: false });
    expect(restored?.ambientLayers).toEqual(template.ambientLayers);
    expect(restored?.ambientLayers).not.toBe(template.ambientLayers);
  });

  it('imports a sound into the app library without attaching it to the current layer draft', async () => {
    await useSomniStore.getState().importUserSound({ name: 'Imported rain.m4a', uri: 'file:///cache/imported-rain.m4a', mimeType: 'audio/mp4', lastModified: 123 });

    expect(useSomniStore.getState().managedAudioAssets).toEqual([expect.objectContaining({ id: 'asset-1', name: 'Imported rain.m4a' })]);
    expect(useSomniStore.getState().layerDraft.importedLayers).toEqual([]);
  });

  it('resolves imported sounds attached to journey stages before playback', async () => {
    const session = {
      ...journeyPresets[0],
      id: 'custom-imported-journey',
      stages: [{
        ...prepareJourneyStageForEditing(journeyPresets[0], journeyPresets[0].stages[0]),
        importedLayers: [{
          id: 'imported-asset-1',
          assetId: 'asset-1',
          name: 'Imported rain.m4a',
          enabled: true,
          volume: 0.5,
          stereo: 'center' as const,
          movement: false,
          fade: false,
          loop: true,
          sourceType: 'imported' as const,
        }],
      }],
      builtIn: false,
    };
    useSomniStore.setState({ managedAudioAssets: [{ id: 'asset-1', name: 'Imported rain.m4a', uri: 'file:///somni/imported-rain.m4a', mimeType: 'audio/mp4', size: 1000, createdAt: 123, temporary: false }] });
    useSomniStore.getState().saveSession(session);

    await useSomniStore.getState().startSession('custom-imported-journey');

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.stages[0].importedLayers[0].assetId).toBe('file:///somni/imported-rain.m4a');
  });

  it('starts a playable journey draft without saving it to Favorites', async () => {
    const draft = {
      ...journeyPresets[0],
      id: 'journey-live',
      title: 'Fast Sleeper Draft',
      favorite: false,
      builtIn: false,
    };

    await useSomniStore.getState().startTemporarySession(draft);

    expect(useSomniStore.getState().activePlaybackContext).toEqual({ type: 'temporarySession', id: 'journey-live' });
    expect(useSomniStore.getState().activeSessionId).toBe('journey-live');
    expect(useSomniStore.getState().activeTemporarySession?.title).toBe('Fast Sleeper Draft');
    expect(useSomniStore.getState().isPlaying).toBe(true);
    expect(useSomniStore.getState().savedSessionIds).not.toContain('journey-live');
    expect(useSomniStore.getState().sessions.some((session) => session.id === 'journey-live')).toBe(false);
    expect((somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0].title).toBe('Fast Sleeper Draft');
  });
});
