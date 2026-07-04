import { layerCatalog } from '../../data/presets';
import { getSoundManifestEntry } from '../soundManifest';

describe('soundManifest', () => {
  it('defines playable loop config for every built-in ambient layer', () => {
    layerCatalog.forEach((layer) => {
      const entry = getSoundManifestEntry(layer.id);

      expect(entry).toMatchObject({ id: layer.id, displayName: layer.name });
      expect(entry?.filePath).toContain('assets/audio/ambient/');
      expect(entry?.defaultVolume).toBeGreaterThan(0);
      expect(entry?.loopMode).not.toBe('normal');
      if (entry?.loopMode === 'crossfade') {
        expect(entry.crossfadeSeconds).toBeGreaterThanOrEqual(6);
        expect(entry.durationSeconds).toBeGreaterThan(entry.crossfadeSeconds);
      }
    });
  });

  it('routes space ambience to the procedural sleep-safe ambience fallback', () => {
    expect(getSoundManifestEntry('space')).toMatchObject({
      id: 'space',
      displayName: 'Space Ambience',
      filePath: 'assets/audio/ambient/space.m4a',
      loopMode: 'procedural',
      proceduralId: 'space-drone',
    });
  });

  it('marks replaced ambient beds as long crossfaded samples', () => {
    ['rain', 'heavy-rain', 'forest', 'ocean', 'river', 'fireplace', 'thunder', 'white-noise'].forEach((id) => {
      expect(getSoundManifestEntry(id)).toMatchObject({
        id,
        durationSeconds: 180,
        crossfadeSeconds: 8,
        loopMode: 'crossfade',
      });
    });
  });

  it('assigns the heavier recording to Heavy Rain and the lighter recording to Rain', () => {
    expect(getSoundManifestEntry('rain')).toMatchObject({
      id: 'rain',
      displayName: 'Rain',
      filePath: 'assets/audio/ambient/heavy-rain.m4a',
    });
    expect(getSoundManifestEntry('heavy-rain')).toMatchObject({
      id: 'heavy-rain',
      displayName: 'Heavy Rain',
      filePath: 'assets/audio/ambient/rain.m4a',
    });
  });

  it('labels the thunder layer as Thunder Storm', () => {
    expect(getSoundManifestEntry('thunder')).toMatchObject({
      id: 'thunder',
      displayName: 'Thunder Storm',
    });
  });

  it('removes retired Layer Studio sounds from the manifest', () => {
    ['pink-noise', 'brown-noise', 'fan', 'wind'].forEach((id) => {
      expect(getSoundManifestEntry(id)).toBeUndefined();
    });
  });
});
