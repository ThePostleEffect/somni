import { layerCatalog } from '../../data/presets';
import { buildSoundDiagnosticReport } from '../audioDiagnostics';
import { getSoundManifestEntry } from '../soundManifest';

describe('audioDiagnostics', () => {
  it('reports resolved, decoded, audible playback for an ambient layer', () => {
    const rain = layerCatalog.find((layer) => layer.id === 'rain')!;

    const report = buildSoundDiagnosticReport(rain, 201, { loopMode: 'crossfade', crossfadeSeconds: 8, durationSeconds: 180 }, 0.4, true);

    expect(report).toMatchObject({
      soundId: 'rain',
      displayName: 'Rain',
      filePath: getSoundManifestEntry('rain')?.filePath,
      resolvedSource: '201',
      loaded: true,
      defaultVolume: 0.32,
      assignedVolume: 0.4,
      loopMode: 'crossfade',
      crossfadeSeconds: 8,
      playbackStarted: true,
      problemsFound: [],
    });
    expect(report.duration).toBeGreaterThan(0);
    expect(report.peakAmplitude).toBeGreaterThan(0);
    expect(report.rmsLevel).toBeGreaterThan(0);
  });

  it('flags hard-looped or silent routing as a problem', () => {
    const forest = layerCatalog.find((layer) => layer.id === 'forest')!;

    const report = buildSoundDiagnosticReport(forest, 301, { loopMode: 'normal', crossfadeSeconds: 0, durationSeconds: 40 }, 0, false);

    expect(report.problemsFound).toEqual(expect.arrayContaining([
      'Assigned playback volume is zero.',
      'Playback did not start.',
      'Ambient layer is using hard native looping.',
    ]));
  });
});
