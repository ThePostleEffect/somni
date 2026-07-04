import { layerCatalog } from '../../data/presets';
import type { AmbientLayer } from '../types';
import { buildSoundPreviewSession } from '../soundBrowser';

describe('buildSoundPreviewSession', () => {
  it('creates an unsaved ambient-only preview for the selected bundled sound', () => {
    const rain = layerCatalog.find((layer) => layer.id === 'rain')!;
    const session = buildSoundPreviewSession(rain);

    expect(session).toMatchObject({
      id: 'sound-preview-rain',
      title: 'Rain',
      mode: 'layers',
      durationMinutes: 30,
      binauralEnabled: false,
      favorite: false,
      builtIn: false,
      asmrTriggers: [],
    });
    expect(session.stages).toEqual([
      expect.objectContaining({
        id: 'sound-preview-rain-stage',
        name: 'Rain',
        durationMinutes: 30,
        description: 'Bundled sound preview',
      }),
    ]);
    expect(session.ambientLayers.find((layer: AmbientLayer) => layer.id === 'rain')).toMatchObject({
      enabled: true,
      stereo: 'center',
      movement: false,
    });
    expect(session.ambientLayers.filter((layer: AmbientLayer) => layer.enabled).map((layer: AmbientLayer) => layer.id)).toEqual(['rain']);
  });
});
