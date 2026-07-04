import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSomniTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';

export function Screen({ children, scroll = true, scrollEnabled = true, style }: { children: ReactNode; scroll?: boolean; scrollEnabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const theme = useSomniTheme();
  const content = <View style={[styles.content, style]}>{children}</View>;
  return <LinearGradient colors={theme.gradients.screen} style={styles.safe}><SafeAreaView style={styles.safe} edges={['top']}>{scroll ? <ScrollView scrollEnabled={scrollEnabled} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>{content}</ScrollView> : content}</SafeAreaView></LinearGradient>;
}
export function H1({ children }: { children: ReactNode }) { const { colors } = useSomniTheme(); return <Text style={[styles.h1, { color: colors.text }]}>{children}</Text>; }
export function H2({ children }: { children: ReactNode }) { const { colors } = useSomniTheme(); return <Text style={[styles.h2, { color: colors.text }]}>{children}</Text>; }
export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) { const { colors } = useSomniTheme(); return <Text style={[styles.body, { color: muted ? colors.muted : colors.text }]}>{children}</Text>; }
export function Label({ children }: { children: ReactNode }) { const { colors } = useSomniTheme(); return <Text style={[styles.label, { color: colors.muted }]}>{children}</Text>; }
export function Surface({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) { const { colors } = useSomniTheme(); return <View style={[styles.surface, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>{children}</View>; }
export function Divider() { const { colors } = useSomniTheme(); return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.divider }} />; }
export function IconButton({ name, onPress, active = false, accessibilityLabel }: { name: keyof typeof Ionicons.glyphMap; onPress?: () => void; active?: boolean; accessibilityLabel?: string }) { const { colors } = useSomniTheme(); return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={[styles.iconButton, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : colors.surfaceSoft }]}><Ionicons name={name} size={21} color={active ? colors.background : colors.text} /></Pressable>; }
export function PrimaryButton({ children, icon, style, ...props }: PressableProps & { children: ReactNode; icon?: keyof typeof Ionicons.glyphMap; style?: ViewStyle }) { const { colors } = useSomniTheme(); return <Pressable {...props} accessibilityRole={props.accessibilityRole ?? 'button'} style={({ pressed }) => [styles.primary, { backgroundColor: colors.primary }, style, pressed && styles.pressed]}>{icon ? <Ionicons name={icon} size={19} color={colors.background} /> : null}<Text style={[styles.primaryText, { color: colors.background }]}>{children}</Text></Pressable>; }
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) { const { colors } = useSomniTheme(); return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.chip, { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? `${colors.primary}24` : 'transparent' }]}><Text style={[styles.chipText, { color: selected ? colors.text : colors.muted }]}>{label}</Text></Pressable>; }
export function SettingRow({ icon, title, detail, value, onValueChange }: { icon: keyof typeof Ionicons.glyphMap; title: string; detail?: string; value: boolean; onValueChange: (value: boolean) => void }) { const { colors } = useSomniTheme(); return <View style={styles.settingRow}><View style={styles.row}><Ionicons name={icon} size={20} color={colors.primary} /><View style={styles.flex}><Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>{detail ? <Text style={[styles.rowDetail, { color: colors.muted }]}>{detail}</Text> : null}</View><Switch value={value} onValueChange={onValueChange} trackColor={{ false: colors.faint, true: colors.primaryDeep }} thumbColor={value ? colors.primary : colors.surfaceHigh} /></View></View>; }

const styles = StyleSheet.create({
  safe: { flex: 1 }, scroll: { paddingBottom: 126 }, content: { width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md },
  h1: { fontSize: 34, lineHeight: 40, fontWeight: '600', letterSpacing: -0.9 }, h2: { fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.3 },
  body: { fontSize: 15, lineHeight: 22 }, label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.15, textTransform: 'uppercase' },
  surface: { borderRadius: radii.lg, borderWidth: 1, padding: spacing.md }, iconButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primary: { minHeight: 56, borderRadius: radii.pill, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm }, primaryText: { fontSize: 15, fontWeight: '800' }, pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  chip: { minHeight: 38, borderRadius: radii.pill, borderWidth: 1, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center' }, chipText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  settingRow: { paddingVertical: 5 }, row: { flexDirection: 'row', alignItems: 'center', gap: 13 }, flex: { flex: 1 }, rowTitle: { fontSize: 15, fontWeight: '600' }, rowDetail: { fontSize: 12, lineHeight: 17, marginTop: 3 },
});
