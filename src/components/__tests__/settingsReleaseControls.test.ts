import { releaseSettingsControls } from '../settingsReleaseControls';

describe('release Settings controls', () => {
  it('keeps only Settings controls backed by real behavior visible', () => {
    expect(releaseSettingsControls.visible).toEqual(['theme-selection']);
  });

  it('hides stored-only or fake Settings surfaces for release', () => {
    expect(releaseSettingsControls.hidden).toEqual(expect.arrayContaining([
      'default-session-length',
      'headphone-reminder',
      'background-playback',
      'comfort-filters',
      'fade-out-duration',
      'your-rhythm-stats',
      'clear-listening-history',
    ]));
  });
});
