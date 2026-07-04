import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getHomeHeroPrimaryAction } from '../../src/components/homeScreenContent';
import { LivingThemeArtwork } from '../../src/components/LivingThemeArtwork';
import { Label, Screen } from '../../src/components/ui';
import { layerCatalog, simplePresets } from '../../src/data/presets';
import { buildSoundPreviewSession } from '../../src/domain/soundBrowser';
import { startHomePreset } from '../../src/navigation/playbackNavigation';
import { useSomniStore } from '../../src/store/useSomniStore';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import { radii, spacing } from '../../src/theme/tokens';

const feelingIds = ['deep-sleep', 'relaxation', 'meditation', 'focus'];

export default function HomeScreen() {
  const router = useRouter();
  const theme = useSomniTheme();
  const [soundsOpen, setSoundsOpen] = useState(false);
  const startSession = useSomniStore((state) => state.startSession);
  const startTemporarySession = useSomniStore((state) => state.startTemporarySession);
  const activeSessionId = useSomniStore((state) => state.activeSessionId);
  const heroAction = getHomeHeroPrimaryAction();
  const feelings = simplePresets.filter((preset) => feelingIds.includes(preset.id));
  const more = simplePresets.filter((preset) => !['sleep', ...feelingIds].includes(preset.id));
  const start = (id: string) => startHomePreset(id, { startSession });
  const previewSound = (sound: (typeof layerCatalog)[number]) => {
    void startTemporarySession(buildSoundPreviewSession(sound));
  };
  return <>
    <Screen>
      <View style={styles.brandRow}>
        <Text style={[styles.brand, { color: theme.colors.text }]}>Somni</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={() => router.push('/settings')} style={[styles.profile, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }]}><Ionicons name="person-outline" size={20} color={theme.colors.text} /></Pressable>
      </View>
      <View style={styles.greeting}><Ionicons name="moon" size={16} color={theme.colors.primary} /><Text style={[styles.greetingText, { color: theme.colors.muted }]}>Good evening</Text></View>

      <LivingThemeArtwork style={styles.hero} imageStyle={styles.heroImage}>
        <View style={styles.heroContent}>
          <View><Text style={[styles.tonight, { color: theme.colors.primary }]}>Tonight</Text><Text style={[styles.sleepTitle, { color: theme.colors.text }]}>Sleep</Text><Text style={[styles.sleepMeta, { color: theme.colors.muted }]}>30 min  ·  Binaural tone</Text></View>
          {heroAction ? <Pressable accessibilityRole="button" accessibilityLabel={heroAction.accessibilityLabel} onPress={() => start(heroAction.presetId)} style={[styles.heroAction, { backgroundColor: theme.colors.primary }]}><Ionicons name={heroAction.icon as keyof typeof Ionicons.glyphMap} size={31} color={theme.colors.background} /></Pressable> : null}
        </View>
      </LivingThemeArtwork>

      <Pressable accessibilityRole="button" accessibilityLabel="Open sounds" onPress={() => setSoundsOpen(true)} style={[styles.soundsButton, { borderColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
        <View style={[styles.soundsIcon, { backgroundColor: theme.colors.surfaceHigh }]}><Ionicons name="musical-notes" size={22} color={theme.colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.soundsTitle, { color: theme.colors.text }]}>Sounds</Text>
          <Text style={[styles.soundsDetail, { color: theme.colors.muted }]}>Preview the built-in sleep sounds</Text>
        </View>
        <Ionicons name="chevron-forward" size={19} color={theme.colors.faint} />
      </Pressable>

      <Label>Explore a feeling</Label>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.feelings}>
        {feelings.map((preset) => <Pressable key={preset.id} onPress={() => start(preset.id)} style={styles.feeling}>
          <View style={[styles.feelingIcon, { backgroundColor: theme.colors.surfaceHigh }]}><Ionicons name={preset.icon as keyof typeof Ionicons.glyphMap} size={25} color={preset.id === 'relaxation' ? theme.colors.secondary : theme.colors.primary} /></View>
          <Text style={[styles.feelingTitle, { color: theme.colors.text }]}>{preset.title}</Text>
          <Text style={[styles.feelingTime, { color: theme.colors.muted }]}>{preset.durationMinutes} min</Text>
        </Pressable>)}
      </ScrollView>

      <Pressable onPress={() => router.push('/breathing')} style={[styles.breathe, { borderColor: theme.colors.divider }]}><Ionicons name="ellipse-outline" size={28} color={theme.colors.secondary} /><View style={{ flex: 1 }}><Text style={[styles.rowTitle, { color: theme.colors.text }]}>Breathe with Somni</Text><Text style={[styles.rowDetail, { color: theme.colors.muted }]}>A guided two-minute reset</Text></View><Ionicons name="chevron-forward" size={19} color={theme.colors.muted} /></Pressable>

      {more.length ? <View><Label>More for you</Label><View style={[styles.moreList, { borderColor: theme.colors.divider }]}>{more.map((preset, index) => <Pressable key={preset.id} onPress={() => start(preset.id)} style={[styles.moreRow, index > 0 && { borderTopColor: theme.colors.divider, borderTopWidth: StyleSheet.hairlineWidth }]}><Ionicons name={preset.icon as keyof typeof Ionicons.glyphMap} size={20} color={theme.colors.primary} /><Text style={[styles.rowTitle, { color: theme.colors.text, flex: 1 }]}>{preset.title}</Text><Text style={[styles.rowDetail, { color: theme.colors.muted }]}>{preset.durationMinutes} min</Text><Ionicons name="chevron-forward" size={17} color={theme.colors.faint} /></Pressable>)}</View></View> : null}
    </Screen>

    {soundsOpen ? (
      <View pointerEvents="box-none" style={styles.soundOverlay}>
        <View pointerEvents="none" style={styles.soundBackdrop} />
        <View style={[styles.soundCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <View style={styles.soundHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.soundHeading, { color: theme.colors.text }]}>Sounds</Text>
              <Text style={[styles.soundSubheading, { color: theme.colors.muted }]}>Listen to a single built-in sound without building a journey.</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close sounds" onPress={() => setSoundsOpen(false)} style={[styles.soundClose, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }]}>
              <Ionicons name="close" size={20} color={theme.colors.text} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.soundList}>
            {layerCatalog.map((sound) => {
              const previewId = `sound-preview-${sound.id}`;
              const playing = activeSessionId === previewId;
              return (
                <View key={sound.id} style={[styles.soundRow, { borderColor: theme.colors.divider, backgroundColor: theme.colors.surfaceSoft }]}>
                  <View style={[styles.soundRowIcon, { backgroundColor: theme.colors.surfaceHigh }]}><Ionicons name={sound.icon as keyof typeof Ionicons.glyphMap} size={19} color={theme.colors.primary} /></View>
                  <Text style={[styles.soundName, { color: theme.colors.text }]}>{sound.name}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Listen to ${sound.name}`} onPress={() => previewSound(sound)} style={[styles.listenButton, { backgroundColor: playing ? theme.colors.secondary : theme.colors.primary }]}>
                    <Ionicons name={playing ? 'volume-high' : 'play'} size={15} color={theme.colors.background} />
                    <Text style={[styles.listenText, { color: theme.colors.background }]}>{playing ? 'Playing' : 'Listen'}</Text>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    ) : null}
  </>;
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, brand: { fontFamily: 'serif', fontSize: 48, lineHeight: 55, letterSpacing: -1.4 }, profile: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  greeting: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: -4 }, greetingText: { fontSize: 16 },
  hero: { height: 405, borderRadius: 30, overflow: 'hidden' }, heroImage: { borderRadius: 30 }, heroContent: { flex: 1, padding: spacing.lg, justifyContent: 'flex-end', alignItems: 'flex-start', gap: 20 }, tonight: { fontSize: 16, fontWeight: '700' }, sleepTitle: { fontFamily: 'serif', fontSize: 58, lineHeight: 64, marginTop: 3 }, sleepMeta: { fontSize: 15, marginTop: 5 }, heroAction: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  soundsButton: { minHeight: 70, borderRadius: radii.lg, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: spacing.md },
  soundsIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }, soundsTitle: { fontSize: 16, fontWeight: '900' }, soundsDetail: { fontSize: 12, marginTop: 3 },
  feelings: { gap: 18, paddingRight: spacing.lg }, feeling: { width: 78, alignItems: 'center' }, feelingIcon: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center' }, feelingTitle: { fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 9 }, feelingTime: { fontSize: 10, marginTop: 3 }, divider: { height: StyleSheet.hairlineWidth, marginVertical: 5 },
  breathe: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth }, rowTitle: { fontSize: 14, fontWeight: '700' }, rowDetail: { fontSize: 11, marginTop: 3 }, moreList: { marginTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth }, moreRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12 },
  soundOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, padding: spacing.md, paddingBottom: 176, justifyContent: 'center', zIndex: 200, elevation: 200 },
  soundBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0, 0, 0, 0.66)' },
  soundCard: { width: '100%', maxWidth: 400, maxHeight: '64%', alignSelf: 'center', borderRadius: radii.lg, borderWidth: 1, padding: spacing.md, gap: spacing.md, zIndex: 1, elevation: 1 },
  soundHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }, soundHeading: { fontSize: 26, lineHeight: 31, fontWeight: '900' }, soundSubheading: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  soundClose: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  soundList: { gap: 9, paddingBottom: 4 }, soundRow: { minHeight: 58, borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 10 },
  soundRowIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }, soundName: { flex: 1, fontSize: 14, fontWeight: '800' },
  listenButton: { minHeight: 36, borderRadius: 18, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }, listenText: { fontSize: 11, fontWeight: '900' },
});
