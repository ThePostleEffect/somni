import { customJourneyPreset, layerCatalog, simplePresets } from '../presets';

describe('Somni presets', () => {
  it('uses a binaural-only Sleep preset for the home default', () => {
    const sleep = simplePresets[0];

    expect(sleep.id).toBe('sleep');
    expect(sleep.binauralEnabled ?? true).toBe(true);
    expect(sleep.ambientLayers.every((layer) => !layer.enabled)).toBe(true);
    expect(sleep.binaural.beatHz).toBeLessThanOrEqual(4);
  });

  it('exposes a blank custom journey preset with no prefilled nodes', () => {
    expect(customJourneyPreset.id).toBe('custom-journey');
    expect(customJourneyPreset.mode).toBe('journey');
    expect(customJourneyPreset.stages).toEqual([]);
    expect(customJourneyPreset.durationMinutes).toBe(0);
  });

  it('only exposes the current Layer Studio sound set', () => {
    const ids = layerCatalog.map((layer) => layer.id);

    expect(ids).toEqual(['rain', 'heavy-rain', 'ocean', 'forest', 'river', 'fireplace', 'space', 'thunder', 'white-noise']);
    expect(ids).not.toEqual(expect.arrayContaining(['pink-noise', 'brown-noise', 'fan', 'wind']));
  });
});
