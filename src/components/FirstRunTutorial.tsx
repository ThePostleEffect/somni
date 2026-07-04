import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { usePathname } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSomniTheme } from '../theme/ThemeProvider';
import type { SomniTheme } from '../theme/themes';
import { radii, spacing } from '../theme/tokens';
import {
  ONBOARDING_TUTORIAL_COMPLETE_VALUE,
  type ContextualOnboardingTipId,
  type OnboardingTutorialStep,
  contextualOnboardingTips,
  getContextualOnboardingTip,
  getOnboardingTipStorageKey,
  onboardingWelcomeTip,
  shouldShowOnboardingTutorial,
} from './onboardingTutorialContent';

const pathTipMap: Record<string, ContextualOnboardingTipId> = {
  '/': 'home-sounds',
  '/journey': 'journey',
  '/binaural': 'binaural',
  '/favorites': 'favorites',
};

export function FirstRunTutorial() {
  const theme = useSomniTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [activeTip, setActiveTip] = useState<OnboardingTutorialStep | null>(null);
  const visible = activeTip !== null;

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(getOnboardingTipStorageKey('welcome'))
      .then((storedValue) => {
        if (mounted && shouldShowOnboardingTutorial(storedValue)) setActiveTip(onboardingWelcomeTip);
      })
      .catch(() => {
        if (mounted) setActiveTip(null);
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || activeTip?.id === 'welcome') return;
    const tipId = pathTipMap[pathname];
    if (!tipId) return;
    void showContextualTip(tipId);
  }, [activeTip?.id, pathname, ready]);

  const showContextualTip = async (tipId: ContextualOnboardingTipId) => {
    const storedValue = await AsyncStorage.getItem(getOnboardingTipStorageKey(tipId));
    const nextTip = getContextualOnboardingTip(tipId);
    if (nextTip && shouldShowOnboardingTutorial(storedValue)) setActiveTip(nextTip);
  };

  const completeTutorial = () => {
    if (!activeTip) return;
    const completedTip = activeTip;
    setActiveTip(null);
    void AsyncStorage.setItem(getOnboardingTipStorageKey(completedTip.id), ONBOARDING_TUTORIAL_COMPLETE_VALUE).then(() => {
      if (completedTip.id === 'welcome') {
        const tipId = pathTipMap[pathname];
        if (tipId) void showContextualTip(tipId);
      }
    });
  };

  const skipTips = () => {
    setActiveTip(null);
    void Promise.all([
      AsyncStorage.setItem(getOnboardingTipStorageKey('welcome'), ONBOARDING_TUTORIAL_COMPLETE_VALUE),
      ...contextualOnboardingTips.map((tip) => AsyncStorage.setItem(getOnboardingTipStorageKey(tip.id), ONBOARDING_TUTORIAL_COMPLETE_VALUE)),
    ]);
  };

  if (!ready || !activeTip) return null;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={completeTutorial}>
      <View accessibilityViewIsModal pointerEvents="auto" style={styles.overlay}>
        <View style={styles.scrim} />
        <View style={[styles.sheetWrap, { paddingBottom: Math.max(insets.bottom + spacing.lg, spacing.xl) }]}>
          <BlurView intensity={36} tint={theme.isLight ? 'light' : 'dark'} style={styles.sheet}>
            <View style={styles.topRow}>
              <View style={styles.iconShell}>
                <Ionicons name={activeTip.icon} size={24} color={theme.colors.primary} />
              </View>
            </View>

            <Text style={styles.title}>{activeTip.title}</Text>
            <Text style={styles.body}>{activeTip.body}</Text>

            <View style={styles.actions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Skip tutorial tips" onPress={skipTips} style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}>
                <Text style={styles.skipText}>Skip tips</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={activeTip.id === 'welcome' ? 'Continue tutorial' : 'Dismiss tutorial tip'}
                onPress={completeTutorial}
                style={({ pressed }) => [styles.nextButton, pressed && styles.pressed]}
              >
                <Text style={styles.nextText}>{activeTip.id === 'welcome' ? 'Continue' : 'Got it'}</Text>
                <Ionicons name={activeTip.id === 'welcome' ? 'arrow-forward' : 'checkmark'} size={18} color={theme.colors.background} />
              </Pressable>
            </View>
          </BlurView>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (theme: SomniTheme) => StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9000,
    elevation: 9000,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.scrim,
  },
  sheetWrap: {
    width: '100%',
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 430,
    overflow: 'hidden',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: theme.colors.primaryDeep,
    shadowOpacity: 0.28,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 16 },
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  iconShell: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
  },
  body: {
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  skipButton: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    color: theme.colors.muted,
    fontSize: 14,
    fontWeight: '700',
  },
  nextButton: {
    minHeight: 52,
    minWidth: 132,
    borderRadius: radii.pill,
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  nextText: {
    color: theme.colors.background,
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.74,
    transform: [{ scale: 0.99 }],
  },
});
