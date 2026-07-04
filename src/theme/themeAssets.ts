import type { ImageSourcePropType } from 'react-native';
import type { SomniThemeId } from './themes';

export const themeHeroAssets: Record<SomniThemeId, ImageSourcePropType> = {
  'night-observatory': require('../../assets/themes/night-observatory-hero.png'),
  'ember-dusk': require('../../assets/themes/ember-dusk-hero.png'),
  'misted-dawn': require('../../assets/themes/misted-dawn-hero.png'),
};
