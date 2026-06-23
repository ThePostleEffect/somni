import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MiniPlayer } from '../../src/components/MiniPlayer';
import { ThemeArtwork } from '../../src/components/ThemeArtwork';
import { Label, Screen } from '../../src/components/ui';
import { simplePresets } from '../../src/data/presets';
import { startHomePreset } from '../../src/navigation/playbackNavigation';
import { useSomniStore } from '../../src/store/useSomniStore';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import { radii, spacing } from '../../src/theme/tokens';

const feelingIds = ['deep-sleep', 'relaxation', 'meditation', 'focus'];

export default function HomeScreen() {
  const router = useRouter();
  const theme = useSomniTheme();
  const startSession = useSomniStore((state) => state.startSession);
  const sleep = simplePresets[0];
  const feelings = simplePresets.filter((preset) => feelingIds.includes(preset.id));
  const more = simplePresets.filter((preset) => !['sleep', ...feelingIds].includes(preset.id));
  const start = (id: string) => startHomePreset(id, { startSession });
  return <Screen>
    <View style={styles.brandRow}>
      <Text style={[styles.brand, { color: theme.colors.text }]}>Somni</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={() => router.push('/settings')} style={[styles.profile, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }]}><Ionicons name="person-outline" size={20} color={theme.colors.text} /></Pressable>
    </View>
    <View style={styles.greeting}><Ionicons name="moon" size={16} color={theme.colors.primary} /><Text style={[styles.greetingText, { color: theme.colors.muted }]}>Good evening</Text></View>

    <ThemeArtwork style={styles.hero} imageStyle={styles.heroImage}>
      <View style={styles.heroContent}>
        <View><Text style={[styles.tonight, { color: theme.colors.primary }]}>Tonight</Text><Text style={[styles.sleepTitle, { color: theme.colors.text }]}>Sleep</Text><Text style={[styles.sleepMeta, { color: theme.colors.muted }]}>30 min  ·  Fast Sleeper</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Start Sleep" onPress={() => start(sleep.id)} style={[styles.heroPlay, { backgroundColor: theme.colors.primary }]}><Ionicons name="play" size={31} color={theme.colors.background} /></Pressable>
      </View>
    </ThemeArtwork>

    <Label>Explore a feeling</Label>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.feelings}>
      {feelings.map((preset) => <Pressable key={preset.id} onPress={() => start(preset.id)} style={styles.feeling}>
        <View style={[styles.feelingIcon, { backgroundColor: theme.colors.surfaceHigh }]}><Ionicons name={preset.icon as keyof typeof Ionicons.glyphMap} size={25} color={preset.id === 'relaxation' ? theme.colors.secondary : theme.colors.primary} /></View>
        <Text style={[styles.feelingTitle, { color: theme.colors.text }]}>{preset.title}</Text>
        <Text style={[styles.feelingTime, { color: theme.colors.muted }]}>{preset.durationMinutes} min</Text>
      </Pressable>)}
    </ScrollView>

    <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />
    <Pressable onPress={() => router.push('/binaural')} style={styles.studioLead}>
      <View style={{ flex: 1 }}><Text style={[styles.kicker, { color: theme.colors.primary }]}>The Studio</Text><Text style={[styles.studioTitle, { color: theme.colors.text }]}>Shape your soundscape</Text><Text style={[styles.studioCopy, { color: theme.colors.muted }]}>Binaural audio, ambient layers, breathing and ASMR.</Text></View>
      <View style={[styles.arrow, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }]}><Ionicons name="arrow-forward" size={23} color={theme.colors.primary} /></View>
    </Pressable>
    <View style={styles.studioLinks}>
      <StudioLink label="Binaural" icon="pulse" onPress={() => router.push('/binaural')} />
      <StudioLink label="Journey" icon="git-branch" onPress={() => router.push('/journey')} />
      <StudioLink label="Layers" icon="options" onPress={() => router.push('/layers')} />
      <StudioLink label="ASMR" icon="mic" onPress={() => router.push('/asmr')} />
    </View>

    <Pressable onPress={() => router.push('/breathing')} style={[styles.breathe, { borderColor: theme.colors.divider }]}><Ionicons name="ellipse-outline" size={28} color={theme.colors.secondary} /><View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: theme.colors.text }]}>Breathe with Somni</Text><Text style={[styles.rowDetail, { color: theme.colors.muted }]}>A guided two-minute reset</Text></View><Ionicons name="chevron-forward" size={19} color={theme.colors.muted} /></Pressable>

    {more.length ? <View><Label>More for you</Label><View style={[styles.moreList, { borderColor: theme.colors.divider }]}>{more.map((preset, index) => <Pressable key={preset.id} onPress={() => start(preset.id)} style={[styles.moreRow, index > 0 && { borderTopColor: theme.colors.divider, borderTopWidth: StyleSheet.hairlineWidth }]}><Ionicons name={preset.icon as keyof typeof Ionicons.glyphMap} size={20} color={theme.colors.primary} /><Text style={[styles.rowTitle, { color: theme.colors.text, flex: 1 }]}>{preset.title}</Text><Text style={[styles.rowDetail, { color: theme.colors.muted }]}>{preset.durationMinutes} min</Text><Ionicons name="chevron-forward" size={17} color={theme.colors.faint} /></Pressable>)}</View></View> : null}
    <MiniPlayer />
  </Screen>;
}

function StudioLink({ label, icon, onPress }: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  const theme = useSomniTheme();
  return <Pressable onPress={onPress} style={styles.studioLink}><Ionicons name={icon} size={23} color={theme.colors.primary} /><Text style={[styles.studioLinkText, { color: theme.colors.text }]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, brand: { fontFamily: 'serif', fontSize: 48, lineHeight: 55, letterSpacing: -1.4 }, profile: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  greeting: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: -4 }, greetingText: { fontSize: 16 },
  hero: { height: 405, borderRadius: 30, overflow: 'hidden' }, heroImage: { borderRadius: 30 }, heroContent: { flex: 1, padding: spacing.lg, justifyContent: 'flex-end', alignItems: 'flex-start', gap: 20 }, tonight: { fontSize: 16, fontWeight: '700' }, sleepTitle: { fontFamily: 'serif', fontSize: 58, lineHeight: 64, marginTop: 3 }, sleepMeta: { fontSize: 15, marginTop: 5 }, heroPlay: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  feelings: { gap: 18, paddingRight: spacing.lg }, feeling: { width: 78, alignItems: 'center' }, feelingIcon: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center' }, feelingTitle: { fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 9 }, feelingTime: { fontSize: 10, marginTop: 3 }, divider: { height: StyleSheet.hairlineWidth, marginVertical: 5 },
  studioLead: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 }, kicker: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: '800' }, studioTitle: { fontFamily: 'serif', fontSize: 25, marginTop: 5 }, studioCopy: { fontSize: 13, lineHeight: 19, marginTop: 4, maxWidth: 270 }, arrow: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, studioLinks: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }, studioLink: { width: '24%', alignItems: 'center', gap: 7 }, studioLinkText: { fontSize: 11, fontWeight: '600' },
  breathe: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth }, rowTitle: { fontSize: 14, fontWeight: '700' }, rowDetail: { fontSize: 11, marginTop: 3 }, moreList: { marginTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth }, moreRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
