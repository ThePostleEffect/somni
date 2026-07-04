import {
  ONBOARDING_TUTORIAL_COMPLETE_VALUE,
  contextualOnboardingTips,
  getContextualOnboardingTip,
  getOnboardingTipStorageKey,
  onboardingWelcomeTip,
  shouldShowOnboardingTutorial,
} from '../onboardingTutorialContent';

describe('onboarding tutorial content', () => {
  it('uses stable per-tip storage keys and completion value', () => {
    expect(getOnboardingTipStorageKey('welcome')).toBe('@somni/onboarding-tip/v1/welcome');
    expect(getOnboardingTipStorageKey('home-sounds')).toBe('@somni/onboarding-tip/v1/home-sounds');
    expect(ONBOARDING_TUTORIAL_COMPLETE_VALUE).toBe('complete');
  });

  it('shows only when the tutorial has not been completed', () => {
    expect(shouldShowOnboardingTutorial(null)).toBe(true);
    expect(shouldShowOnboardingTutorial('')).toBe(true);
    expect(shouldShowOnboardingTutorial(ONBOARDING_TUTORIAL_COMPLETE_VALUE)).toBe(false);
  });

  it('keeps the global welcome focused on the first open', () => {
    expect(onboardingWelcomeTip).toEqual(expect.objectContaining({
      id: 'welcome',
      title: 'Welcome to Somni!',
      body: "Let's help you find your sleep.",
    }));
  });

  it('maps contextual tips to the pages they describe', () => {
    expect(contextualOnboardingTips.map((step) => step.id)).toEqual([
      'home-sounds',
      'journey',
      'binaural',
      'favorites',
    ]);
    expect(contextualOnboardingTips.map((step) => step.title)).toEqual([
      'Choose a sound',
      'Start a Journey',
      'Shape your tone',
      'Keep what works',
    ]);
    expect(getContextualOnboardingTip('journey')?.body).toContain('tap Start Journey');
    expect(getContextualOnboardingTip('binaural')?.body).toContain('base tone, beat rate, and wave shape');
    expect(contextualOnboardingTips.some((step) => /import|generate|ASMR/i.test(`${step.title} ${step.body}`))).toBe(false);
  });
});
