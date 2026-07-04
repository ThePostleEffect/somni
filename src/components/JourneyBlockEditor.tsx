import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Body, Chip, Label, PrimaryButton, Surface } from './ui';
import { summarizeStageAudio, updateStageAmbientLayer } from '../domain/journeyBlocks';
import type { AmbientLayer, BinauralSettings, JourneyBlockTemplate, SessionStage } from '../domain/types';
import { useSomniTheme } from '../theme/ThemeProvider';
import type { SomniTheme } from '../theme/themes';
import { radii, spacing } from '../theme/tokens';

interface JourneyBlockEditorProps {
  visible: boolean;
  stage: SessionStage | null;
  templates: JourneyBlockTemplate[];
  onChange: (stage: SessionStage) => void;
  onClose: () => void;
  onSaveTemplate: (stage: SessionStage) => JourneyBlockTemplate | null;
  onAddTemplate: (templateId: string) => void;
}

const beatPresets = [
  ['Deep', 2],
  ['Dream', 4],
  ['Drift', 6],
  ['Relax', 8],
] as const;

function ensureBinaural(stage: SessionStage): BinauralSettings {
  return stage.binaural ?? {
    baseHz: 180,
    beatHz: stage.beatHz ?? 4,
    stereoSeparation: 0.9,
    leftVolume: 0.55,
    rightVolume: 0.55,
    masterVolume: 0.42,
    organicMode: 'gentle',
    driftAmount: 0.05,
    driftSpeed: 0.04,
    randomization: 0.02,
  };
}

export function JourneyBlockEditor({ visible, stage, templates, onChange, onClose, onSaveTemplate, onAddTemplate }: JourneyBlockEditorProps) {
  const theme = useSomniTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  useEffect(() => { setSaveMessage(null); }, [stage?.id]);
  if (!stage) return null;

  const binaural = ensureBinaural(stage);
  const summary = summarizeStageAudio(stage).join(' · ');
  const layers = stage.ambientLayers ?? [];

  const patch = (patchValue: Partial<SessionStage>) => onChange({ ...stage, ...patchValue });
  const saveTemplate = () => {
    const saved = onSaveTemplate(stage);
    setSaveMessage(saved ? `Saved "${stage.name || 'Untitled block'}" to Journey blocks.` : 'Remove temporary imported sounds before saving this block.');
  };
  const patchBinaural = (patchValue: Partial<BinauralSettings>) => {
    const next = { ...binaural, ...patchValue };
    patch({ binaural: next, beatHz: next.beatHz });
  };
  const updateLayer = (id: string, patchValue: Partial<AmbientLayer>) => onChange(updateStageAmbientLayer(stage, id, patchValue));

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Surface style={styles.card}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Label>Edit Journey Block</Label>
              <Text style={styles.title}>{stage.name}</Text>
              <Text style={styles.summary}>{summary}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close journey block editor" onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={20} color={theme.colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            <TextInput value={stage.name} onChangeText={(name) => patch({ name })} placeholder="Block name" placeholderTextColor={theme.colors.faint} selectTextOnFocus style={styles.input} />
            <TextInput value={stage.description ?? ''} onChangeText={(description) => patch({ description })} placeholder="What should this block feel like?" placeholderTextColor={theme.colors.faint} multiline style={[styles.input, styles.description]} />

            <View style={styles.durationRow}>
              <Text style={styles.sectionTitle}>Duration</Text>
              <View style={styles.stepperGroup}>
                <Pressable accessibilityRole="button" accessibilityLabel="Decrease block duration" style={styles.stepper} onPress={() => patch({ durationMinutes: Math.max(1, stage.durationMinutes - 5) })}>
                  <Ionicons name="remove" size={16} color={theme.colors.text} />
                </Pressable>
                <Text style={styles.durationValue}>{stage.durationMinutes} min</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Increase block duration" style={styles.stepper} onPress={() => patch({ durationMinutes: stage.durationMinutes + 5 })}>
                  <Ionicons name="add" size={16} color={theme.colors.text} />
                </Pressable>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Binaural tone</Text>
                <Body muted>{stage.binauralEnabled === false ? 'Tone disabled for this block.' : `${binaural.beatHz.toFixed(1)} Hz at ${Math.round(binaural.masterVolume * 100)}% volume.`}</Body>
              </View>
              <Switch value={stage.binauralEnabled ?? true} onValueChange={(binauralEnabled) => patch({ binauralEnabled })} trackColor={{ false: theme.colors.faint, true: theme.colors.primaryDeep }} thumbColor={(stage.binauralEnabled ?? true) ? theme.colors.primary : theme.colors.surfaceHigh} />
            </View>

            {(stage.binauralEnabled ?? true) ? (
              <View style={styles.controlGroup}>
                <View style={styles.chips}>{beatPresets.map(([label, beatHz]) => <Chip key={label} label={`${label} ${beatHz} Hz`} selected={Math.round(binaural.beatHz) === beatHz} onPress={() => patchBinaural({ beatHz })} />)}</View>
                <Text style={styles.sliderLabel}>Beat {binaural.beatHz.toFixed(1)} Hz</Text>
                <Slider value={binaural.beatHz} minimumValue={1} maximumValue={14} onValueChange={(beatHz) => patchBinaural({ beatHz })} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.faint} thumbTintColor={theme.colors.text} />
                <Text style={styles.sliderLabel}>Tone volume {Math.round(binaural.masterVolume * 100)}%</Text>
                <Slider value={binaural.masterVolume} minimumValue={0} maximumValue={1} onValueChange={(masterVolume) => patchBinaural({ masterVolume })} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.faint} thumbTintColor={theme.colors.text} />
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>Ambience in this block</Text>
            {layers.map((layer) => (
              <View key={layer.id} style={styles.layerRow}>
                <View style={styles.layerTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.layerName}>{layer.name}</Text>
                    <Text style={styles.layerDetail}>{Math.round(layer.volume * 100)}% volume</Text>
                  </View>
                  <Switch value={layer.enabled} onValueChange={(enabled) => updateLayer(layer.id, { enabled })} trackColor={{ false: theme.colors.faint, true: theme.colors.primaryDeep }} thumbColor={layer.enabled ? theme.colors.primary : theme.colors.surfaceHigh} />
                </View>
                {layer.enabled ? <Slider value={layer.volume} minimumValue={0} maximumValue={1} onValueChange={(volume) => updateLayer(layer.id, { volume })} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.faint} thumbTintColor={theme.colors.text} /> : null}
              </View>
            ))}

            {templates.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Saved blocks</Text>
                <View style={styles.chips}>{templates.map((template) => <Chip key={template.id} label={template.name} onPress={() => onAddTemplate(template.id)} />)}</View>
              </>
            ) : null}
            {saveMessage ? <Text style={styles.savedMessage}>{saveMessage}</Text> : null}
          </ScrollView>

          <View style={styles.actions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Save journey block template" onPress={saveTemplate} style={styles.secondaryButton}>
              <Ionicons name="bookmark-outline" size={17} color={theme.colors.primary} />
              <Text style={styles.secondaryText}>Save block</Text>
            </Pressable>
            <PrimaryButton icon="checkmark" onPress={onClose}>Apply</PrimaryButton>
          </View>
        </Surface>
      </View>
    </Modal>
  );
}

const makeStyles = (theme: SomniTheme) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.64)', padding: spacing.md, justifyContent: 'center' },
  card: { maxHeight: '92%', gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  title: { color: theme.colors.text, fontSize: 21, fontWeight: '800', marginTop: 4 },
  summary: { color: theme.colors.muted, fontSize: 12, marginTop: 4 },
  closeButton: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surfaceSoft },
  scrollContent: { gap: spacing.md, paddingBottom: spacing.sm },
  input: { minHeight: 48, borderRadius: radii.md, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft, color: theme.colors.text, paddingHorizontal: spacing.md, paddingVertical: 10 },
  description: { minHeight: 72, textAlignVertical: 'top' },
  durationRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  stepperGroup: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  stepper: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center' },
  durationValue: { color: theme.colors.text, minWidth: 54, textAlign: 'center', fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sectionTitle: { color: theme.colors.text, fontSize: 15, fontWeight: '800' },
  controlGroup: { gap: 5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sliderLabel: { color: theme.colors.muted, fontSize: 12, fontWeight: '700' },
  layerRow: { gap: 5, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.divider },
  layerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  layerName: { color: theme.colors.text, fontSize: 14, fontWeight: '800' },
  layerDetail: { color: theme.colors.muted, fontSize: 11, marginTop: 2 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  secondaryButton: { minHeight: 52, borderRadius: radii.pill, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: theme.colors.surfaceSoft, flex: 1 },
  secondaryText: { color: theme.colors.primary, fontSize: 13, fontWeight: '800' },
  savedMessage: { color: theme.colors.green, fontSize: 12, fontWeight: '800', paddingVertical: 8 },
});
