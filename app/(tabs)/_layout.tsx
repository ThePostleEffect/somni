import { Ionicons } from '@expo/vector-icons';
import { Tabs, useIsFocused } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import {
  getTabNavigatorDetachInactiveScreens,
  getTabSceneAccessibilityProps,
  getTabSceneVisibilityStyle,
} from '../../src/navigation/tabAccessibility';
import { mainTabs } from '../../src/navigation/tabConfig';
import { useSomniTheme } from '../../src/theme/ThemeProvider';

function AccessibleTabScene({ children }: { children: ReactNode }) {
  const focused = useIsFocused();

  return (
    <View
      {...getTabSceneAccessibilityProps({ focused, platform: Platform.OS })}
      style={[
        styles.scene,
        getTabSceneVisibilityStyle({ focused, platform: Platform.OS }),
      ]}
    >
      {children}
    </View>
  );
}

export default function TabLayout() {
  const theme = useSomniTheme();
  return <Tabs detachInactiveScreens={getTabNavigatorDetachInactiveScreens(Platform.OS)} screenLayout={({ children }) => <AccessibleTabScene>{children}</AccessibleTabScene>} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.colors.background }, tabBarStyle: { backgroundColor: theme.colors.nav, borderTopColor: theme.colors.divider, height: 78, paddingTop: 9, paddingBottom: 12 }, tabBarActiveTintColor: theme.colors.primary, tabBarInactiveTintColor: theme.colors.muted, tabBarLabelStyle: { fontSize: 10, fontWeight: '600' } }}>
    {mainTabs.map((tab) => <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title, tabBarIcon: ({ color, focused }) => <Ionicons name={(focused ? tab.filledIcon : tab.outlineIcon) as keyof typeof Ionicons.glyphMap} size={21} color={color} /> }} />)}
    <Tabs.Screen name="settings" options={{ href: null }} />
    <Tabs.Screen name="layers" options={{ href: null }} />
  </Tabs>;
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
  },
});
