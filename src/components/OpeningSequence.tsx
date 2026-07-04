import { useEventListener } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import { createElement, useCallback, useEffect, useMemo, useRef } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import {
  OPENING_VIDEO_ACCESSIBILITY_LABEL,
  OPENING_VIDEO_FALLBACK_TIMEOUT_MS,
  getOpeningVideoPlaybackMode,
  resolveOpeningVideoUri,
  shouldMuteOpeningVideo,
} from './openingSequenceContent';

const openingVideo = require('../../assets/opening-video/application-intro.mp4');
const webVideoStyle = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  objectPosition: 'center center',
  backgroundColor: '#030712',
} as const;

export function OpeningSequence({ onComplete }: { onComplete: () => void }) {
  if (getOpeningVideoPlaybackMode(Platform.OS) === 'html-video') {
    return <WebOpeningVideo onComplete={onComplete} />;
  }

  return <NativeOpeningVideo onComplete={onComplete} />;
}

function NativeOpeningVideo({ onComplete }: { onComplete: () => void }) {
  const completeRef = useRef(false);
  const player = useVideoPlayer(openingVideo, (videoPlayer) => {
    videoPlayer.loop = false;
    videoPlayer.muted = Platform.OS === 'web';
    videoPlayer.volume = 1;
    videoPlayer.play();
  });

  const complete = useCallback(() => {
    if (completeRef.current) return;
    completeRef.current = true;
    onComplete();
  }, [onComplete]);

  useEventListener(player, 'playToEnd', complete);

  useEffect(() => {
    const fallbackTimer = setTimeout(complete, OPENING_VIDEO_FALLBACK_TIMEOUT_MS);

    return () => {
      clearTimeout(fallbackTimer);
      player.pause();
    };
  }, [complete, player]);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={OPENING_VIDEO_ACCESSIBILITY_LABEL}
      style={styles.overlay}
    >
      <VideoView
        player={player}
        contentFit="cover"
        nativeControls={false}
        playsInline
        allowsPictureInPicture={false}
        style={styles.video}
      />
    </View>
  );
}

function WebOpeningVideo({ onComplete }: { onComplete: () => void }) {
  const videoRef = useRef<{ play?: () => Promise<void>; pause?: () => void } | null>(null);
  const completeRef = useRef(false);
  const sourceUri = useMemo(
    () => resolveOpeningVideoUri(openingVideo, Image.resolveAssetSource),
    []
  );
  const complete = useCallback(() => {
    if (completeRef.current) return;
    completeRef.current = true;
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const video = videoRef.current;
    const playPromise = video?.play?.();
    const fallbackTimer = setTimeout(complete, OPENING_VIDEO_FALLBACK_TIMEOUT_MS);
    playPromise?.catch?.(() => {
      // Browser autoplay policies can reject play(); the fallback timer still advances.
    });

    return () => {
      clearTimeout(fallbackTimer);
      video?.pause?.();
    };
  }, [complete]);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={OPENING_VIDEO_ACCESSIBILITY_LABEL}
      style={styles.overlay}
    >
      {createElement('video', {
        ref: videoRef,
        src: sourceUri,
        autoPlay: true,
        muted: shouldMuteOpeningVideo('web'),
        playsInline: true,
        controls: false,
        onEnded: complete,
        onError: complete,
        style: webVideoStyle,
      } as never)}
    </View>
  );
}

export function getOpeningSequenceAssetCount() {
  return 1;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 11000,
    elevation: 11000,
    backgroundColor: '#030712',
  },
  video: {
    width: '100%',
    height: '100%',
  },
});
