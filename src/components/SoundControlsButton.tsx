import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, H2, Label, PrimaryButton, Surface } from './ui';
import { useSomniStore } from '../store/useSomniStore';
import { useSomniTheme } from '../theme/ThemeProvider';
import type { SomniTheme } from '../theme/themes';
import { radii, spacing } from '../theme/tokens';

export function SoundControlsButton({ compact = false }: { compact?: boolean }) {
  const theme = useSomniTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [open, setOpen] = useState(false);
  const playbackVolume = useSomniStore((state) => state.playbackVolume);
  const updatePlaybackVolume = useSomniStore((state) => state.updatePlaybackVolume);
  const isPlaying = useSomniStore((state) => state.isPlaying);
  const activeSessionId = useSomniStore((state) => state.activeSessionId);
  const stop = useSomniStore((state) => state.stop);
  const fadeOut = useSomniStore((state) => state.fadeOut);
  const hasSound = Boolean(activeSessionId);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open sound controls"
        disabled={!hasSound}
        onPress={() => setOpen(true)}
        style={[compact ? styles.compactButton : styles.button, !hasSound && styles.disabled]}
      >
        <Ionicons name={playbackVolume <= 0.01 ? 'volume-mute' : playbackVolume < 0.5 ? 'volume-low' : 'volume-high'} size={compact ? 18 : 20} color={compact ? theme.colors.primary : theme.colors.background} />
        {!compact ? <Text style={styles.buttonText}>{Math.round(playbackVolume * 100)}%</Text> : null}
      </Pressable>

      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Surface style={styles.card}>
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Label>Sound Controls</Label>
                <H2>Master volume</H2>
                <Body muted>{isPlaying ? 'Adjust the active sound without restarting it.' : 'Volume is ready for the next sound.'}</Body>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close sound controls" onPress={() => setOpen(false)} style={styles.close}>
                <Ionicons name="close" size={20} color={theme.colors.text} />
              </Pressable>
            </View>

            <View style={styles.volumeRow}>
              <Ionicons name="volume-low" size={18} color={theme.colors.muted} />
              <Text style={styles.volumeText}>{Math.round(playbackVolume * 100)}%</Text>
              <Ionicons name="volume-high" size={18} color={theme.colors.primary} />
            </View>
            <Slider
              accessibilityLabel="Master volume"
              value={playbackVolume}
              minimumValue={0}
              maximumValue={1}
              step={0.01}
              onValueChange={updatePlaybackVolume}
              minimumTrackTintColor={theme.colors.primary}
              maximumTrackTintColor={theme.colors.faint}
              thumbTintColor={theme.colors.text}
            />

            <View style={styles.actions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Fade out active sound" onPress={() => void fadeOut()} disabled={!hasSound} style={[styles.secondary, !hasSound && styles.disabled]}>
                <Ionicons name="volume-low" size={17} color={theme.colors.primary} />
                <Text style={styles.secondaryText}>Fade out</Text>
              </Pressable>
              <PrimaryButton icon="stop" disabled={!hasSound} onPress={() => { stop(); setOpen(false); }} style={!hasSound ? styles.disabled : undefined}>Stop</PrimaryButton>
            </View>
          </Surface>
        </View>
      </Modal>
    </>
  );
}

const makeStyles = (theme: SomniTheme) => StyleSheet.create({
  button: { minHeight: 48, minWidth: 74, borderRadius: radii.pill, backgroundColor: theme.colors.primary, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  buttonText: { color: theme.colors.background, fontSize: 12, fontWeight: '800' },
  compactButton: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.64)', padding: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  card: { width: '100%', maxWidth: 390, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  close: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surfaceSoft },
  volumeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  volumeText: { color: theme.colors.text, fontSize: 24, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  secondary: { flex: 1, minHeight: 52, borderRadius: radii.pill, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  secondaryText: { color: theme.colors.primary, fontSize: 13, fontWeight: '800' },
});
