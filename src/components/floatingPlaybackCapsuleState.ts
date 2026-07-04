type PlaybackContext = { type: 'session'; id: string } | { type: 'temporarySession'; id: string } | { type: 'layerPreview'; id: string } | null;

export type FloatingPlaybackCapsuleInput = {
  activePlaybackContext: PlaybackContext;
  activeSessionId: string | null;
  activeTemporarySession: { id: string } | null;
  activeLayerPreviewSession: { id: string } | null;
  isPlaying: boolean;
  reduceMotion?: boolean;
};

export type FloatingPlaybackCapsuleState = {
  visible: boolean;
  playbackType: 'session' | 'temporarySession' | 'layerPreview' | null;
  motion: 'active' | 'idle';
  waveformIntensity: number;
  shimmerEnabled: boolean;
  playPauseLabel: string;
};

export const FLOATING_PLAYBACK_CAPSULE_LAYER_Z_INDEX = 10000;

export function getFloatingPlaybackCapsuleState(input: FloatingPlaybackCapsuleInput): FloatingPlaybackCapsuleState {
  const visible = isValidPlaybackContext(input);
  const activeMotion = input.isPlaying && !input.reduceMotion;
  return {
    visible,
    playbackType: visible ? input.activePlaybackContext?.type ?? null : null,
    motion: activeMotion ? 'active' : 'idle',
    waveformIntensity: activeMotion ? 1 : 0.34,
    shimmerEnabled: Boolean(visible && input.isPlaying && !input.reduceMotion),
    playPauseLabel: input.isPlaying ? 'Pause playback' : 'Resume playback',
  };
}

export function useNativeFloatingPlaybackAnimationDriver(platform: string) {
  return platform !== 'web';
}

export function getFloatingPlaybackCapsuleOverlayProps(platform: string) {
  return {
    pointerEvents: 'box-none' as const,
    style: {
      position: platform === 'web' ? 'fixed' : 'absolute',
      zIndex: FLOATING_PLAYBACK_CAPSULE_LAYER_Z_INDEX,
      elevation: FLOATING_PLAYBACK_CAPSULE_LAYER_Z_INDEX,
    },
  };
}

function isValidPlaybackContext(input: FloatingPlaybackCapsuleInput) {
  const context = input.activePlaybackContext;
  if (!context) return false;
  if (context.type === 'session') return input.activeSessionId === context.id;
  if (context.type === 'temporarySession') return input.activeSessionId === context.id && input.activeTemporarySession?.id === context.id;
  return input.activeLayerPreviewSession?.id === context.id;
}
