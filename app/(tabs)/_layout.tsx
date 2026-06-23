import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { MiniPlayer } from '../../src/components/MiniPlayer';
import { useSomniTheme } from '../../src/theme/ThemeProvider';

const tabs = [
  ['index', 'Somni', 'home-outline', 'home'], ['journey', 'Journey', 'git-branch-outline', 'git-branch'],
  ['layers', 'Layers', 'options-outline', 'options'], ['asmr', 'ASMR', 'mic-outline', 'mic'],
  ['favorites', 'Favorites', 'heart-outline', 'heart'],
] as const;

export default function TabLayout() {
  const theme = useSomniTheme();
  return <View style={{ flex: 1 }}><Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.colors.background }, tabBarStyle: { backgroundColor: theme.colors.nav, borderTopColor: theme.colors.divider, height: 78, paddingTop: 9, paddingBottom: 12 }, tabBarActiveTintColor: theme.colors.primary, tabBarInactiveTintColor: theme.colors.muted, tabBarLabelStyle: { fontSize: 10, fontWeight: '600' } }}>
    {tabs.map(([name, title, outline, filled]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, focused }) => <Ionicons name={(focused ? filled : outline) as keyof typeof Ionicons.glyphMap} size={21} color={color} /> }} />)}
    <Tabs.Screen name="binaural" options={{ href: null }} />
    <Tabs.Screen name="settings" options={{ href: null }} />
  </Tabs><MiniPlayer floating /></View>;
}
