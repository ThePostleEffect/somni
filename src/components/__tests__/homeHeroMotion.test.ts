import {
  HOME_HERO_DRIFT_DURATION_MS,
  HOME_HERO_LIGHT_DURATION_MS,
  getHomeHeroMotionConfig,
} from '../homeHeroMotion';

describe('home hero motion', () => {
  it('uses slow living-photo timing instead of a busy animation loop', () => {
    expect(HOME_HERO_DRIFT_DURATION_MS).toBeGreaterThanOrEqual(18000);
    expect(HOME_HERO_LIGHT_DURATION_MS).toBeGreaterThanOrEqual(12000);
  });

  it('keeps the animated image subtly larger than the frame so drift cannot expose edges', () => {
    const config = getHomeHeroMotionConfig(false);

    expect(config.enabled).toBe(true);
    if (!config.enabled) throw new Error('Expected home hero motion to be enabled');
    expect(config.imageScaleRange).toEqual([1.04, 1.1, 1.04]);
    expect(config.driftXRange[0]).toBeLessThan(0);
    expect(config.driftXRange[1]).toBeGreaterThan(0);
  });

  it('can be disabled for reduced motion users', () => {
    expect(getHomeHeroMotionConfig(true)).toEqual({ enabled: false });
  });
});
