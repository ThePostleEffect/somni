import { resolveTheme, themeIds, themes } from '../themes';

describe('Somni themes', () => {
  it('exposes all approved themes in display order', () => {
    expect(themeIds).toEqual(['night-observatory', 'ember-dusk', 'misted-dawn']);
  });

  it('falls back to Night Observatory for unknown persisted values', () => {
    expect(resolveTheme('unknown').id).toBe('night-observatory');
    expect(resolveTheme(undefined).id).toBe('night-observatory');
  });

  it('uses dark status content on the light Misted Dawn surface', () => {
    expect(themes['misted-dawn'].statusBar).toBe('dark');
  });
});
