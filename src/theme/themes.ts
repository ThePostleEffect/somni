export const themeIds = ['night-observatory', 'ember-dusk', 'misted-dawn'] as const;
export type SomniThemeId = (typeof themeIds)[number];

export interface SomniTheme {
  id: SomniThemeId;
  name: string;
  description: string;
  statusBar: 'light' | 'dark';
  isLight: boolean;
  colors: {
    background: string;
    backgroundRaised: string;
    surface: string;
    surfaceHigh: string;
    surfaceSoft: string;
    text: string;
    muted: string;
    faint: string;
    border: string;
    divider: string;
    primary: string;
    primaryDeep: string;
    secondary: string;
    green: string;
    orange: string;
    danger: string;
    scrim: string;
    nav: string;
  };
  gradients: {
    screen: readonly [string, string, ...string[]];
    hero: readonly [string, string, ...string[]];
    orb: readonly [string, string, ...string[]];
  };
}

export const themes: Record<SomniThemeId, SomniTheme> = {
  'night-observatory': {
    id: 'night-observatory',
    name: 'Night Observatory',
    description: 'Moonlit indigo for winding down',
    statusBar: 'light',
    isLight: false,
    colors: {
      background: '#050817', backgroundRaised: '#090D20', surface: '#0E1429', surfaceHigh: '#151C35', surfaceSoft: '#0A1024',
      text: '#F8F5FF', muted: '#AAA8C5', faint: '#6F7390', border: 'rgba(177,166,255,0.22)', divider: 'rgba(177,166,255,0.13)',
      primary: '#B09CFF', primaryDeep: '#6753CE', secondary: '#79D6FF', green: '#7FE0BA', orange: '#F3A86A', danger: '#F27F95',
      scrim: 'rgba(3,5,18,0.72)', nav: 'rgba(5,8,23,0.97)',
    },
    gradients: { screen: ['#050817', '#080C1E', '#050817'], hero: ['rgba(20,18,64,0.10)', 'rgba(6,8,24,0.45)', '#050817'], orb: ['#E0D9FF', '#9D85F4', '#4A388F'] },
  },
  'ember-dusk': {
    id: 'ember-dusk',
    name: 'Ember Dusk',
    description: 'Warm plum and amber twilight',
    statusBar: 'light',
    isLight: false,
    colors: {
      background: '#151018', backgroundRaised: '#1B141D', surface: '#221824', surfaceHigh: '#2A1D2B', surfaceSoft: '#1B141F',
      text: '#FFF6EF', muted: '#C4AAA4', faint: '#846F72', border: 'rgba(232,174,151,0.22)', divider: 'rgba(232,174,151,0.14)',
      primary: '#F0B58F', primaryDeep: '#A85E58', secondary: '#D98A93', green: '#A9C49B', orange: '#F2B45F', danger: '#F0808B',
      scrim: 'rgba(20,12,19,0.66)', nav: 'rgba(21,16,24,0.97)',
    },
    gradients: { screen: ['#171119', '#1C131E', '#151018'], hero: ['rgba(66,31,47,0.04)', 'rgba(24,14,23,0.42)', '#151018'], orb: ['#FFE0C7', '#E89A82', '#8B4E66'] },
  },
  'misted-dawn': {
    id: 'misted-dawn',
    name: 'Misted Dawn',
    description: 'Quiet sage and moon-gray',
    statusBar: 'dark',
    isLight: true,
    colors: {
      background: '#C7D0CB', backgroundRaised: '#D4DAD5', surface: 'rgba(235,239,234,0.74)', surfaceHigh: '#E0E6E1', surfaceSoft: 'rgba(213,222,216,0.72)',
      text: '#172B2D', muted: '#52696A', faint: '#7C9190', border: 'rgba(35,68,70,0.18)', divider: 'rgba(35,68,70,0.13)',
      primary: '#8670BE', primaryDeep: '#625294', secondary: '#3F7C83', green: '#4C856B', orange: '#A46D42', danger: '#A94F62',
      scrim: 'rgba(199,208,203,0.26)', nav: 'rgba(205,214,208,0.97)',
    },
    gradients: { screen: ['#C7D0CB', '#D6DDD8', '#C7D0CB'], hero: ['rgba(205,215,210,0.02)', 'rgba(159,177,175,0.14)', '#C7D0CB'], orb: ['#F4F0FF', '#CDBDFA', '#8E79C1'] },
  },
};

export function resolveTheme(value: unknown): SomniTheme {
  return typeof value === 'string' && themeIds.includes(value as SomniThemeId)
    ? themes[value as SomniThemeId]
    : themes['night-observatory'];
}
