import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSomniStore } from '../store/useSomniStore';
import { useSomniTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';

export function MiniPlayer({ floating = false }: { floating?: boolean }) {
  const router = useRouter();
  const theme = useSomniTheme();
  const activeSessionId = useSomniStore((state) => state.activeSessionId);
  const sessions = useSomniStore((state) => state.sessions);
  const isPlaying = useSomniStore((state) => state.isPlaying);
  const togglePlayback = useSomniStore((state) => state.togglePlayback);
  const stop = useSomniStore((state) => state.stop);
  const fadeOut = useSomniStore((state) => state.fadeOut);
  const prepareLayerStudioForActiveSession = useSomniStore((state) => state.prepareLayerStudioForActiveSession);
  if (!activeSessionId) return null;
  const session = sessions.find((item) => item.id === activeSessionId);
  if (!session) return null;
  return <View style={[styles.container, floating && styles.floating, { backgroundColor: theme.colors.surfaceHigh, borderColor: theme.colors.border }]}>
    <View style={styles.topRow}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Open ${session.title} player`} onPress={() => router.push('/player')} style={styles.sessionLink}><View style={[styles.orb, { backgroundColor: theme.colors.primaryDeep }]}><Ionicons name={session.icon as keyof typeof Ionicons.glyphMap} size={17} color={theme.colors.text} /></View>
      <View style={styles.copy}><Text style={[styles.title, { color: theme.colors.text }]}>{session.title}</Text><Text style={[styles.detail, { color: theme.colors.muted }]}>{session.stages[0]?.name}  ·  {session.durationMinutes} min</Text></View></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause session' : 'Resume session'} onPress={(event) => { event.stopPropagation(); void togglePlayback(); }} hitSlop={10} style={[styles.control, { backgroundColor: theme.colors.primary }]}><Ionicons name={isPlaying ? 'pause' : 'play'} size={21} color={theme.colors.background} /></Pressable>
    </View>
    <View style={styles.actions}>
      <ActionButton label="Stop" icon="stop" accessibilityLabel="Stop session" onPress={() => stop()} />
      <ActionButton label="Fade out" icon="volume-low" accessibilityLabel="Fade out session" onPress={() => void fadeOut()} />
      <ActionButton label="Add sounds" icon="options" accessibilityLabel="Add sounds to session" onPress={() => { prepareLayerStudioForActiveSession(); router.push('/layers'); }} />
    </View>
  </View>;
}

function ActionButton({ label, icon, accessibilityLabel, onPress }: { label: string; icon: keyof typeof Ionicons.glyphMap; accessibilityLabel: string; onPress: () => void }) {
  const theme = useSomniTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={[styles.action, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft }]}><Ionicons name={icon} size={15} color={theme.colors.primary} /><Text style={[styles.actionText, { color: theme.colors.text }]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, borderWidth: 1, borderRadius: radii.md, padding: spacing.sm },
  floating: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: 88, zIndex: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 52 },
  sessionLink: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  orb: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1 },
  title: { fontWeight: '700', fontSize: 14 },
  detail: { fontSize: 11, marginTop: 4 },
  control: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: spacing.xs },
  action: { flex: 1, minHeight: 36, borderRadius: radii.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  actionText: { fontSize: 11, fontWeight: '700' },
});
