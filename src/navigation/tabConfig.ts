export interface MainTabConfig {
  name: string;
  title: string;
  outlineIcon: string;
  filledIcon: string;
}

export const mainTabs: MainTabConfig[] = [
  { name: 'index', title: 'Somni', outlineIcon: 'home-outline', filledIcon: 'home' },
  { name: 'binaural', title: 'Binaural', outlineIcon: 'pulse-outline', filledIcon: 'pulse' },
  { name: 'journey', title: 'Journey', outlineIcon: 'git-branch-outline', filledIcon: 'git-branch' },
  { name: 'asmr', title: 'ASMR', outlineIcon: 'mic-outline', filledIcon: 'mic' },
  { name: 'favorites', title: 'Favorites', outlineIcon: 'heart-outline', filledIcon: 'heart' },
];
