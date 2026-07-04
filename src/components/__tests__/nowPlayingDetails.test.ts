import { journeyPresets, simplePresets } from '../../data/presets';
import type { SomniSession } from '../../domain/types';
import { getNowPlayingDetails } from '../nowPlayingDetails';

const previewSession: SomniSession = {
  ...simplePresets[0],
  id: 'preview-1',
  title: 'Preview Mix',
  mode: 'layers',
  ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' || layer.id === 'forest' })),
  importedLayers: [{
    id: 'imported-1',
    assetId: 'asset-1',
    name: 'Window rain.m4a',
    enabled: true,
    volume: 0.5,
    stereo: 'center',
    movement: false,
    fade: false,
    loop: true,
    sourceType: 'imported',
  }],
};

describe('getNowPlayingDetails', () => {
  it('returns hidden state when there is no active playback context', () => {
    expect(getNowPlayingDetails({
      activePlaybackContext: null,
      sessions: simplePresets,
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
    })).toEqual({ visible: false });
  });

  it('describes an active saved session with sound details', () => {
    const details = getNowPlayingDetails({
      activePlaybackContext: { type: 'session', id: 'deep-sleep' },
      sessions: simplePresets,
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
    });

    expect(details).toMatchObject({
      visible: true,
      playbackTypeLabel: 'Sleep Session',
      title: 'Deep Sleep',
    });
    expect(details.visible && details.soundSummary).toContain('Rain');
    expect(details.visible && details.soundSummary).toContain('2.0 Hz tone');
  });

  it('describes a layer preview separately from saved sessions', () => {
    const details = getNowPlayingDetails({
      activePlaybackContext: { type: 'layerPreview', id: 'preview-1' },
      sessions: simplePresets,
      activeTemporarySession: null,
      activeLayerPreviewSession: previewSession,
    });

    expect(details).toMatchObject({
      visible: true,
      playbackTypeLabel: 'Layer Preview',
      title: 'Preview Mix',
    });
    expect(details.visible && details.soundSummary).toContain('Rain');
    expect(details.visible && details.soundSummary).toContain('1 custom sound');
  });

  it('describes an active temporary journey without requiring a saved session row', () => {
    const journey = { ...journeyPresets[0], id: 'journey-live', title: 'Fast Sleeper Draft', builtIn: false, favorite: false };
    const details = getNowPlayingDetails({
      activePlaybackContext: { type: 'temporarySession', id: 'journey-live' },
      sessions: simplePresets,
      activeTemporarySession: journey,
      activeLayerPreviewSession: null,
    });

    expect(details).toMatchObject({
      visible: true,
      playbackTypeLabel: 'Journey',
      title: 'Fast Sleeper Draft',
    });
    expect(details.visible && details.stages.map((stage) => stage.name)).toEqual(['Calm Mind', 'Drift Off', 'Deep Sleep', 'Stay Asleep']);
  });

  it('shows journey stage structure without claiming exact progress', () => {
    const journey = journeyPresets[0];
    const details = getNowPlayingDetails({
      activePlaybackContext: { type: 'session', id: journey.id },
      sessions: [journey],
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
    });

    expect(details).toMatchObject({
      visible: true,
      playbackTypeLabel: 'Journey',
      title: journey.title,
      progressNote: 'Exact journey progress is not tracked yet. This shows the planned stage order.',
    });
    expect(details.visible && details.stages.map((stage) => stage.name)).toEqual(['Calm Mind', 'Drift Off', 'Deep Sleep', 'Stay Asleep']);
    expect(details.visible && details.currentStage).toBeNull();
  });
});
