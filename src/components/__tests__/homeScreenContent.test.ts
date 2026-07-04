import { getHomeHeroPrimaryAction, shouldShowHomeHeroPlayButton } from '../homeScreenContent';

describe('home screen content', () => {
  it('does not expose a standalone play button in the hero', () => {
    expect(shouldShowHomeHeroPlayButton()).toBe(false);
    expect(getHomeHeroPrimaryAction()).toBeNull();
  });
});
