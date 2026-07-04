export type HomeHeroPrimaryAction = {
  accessibilityLabel: string;
  icon: string;
  presetId: string;
};

export function shouldShowHomeHeroPlayButton() {
  return false;
}

export function getHomeHeroPrimaryAction(): HomeHeroPrimaryAction | null {
  return null;
}
