import {
  getTabNavigatorDetachInactiveScreens,
  getTabSceneAccessibilityProps,
  getTabSceneVisibilityStyle,
} from '../tabAccessibility';

describe('tab scene accessibility', () => {
  it('exposes the focused tab scene on web', () => {
    expect(getTabSceneAccessibilityProps({ focused: true, platform: 'web' })).toEqual({
      'aria-hidden': false,
      accessibilityElementsHidden: false,
      importantForAccessibility: 'auto',
    });
  });

  it('hides inactive tab scene descendants on web', () => {
    expect(getTabSceneAccessibilityProps({ focused: false, platform: 'web' })).toEqual({
      'aria-hidden': true,
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
  });

  it('does not change native tab scene accessibility', () => {
    expect(getTabSceneAccessibilityProps({ focused: false, platform: 'ios' })).toEqual({});
  });

  it('removes inactive web tab scenes from layout exposure', () => {
    expect(getTabSceneVisibilityStyle({ focused: false, platform: 'web' })).toEqual({
      display: 'none',
    });
  });

  it('keeps focused and native tab scenes visible', () => {
    expect(getTabSceneVisibilityStyle({ focused: true, platform: 'web' })).toBeUndefined();
    expect(getTabSceneVisibilityStyle({ focused: false, platform: 'android' })).toBeUndefined();
  });

  it('explicitly detaches inactive web tabs without changing native behavior', () => {
    expect(getTabNavigatorDetachInactiveScreens('web')).toBe(true);
    expect(getTabNavigatorDetachInactiveScreens('ios')).toBeUndefined();
    expect(getTabNavigatorDetachInactiveScreens('android')).toBeUndefined();
  });
});
