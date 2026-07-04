import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSomniTheme } from '../theme/ThemeProvider';
import type { SomniTheme } from '../theme/themes';
import { radii, spacing } from '../theme/tokens';
import type { NowPlayingDetails } from './nowPlayingDetails';

export function NowPlayingSheet({
  visible,
  details,
  isPlaying,
  onClose,
  onTogglePlayback,
  onStop,
}: {
  visible: boolean;
  details: NowPlayingDetails;
  isPlaying: boolean;
  onClose: () => void;
  onTogglePlayback: () => void;
  onStop: () => void;
}) {
  const theme = useSomniTheme();
  const styles = makeStyles(theme);
  const open = visible && details.visible;
  if (!details.visible) return null;

  return (
    <Modal transparent visible={open} animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>Now Playing</Text>
              <Text style={styles.type}>{details.playbackTypeLabel}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close Now Playing" onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={20} color={theme.colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <View style={styles.hero}>
              <View style={styles.orb}>
                <Ionicons name={details.playbackTypeLabel === 'Journey' ? 'git-branch' : details.playbackTypeLabel === 'Layer Preview' ? 'options' : 'moon'} size={25} color={theme.colors.text} />
              </View>
              <View style={styles.heroCopy}>
                <Text style={styles.title}>{details.title}</Text>
                <Text style={styles.subtitle}>{details.subtitle}</Text>
              </View>
            </View>

            <View style={styles.summaryPanel}>
              <Text style={styles.sectionLabel}>Soundscape</Text>
              <Text style={styles.summary}>{details.soundSummary}</Text>
            </View>

            {details.stages.length > 0 ? (
              <View style={styles.journeyPanel}>
                <Text style={styles.sectionLabel}>Journey stages</Text>
                {details.progressNote ? <Text style={styles.note}>{details.progressNote}</Text> : null}
                <View style={styles.stageList}>
                  {details.stages.map((stage, index) => (
                    <View key={stage.id} style={styles.stageRow}>
                      <View style={styles.stageIndex}><Text style={styles.stageIndexText}>{index + 1}</Text></View>
                      <View style={styles.stageCopy}>
                        <Text style={styles.stageName}>{stage.name}</Text>
                        <Text style={styles.stageDetail}>{stage.durationMinutes} min{stage.description ? ` · ${stage.description}` : ''}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.actions}>
            <Pressable accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause playback' : 'Resume playback'} onPress={onTogglePlayback} style={styles.primaryAction}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={21} color={theme.colors.background} />
              <Text style={styles.primaryText}>{isPlaying ? 'Pause' : 'Resume'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Stop playback" onPress={onStop} style={styles.secondaryAction}>
              <Ionicons name="stop" size={18} color={theme.colors.text} />
              <Text style={styles.secondaryText}>Stop</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (theme: SomniTheme) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.62)', justifyContent: 'flex-end', padding: spacing.md },
  sheet: { maxHeight: '86%', borderRadius: radii.lg, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface, padding: spacing.lg, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { color: theme.colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase' },
  type: { color: theme.colors.primary, fontSize: 13, fontWeight: '800', marginTop: 4 },
  closeButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  content: { gap: spacing.md, paddingBottom: spacing.xs },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  orb: { width: 58, height: 58, borderRadius: 29, backgroundColor: theme.colors.primaryDeep, alignItems: 'center', justifyContent: 'center' },
  heroCopy: { flex: 1 },
  title: { color: theme.colors.text, fontSize: 23, lineHeight: 28, fontWeight: '800' },
  subtitle: { color: theme.colors.muted, fontSize: 13, marginTop: 5 },
  summaryPanel: { borderRadius: radii.md, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft, padding: spacing.md, gap: 6 },
  sectionLabel: { color: theme.colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  summary: { color: theme.colors.text, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  journeyPanel: { gap: spacing.sm },
  note: { color: theme.colors.muted, fontSize: 12, lineHeight: 17 },
  stageList: { gap: 10 },
  stageRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  stageIndex: { width: 28, height: 28, borderRadius: 14, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  stageIndexText: { color: theme.colors.background, fontSize: 12, fontWeight: '900' },
  stageCopy: { flex: 1, minHeight: 38 },
  stageName: { color: theme.colors.text, fontSize: 14, fontWeight: '800' },
  stageDetail: { color: theme.colors.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  primaryAction: { flex: 1, minHeight: 54, borderRadius: radii.pill, backgroundColor: theme.colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { color: theme.colors.background, fontSize: 14, fontWeight: '900' },
  secondaryAction: { minWidth: 104, minHeight: 54, borderRadius: radii.pill, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryText: { color: theme.colors.text, fontSize: 13, fontWeight: '800' },
});
