import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { useSomniTheme } from '../theme/ThemeProvider';
import { themeHeroAssets } from '../theme/themeAssets';
import {
  getHomeHeroMotionConfig,
  HOME_HERO_DRIFT_DURATION_MS,
  HOME_HERO_LIGHT_DURATION_MS,
  HOME_HERO_WATER_DURATION_MS,
} from './homeHeroMotion';

export function LivingThemeArtwork({ children, style, imageStyle }: { children?: ReactNode; style?: StyleProp<ViewStyle>; imageStyle?: StyleProp<ImageStyle> }) {
  const theme = useSomniTheme();
  const drift = useRef(new Animated.Value(0)).current;
  const light = useRef(new Animated.Value(0)).current;
  const water = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  const config = useMemo(() => getHomeHeroMotionConfig(reduceMotion), [reduceMotion]);
  const useNativeDriver = Platform.OS !== 'web';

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

  useEffect(() => {
    drift.stopAnimation();
    light.stopAnimation();
    water.stopAnimation();
    if (!config.enabled) {
      drift.setValue(0);
      light.setValue(0.25);
      water.setValue(0.2);
      return;
    }

    const driftLoop = Animated.loop(Animated.sequence([
      Animated.timing(drift, { toValue: 1, duration: HOME_HERO_DRIFT_DURATION_MS, easing: Easing.inOut(Easing.sin), useNativeDriver }),
      Animated.timing(drift, { toValue: 0, duration: HOME_HERO_DRIFT_DURATION_MS, easing: Easing.inOut(Easing.sin), useNativeDriver }),
    ]));
    const lightLoop = Animated.loop(Animated.sequence([
      Animated.timing(light, { toValue: 1, duration: HOME_HERO_LIGHT_DURATION_MS, easing: Easing.inOut(Easing.sin), useNativeDriver }),
      Animated.timing(light, { toValue: 0, duration: HOME_HERO_LIGHT_DURATION_MS, easing: Easing.inOut(Easing.sin), useNativeDriver }),
    ]));
    const waterLoop = Animated.loop(Animated.sequence([
      Animated.timing(water, { toValue: 1, duration: HOME_HERO_WATER_DURATION_MS, easing: Easing.inOut(Easing.sin), useNativeDriver }),
      Animated.timing(water, { toValue: 0, duration: HOME_HERO_WATER_DURATION_MS, easing: Easing.inOut(Easing.sin), useNativeDriver }),
    ]));

    driftLoop.start();
    lightLoop.start();
    waterLoop.start();
    return () => {
      driftLoop.stop();
      lightLoop.stop();
      waterLoop.stop();
    };
  }, [config.enabled, drift, light, useNativeDriver, water]);

  const scale = config.enabled ? drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: config.imageScaleRange }) : 1;
  const translateX = config.enabled ? drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: config.driftXRange }) : 0;
  const translateY = config.enabled ? drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: config.driftYRange }) : 0;
  const lightOpacity = config.enabled ? light.interpolate({ inputRange: [0, 0.5, 1], outputRange: config.lightOpacityRange }) : 0.18;
  const waterOpacity = config.enabled ? water.interpolate({ inputRange: [0, 0.5, 1], outputRange: config.waterOpacityRange }) : 0.2;
  const waterShift = config.enabled ? water.interpolate({ inputRange: [0, 1], outputRange: [-18, 18] }) : 0;

  return (
    <View style={[styles.frame, style]}>
      <Animated.Image
        source={themeHeroAssets[theme.id]}
        resizeMode="cover"
        style={[styles.image, imageStyle, { transform: [{ scale }, { translateX }, { translateY }] }]}
      />
      <Animated.View pointerEvents="none" style={[styles.moonlight, { opacity: lightOpacity, backgroundColor: theme.colors.secondary }]} />
      <Animated.View pointerEvents="none" style={[styles.waterLayer, { opacity: waterOpacity, transform: [{ translateX: waterShift }] }]}>
        <View style={[styles.waterLine, { backgroundColor: theme.colors.secondary }]} />
        <View style={[styles.waterLine, styles.waterLineShort, { backgroundColor: theme.colors.primary }]} />
        <View style={[styles.waterLine, styles.waterLineLower, { backgroundColor: theme.colors.secondary }]} />
      </Animated.View>
      <LinearGradient colors={theme.gradients.hero} style={styles.content}>{children}</LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: '#050817',
  },
  image: {
    ...StyleSheet.absoluteFill,
    width: '106%',
    height: '106%',
    left: '-3%',
    top: '-3%',
  },
  content: {
    flex: 1,
  },
  moonlight: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: 72,
    alignSelf: 'center',
    transform: [{ scaleX: 1.24 }],
  },
  waterLayer: {
    position: 'absolute',
    left: 32,
    right: 32,
    bottom: 62,
    gap: 10,
  },
  waterLine: {
    height: 1,
    borderRadius: 1,
    opacity: 0.72,
  },
  waterLineShort: {
    width: '74%',
    alignSelf: 'center',
    opacity: 0.56,
  },
  waterLineLower: {
    width: '58%',
    alignSelf: 'flex-end',
    opacity: 0.42,
  },
});
