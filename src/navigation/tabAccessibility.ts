type TabSceneAccessibilityProps = {
  'aria-hidden'?: boolean;
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: 'auto' | 'yes' | 'no' | 'no-hide-descendants';
};

type TabSceneVisibilityStyle = {
  display: 'none';
};

export function getTabSceneAccessibilityProps({
  focused,
  platform,
}: {
  focused: boolean;
  platform: string;
}): TabSceneAccessibilityProps {
  if (platform !== 'web') {
    return {};
  }

  return {
    'aria-hidden': !focused,
    accessibilityElementsHidden: !focused,
    importantForAccessibility: focused ? 'auto' : 'no-hide-descendants',
  };
}

export function getTabSceneVisibilityStyle({
  focused,
  platform,
}: {
  focused: boolean;
  platform: string;
}): TabSceneVisibilityStyle | undefined {
  if (platform === 'web' && !focused) {
    return { display: 'none' };
  }

  return undefined;
}

export function getTabNavigatorDetachInactiveScreens(platform: string): true | undefined {
  return platform === 'web' ? true : undefined;
}
