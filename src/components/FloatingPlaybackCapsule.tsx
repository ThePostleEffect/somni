import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSomniStore } from '../store/useSomniStore';
import { useSomniTheme } from '../theme/ThemeProvider';
import { colors, spacing } from '../theme/tokens';
import { getFloatingPlaybackCapsuleOverlayProps, getFloatingPlaybackCapsuleState, useNativeFloatingPlaybackAnimationDriver } from './floatingPlaybackCapsuleState';
import { NowPlayingSheet } from './NowPlayingSheet';
import { getNowPlayingDetails } from './nowPlayingDetails';

const barSeeds = [0.42, 0.72, 0.5, 0.92, 0.62, 1, 0.7, 0.9, 0.54, 0.78, 0.46];
const moteSeeds = [
  { left: 21, top: 12, delay: 0 },
  { left: 44, top: 8, delay: 160 },
  { left: 63, top: 15, delay: 320 },
];

export function FloatingPlaybackCapsule() {
  const theme = useSomniTheme();
  const insets = useSafeAreaInsets();
  const activePlaybackContext = useSomniStore((state) => state.activePlaybackContext);
  const activeSessionId = useSomniStore((state) => state.activeSessionId);
  const activeTemporarySession = useSomniStore((state) => state.activeTemporarySession);
  const activeLayerPreviewSession = useSomniStore((state) => state.activeLayerPreviewSession);
  const sessions = useSomniStore((state) => state.sessions);
  const isPlaying = useSomniStore((state) => state.isPlaying);
  const togglePlayback = useSomniStore((state) => state.togglePlayback);
  const stop = useSomniStore((state) => state.stop);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const pulse = useRef(new Animated.Value(0)).current;
  const useNativeDriver = useNativeFloatingPlaybackAnimationDriver(Platform.OS);
  const overlayProps = getFloatingPlaybackCapsuleOverlayProps(Platform.OS);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  const capsuleState = getFloatingPlaybackCapsuleState({
    activePlaybackContext,
    activeSessionId,
    activeTemporarySession,
    activeLayerPreviewSession,
    isPlaying,
    reduceMotion,
  });
  const nowPlayingDetails = useMemo(() => getNowPlayingDetails({
    activePlaybackContext,
    sessions,
    activeTemporarySession,
    activeLayerPreviewSession,
  }), [activeLayerPreviewSession, activePlaybackContext, activeTemporarySession, sessions]);

  useEffect(() => {
    pulse.stopAnimation();
    if (!capsuleState.visible || reduceMotion) {
      pulse.setValue(0.2);
      return;
    }
    const duration = capsuleState.motion === 'active' ? 1200 : 3800;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver }),
      Animated.timing(pulse, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [capsuleState.motion, capsuleState.visible, pulse, reduceMotion, useNativeDriver]);

  const animatedBars = useMemo(() => barSeeds.map((seed, index) => {
    const drift = index % 2 === 0 ? 0.1 : -0.08;
    const activeScale = 0.48 + seed * 0.95;
    const idleScale = 0.34 + seed * 0.2;
    return {
      height: 12 + seed * 22,
      opacity: 0.54 + seed * 0.4,
      scaleY: pulse.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [
          idleScale,
          capsuleState.waveformIntensity * activeScale,
          Math.max(0.3, idleScale + drift),
        ],
      }),
    };
  }), [capsuleState.waveformIntensity, pulse]);

  if (!capsuleState.visible) return null;

  return (
    <View pointerEvents={overlayProps.pointerEvents} style={[styles.overlay, overlayProps.style as object, { bottom: Math.max(insets.bottom + 78, 92) }]}>
      <BlurView intensity={Platform.OS === 'web' ? 34 : 42} tint="dark" style={[styles.capsule, { borderColor: theme.colors.border, shadowColor: theme.colors.primaryDeep }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={capsuleState.playPauseLabel}
          hitSlop={8}
          onPress={() => void togglePlayback()}
          style={({ pressed }) => [styles.roundButton, styles.playButton, { backgroundColor: theme.colors.primary }, pressed && styles.pressed]}
        >
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={21} color={theme.colors.background} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Now Playing"
          hitSlop={8}
          onPress={() => setNowPlayingOpen(true)}
          style={[styles.waveformShell, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }]}
        >
          <View style={styles.waveformGlow} />
          <View style={styles.bars}>
            {animatedBars.map((bar, index) => (
              <Animated.View
                key={`${bar.height}-${index}`}
                style={[
                  styles.bar,
                  {
                    height: bar.height,
                    opacity: bar.opacity,
                    backgroundColor: index % 3 === 1 ? theme.colors.secondary : theme.colors.primary,
                    transform: [{ scaleY: bar.scaleY }],
                  },
                ]}
              />
            ))}
          </View>
          {capsuleState.shimmerEnabled && moteSeeds.map((mote, index) => (
            <Animated.View
              key={`${mote.left}-${index}`}
              style={[
                styles.mote,
                {
                  left: mote.left,
                  top: mote.top,
                  opacity: pulse.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, 0.62, 0] }),
                  transform: [
                    { translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [4 + index, -5 - index] }) },
                    { scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.7, 1, 0.5] }) },
                  ],
                },
              ]}
            />
          ))}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Stop and close playback"
          hitSlop={8}
          onPress={stop}
          style={({ pressed }) => [styles.roundButton, styles.closeButton, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceHigh }, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={20} color={theme.colors.text} />
        </Pressable>
      </BlurView>
      <NowPlayingSheet
        visible={nowPlayingOpen}
        details={nowPlayingDetails}
        isPlaying={isPlaying}
        onClose={() => setNowPlayingOpen(false)}
        onTogglePlayback={() => void togglePlayback()}
        onStop={stop}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  capsule: {
    width: 188,
    minHeight: 58,
    borderRadius: 29,
    borderWidth: 1,
    padding: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    overflow: 'hidden',
    shadowOpacity: 0.34,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    shadowColor: colors.primary,
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  closeButton: {
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.74,
    transform: [{ scale: 0.98 }],
  },
  waveformShell: {
    width: 78,
    height: 42,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveformGlow: {
    position: 'absolute',
    width: 86,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(113,199,236,0.11)',
  },
  bars: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  bar: {
    width: 3,
    borderRadius: 2,
  },
  mote: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(246,244,255,0.92)',
  },
});
