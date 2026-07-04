export const OPENING_VIDEO_FILE_NAME = 'application-intro.mp4';
export const OPENING_VIDEO_ACCESSIBILITY_LABEL = 'Somni branded opening video';
export const OPENING_VIDEO_FALLBACK_TIMEOUT_MS = 5800;

export type OpeningVideoPlaybackMode = 'html-video' | 'expo-video';
type ResolvedOpeningVideoSource = { uri?: string } | null | undefined;

export function shouldShowOpeningSequence(complete: boolean) {
  return !complete;
}

export function getOpeningVideoPlaybackMode(platform: string): OpeningVideoPlaybackMode {
  return platform === 'web' ? 'html-video' : 'expo-video';
}

export function shouldMuteOpeningVideo(platform: string) {
  return platform === 'web';
}

export function resolveOpeningVideoUri(
  source: string | number | { uri?: string },
  resolveAssetSource?: (source: number | { uri?: string }) => ResolvedOpeningVideoSource
) {
  if (typeof source === 'string') return source;
  if (typeof source === 'object' && source.uri) return source.uri;
  return resolveAssetSource?.(source)?.uri ?? null;
}
