import { Ionicons } from '@expo/vector-icons';
import { ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, H1, Label, Screen } from '../../src/components/ui';
import { useSomniStore } from '../../src/store/useSomniStore';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import { themeHeroAssets } from '../../src/theme/themeAssets';
import { themeIds, themes, type SomniThemeId } from '../../src/theme/themes';
import { radii, spacing } from '../../src/theme/tokens';

export default function SettingsScreen() {
  const theme = useSomniTheme();
  const settings = useSomniStore((state) => state.settings);
  const setTheme = useSomniStore((state) => state.setTheme);
  return <Screen>
    <H1>Settings</H1><Body muted>Choose the atmosphere Somni carries through every part of your evening.</Body>
    <Label>Appearance</Label>
    <View style={styles.themeList}>{themeIds.map((id) => <ThemeChoice key={id} id={id} selected={settings.themeId === id} onPress={() => setTheme(id)} />)}</View>

    <Text style={[styles.footer, { color: theme.colors.faint }]}>Somni stores your sessions and preferences on this device.</Text>
  </Screen>;
}

function ThemeChoice({ id, selected, onPress }: { id: SomniThemeId; selected: boolean; onPress: () => void }) {
  const active = useSomniTheme();
  const option = themes[id];
  return <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress} style={[styles.themeChoice, { borderColor: selected ? active.colors.primary : active.colors.border, backgroundColor: active.colors.surface }]}>
    <ImageBackground source={themeHeroAssets[id]} style={styles.preview} imageStyle={styles.previewImage}><View style={[styles.previewScrim, { backgroundColor: option.colors.scrim }]}><Text style={[styles.previewWordmark, { color: option.colors.text }]}>Somni</Text></View></ImageBackground>
    <View style={styles.themeCopy}><Text style={[styles.themeName, { color: active.colors.text }]}>{option.name}</Text><Text style={[styles.themeDetail, { color: active.colors.muted }]}>{option.description}</Text></View>
    <View style={[styles.radio, { borderColor: selected ? active.colors.primary : active.colors.faint, backgroundColor: selected ? active.colors.primary : 'transparent' }]}>{selected ? <Ionicons name="checkmark" size={16} color={active.colors.background} /> : null}</View>
  </Pressable>;
}

const styles = StyleSheet.create({
  themeList: { gap: 10 }, themeChoice: { minHeight: 92, borderRadius: radii.md, borderWidth: 1, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }, preview: { width: 94, height: 74, overflow: 'hidden', borderRadius: 13 }, previewImage: { borderRadius: 13 }, previewScrim: { flex: 1, justifyContent: 'flex-end', padding: 8 }, previewWordmark: { fontFamily: 'serif', fontSize: 17 }, themeCopy: { flex: 1 }, themeName: { fontSize: 15, fontWeight: '700' }, themeDetail: { fontSize: 11, lineHeight: 16, marginTop: 4 }, radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { textAlign: 'center', fontSize: 11, lineHeight: 17, paddingHorizontal: spacing.lg, marginTop: spacing.md },
});
