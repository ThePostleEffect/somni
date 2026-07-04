import {
  OPENING_VIDEO_ACCESSIBILITY_LABEL,
  OPENING_VIDEO_FALLBACK_TIMEOUT_MS,
  OPENING_VIDEO_FILE_NAME,
  getOpeningVideoPlaybackMode,
  resolveOpeningVideoUri,
  shouldMuteOpeningVideo,
  shouldShowOpeningSequence,
} from '../openingSequenceContent';

describe('opening sequence content', () => {
  it('uses the packaged branded intro video', () => {
    expect(OPENING_VIDEO_FILE_NAME).toBe('application-intro.mp4');
    expect(OPENING_VIDEO_ACCESSIBILITY_LABEL).toBe('Somni branded opening video');
  });

  it('keeps the video fallback short enough for app startup', () => {
    expect(OPENING_VIDEO_FALLBACK_TIMEOUT_MS).toBeGreaterThanOrEqual(5000);
    expect(OPENING_VIDEO_FALLBACK_TIMEOUT_MS).toBeLessThanOrEqual(6000);
  });

  it('only shows while the sequence has not completed', () => {
    expect(shouldShowOpeningSequence(false)).toBe(true);
    expect(shouldShowOpeningSequence(true)).toBe(false);
  });

  it('uses a browser-native video element on web and Expo Video on native', () => {
    expect(getOpeningVideoPlaybackMode('web')).toBe('html-video');
    expect(shouldMuteOpeningVideo('web')).toBe(true);
    expect(getOpeningVideoPlaybackMode('ios')).toBe('expo-video');
    expect(shouldMuteOpeningVideo('ios')).toBe(false);
    expect(getOpeningVideoPlaybackMode('android')).toBe('expo-video');
  });

  it('resolves Metro web video module URLs directly', () => {
    expect(resolveOpeningVideoUri('/assets/opening-video/application-intro.hash.mp4')).toBe(
      '/assets/opening-video/application-intro.hash.mp4'
    );
    expect(resolveOpeningVideoUri({ uri: '/assets/from-object.mp4' })).toBe('/assets/from-object.mp4');
    expect(resolveOpeningVideoUri(42, () => ({ uri: '/assets/from-resolver.mp4' }))).toBe(
      '/assets/from-resolver.mp4'
    );
  });
});
