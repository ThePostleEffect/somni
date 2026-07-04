import { getFloatingPlaybackCapsuleState, getFloatingPlaybackCapsuleOverlayProps, useNativeFloatingPlaybackAnimationDriver } from '../floatingPlaybackCapsuleState';

describe('floating playback capsule state', () => {
  it('is hidden when there is no active playback context', () => {
    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: null,
      activeSessionId: null,
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
      isPlaying: false,
    })).toMatchObject({ visible: false });
  });

  it('is visible for an active saved session', () => {
    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: { type: 'session', id: 'sleep' },
      activeSessionId: 'sleep',
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
      isPlaying: true,
    })).toMatchObject({
      visible: true,
      playbackType: 'session',
      motion: 'active',
      playPauseLabel: 'Pause playback',
    });
  });

  it('stays visible for a paused resumable saved session', () => {
    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: { type: 'session', id: 'sleep' },
      activeSessionId: 'sleep',
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
      isPlaying: false,
    })).toMatchObject({
      visible: true,
      playbackType: 'session',
      motion: 'idle',
      playPauseLabel: 'Resume playback',
    });
  });

  it('is visible for an active temporary live session', () => {
    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: { type: 'temporarySession', id: 'journey-live' },
      activeSessionId: 'journey-live',
      activeTemporarySession: { id: 'journey-live' },
      activeLayerPreviewSession: null,
      isPlaying: true,
    })).toMatchObject({
      visible: true,
      playbackType: 'temporarySession',
      motion: 'active',
      playPauseLabel: 'Pause playback',
    });
  });

  it('is visible for a paused resumable Layer Studio preview', () => {
    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: { type: 'layerPreview', id: 'preview-1' },
      activeSessionId: null,
      activeTemporarySession: null,
      activeLayerPreviewSession: { id: 'preview-1' },
      isPlaying: false,
    })).toMatchObject({
      visible: true,
      playbackType: 'layerPreview',
      motion: 'idle',
      waveformIntensity: 0.34,
    });
  });

  it('hides invalid playback contexts instead of treating them as resumable', () => {
    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: { type: 'layerPreview', id: 'preview-1' },
      activeSessionId: null,
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
      isPlaying: false,
    })).toMatchObject({ visible: false });

    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: { type: 'session', id: 'sleep' },
      activeSessionId: 'focus',
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
      isPlaying: false,
    })).toMatchObject({ visible: false });
  });

  it('disables shimmer when reduced motion is requested', () => {
    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: { type: 'temporarySession', id: 'journey-live' },
      activeSessionId: 'journey-live',
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
      isPlaying: false,
    })).toMatchObject({ visible: false });

    expect(getFloatingPlaybackCapsuleState({
      activePlaybackContext: { type: 'session', id: 'sleep' },
      activeSessionId: 'sleep',
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
      isPlaying: true,
      reduceMotion: true,
    })).toMatchObject({
      visible: true,
      motion: 'idle',
      shimmerEnabled: false,
    });
  });

  it('does not request the native animation driver on web', () => {
    expect(useNativeFloatingPlaybackAnimationDriver('web')).toBe(false);
    expect(useNativeFloatingPlaybackAnimationDriver('ios')).toBe(true);
  });

  it('keeps the web capsule layer above ordinary popups without blocking outside its bounds', () => {
    const props = getFloatingPlaybackCapsuleOverlayProps('web');

    expect(props.pointerEvents).toBe('box-none');
    expect(props.style).toMatchObject({
      position: 'fixed',
      zIndex: expect.any(Number),
    });
    expect((props.style.zIndex as number)).toBeGreaterThanOrEqual(10000);
  });
});
