import { Ionicons } from '@expo/vector-icons';

export const ONBOARDING_TUTORIAL_COMPLETE_VALUE = 'complete';

export type OnboardingTutorialTipId = 'welcome' | 'home-sounds' | 'journey' | 'binaural' | 'favorites';
export type ContextualOnboardingTipId = Exclude<OnboardingTutorialTipId, 'welcome'>;

export type OnboardingTutorialStep = {
  id: OnboardingTutorialTipId;
  title: string;
  body: string;
  icon: keyof typeof Ionicons.glyphMap;
};

export const onboardingWelcomeTip: OnboardingTutorialStep = {
  id: 'welcome',
  title: 'Welcome to Somni!',
  body: "Let's help you find your sleep.",
  icon: 'moon',
};

export const contextualOnboardingTips: OnboardingTutorialStep[] = [
  {
    id: 'home-sounds',
    title: 'Choose a sound',
    body: 'Start with a preset from Home, or tap Sounds to preview the built-in ambience before you begin.',
    icon: 'moon',
  },
  {
    id: 'journey',
    title: 'Start a Journey',
    body: 'Journeys move through sleep stages gently. Choose a preset and tap Start Journey, or adjust the stages first.',
    icon: 'trail-sign',
  },
  {
    id: 'binaural',
    title: 'Shape your tone',
    body: 'Use headphones for binaural sessions. Adjust the base tone, beat rate, and wave shape until it feels comfortable.',
    icon: 'pulse',
  },
  {
    id: 'favorites',
    title: 'Keep what works',
    body: 'Use the floating player to pause, resume, or stop anytime. Save your favorite sessions so they are ready when you need them.',
    icon: 'bookmark',
  },
];

export const onboardingTutorialSteps = [onboardingWelcomeTip, ...contextualOnboardingTips];

export function shouldShowOnboardingTutorial(storedValue: string | null) {
  return storedValue !== ONBOARDING_TUTORIAL_COMPLETE_VALUE;
}

export function getOnboardingTipStorageKey(id: OnboardingTutorialTipId) {
  return `@somni/onboarding-tip/v1/${id}`;
}

export function getContextualOnboardingTip(id: ContextualOnboardingTipId) {
  return contextualOnboardingTips.find((tip) => tip.id === id);
}
