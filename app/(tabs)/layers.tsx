import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Body, Chip, H1, H2, Label, PrimaryButton, Screen, Surface } from '../../src/components/ui';
import { getEnabledSourceCount, isLayerDraftAudible } from '../../src/domain/layerStudio';
import type { AmbientLayer, ImportedMixSource } from '../../src/domain/types';
import { useSomniStore } from '../../src/store/useSomniStore';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import type { SomniTheme } from '../../src/theme/themes';
import { radii, spacing } from '../../src/theme/tokens';

const beatPresets = [
  ['Deep sleep', 2],
  ['Dream drift', 4],
  ['Relax', 8],
  ['Focus calm', 12],
] as const;

export default function LayersScreen() {
  const theme = useSomniTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [draftName, setDraftName] = useState('Untitled mix');
  const {
    layerDraft,
    layerPreviewStatus,
    audioError,
    activeSessionId,
    isPlaying: activePlaybackIsPlaying,
    togglePlayback,
    stop,
    prepareLayerStudioForActiveSession,
    updateLayerDraftName,
    updateLayerDraftBuiltIn,
    updateLayerDraftImported,
    updateLayerDraftBinaural,
    setLayerDraftBinauralEnabled,
    importLayerAudio,
    removeLayerDraftImported,
    startLayerPreview,
    pauseLayerPreview,
    stopLayerPreview,
    saveLayerMix,
  } = useSomniStore();
  const sourceCount = getEnabledSourceCount(layerDraft);
  const canPlay = isLayerDraftAudible(layerDraft);
  const editingActiveSession = Boolean(activeSessionId);
  const isPlaying = editingActiveSession ? activePlaybackIsPlaying : layerPreviewStatus === 'playing';
  const statusText = audioError ?? (editingActiveSession ? (activePlaybackIsPlaying ? 'Live session playing' : 'Live session paused') : isPlaying ? 'Playing' : layerPreviewStatus === 'paused' ? 'Paused' : canPlay ? 'Ready' : 'Add or enable a sound to begin');

  useEffect(() => {
    prepareLayerStudioForActiveSession();
  }, [activeSessionId, prepareLayerStudioForActiveSession]);

  const handleImport = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true, multiple: false });
    if (result.canceled) return;
    await importLayerAudio(result.assets[0]);
  };

  const openSave = () => {
    setDraftName(layerDraft.name);
    setSaveOpen(true);
  };

  const confirmSave = () => {
    const saved = saveLayerMix(draftName);
    if (saved) setSaveOpen(false);
  };

  const renderLayerControls = (layer: AmbientLayer | ImportedMixSource, onPatch: (patch: Partial<AmbientLayer & ImportedMixSource>) => void) => layer.enabled ? <>
    <Slider value={layer.volume} minimumValue={0} maximumValue={1} onValueChange={(volume) => onPatch({ volume })} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.faint} thumbTintColor={theme.colors.text} />
    <View style={styles.controls}>
      <View style={styles.positions}>{(['left', 'center', 'right'] as const).map((position) => <Chip key={position} label={position} selected={layer.stereo === position} onPress={() => onPatch({ stereo: position })} />)}</View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Toggle movement for ${layer.name}`} onPress={() => onPatch({ movement: !layer.movement })} style={[styles.movement, layer.movement && styles.movementActive]}>
        <Ionicons name="swap-horizontal" size={18} color={layer.movement ? theme.colors.background : theme.colors.muted} />
        <Text style={[styles.moveText, layer.movement && { color: theme.colors.background }]}>Move</Text>
      </Pressable>
    </View>
  </> : null;

  return <Screen>
    <H1>Layer Studio</H1>
    <Body muted>Build a real mix from Somni ambience, optional binaural tone, and your own imported sounds.</Body>

    <Surface style={styles.transport}>
      <View style={styles.transportTop}>
        <View style={{ flex: 1 }}>
          <Label>{editingActiveSession ? 'Live mix' : 'Current mix'}</Label>
          <Text style={styles.mixName}>{layerDraft.name || 'Untitled mix'}</Text>
          <Text style={[styles.status, audioError && styles.errorText]}>{statusText}</Text>
        </View>
        <View style={styles.count}><Text style={styles.countText}>{sourceCount}</Text><Text style={styles.countLabel}>sources</Text></View>
      </View>
      <View style={styles.transportActions}>
        <PrimaryButton icon={isPlaying ? 'pause' : 'play'} onPress={() => void (editingActiveSession ? togglePlayback() : isPlaying ? pauseLayerPreview() : startLayerPreview())} disabled={!editingActiveSession && !canPlay} style={!editingActiveSession && !canPlay ? styles.disabled : undefined}>{editingActiveSession ? (isPlaying ? 'Pause session' : 'Resume session') : isPlaying ? 'Pause preview' : 'Play preview'}</PrimaryButton>
        <Pressable accessibilityRole="button" accessibilityLabel={editingActiveSession ? 'Stop session' : 'Stop layer preview'} onPress={() => void (editingActiveSession ? stop() : stopLayerPreview())} style={styles.secondaryButton}><Ionicons name="stop" size={18} color={theme.colors.text} /><Text style={styles.secondaryText}>Stop</Text></Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Save mix" disabled={!canPlay} onPress={openSave} style={[styles.saveButton, !canPlay && styles.disabled]}><Ionicons name="bookmark-outline" size={18} color={theme.colors.background} /><Text style={styles.saveText}>Save Mix</Text></Pressable>
    </Surface>

    <Surface style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={{ flex: 1 }}><H2>Binaural Tone</H2><Body muted>Optional headphone tone layered under the soundscape.</Body></View>
        <Switch value={layerDraft.binauralEnabled} onValueChange={setLayerDraftBinauralEnabled} trackColor={{ false: theme.colors.faint, true: theme.colors.primaryDeep }} thumbColor={layerDraft.binauralEnabled ? theme.colors.primary : theme.colors.surfaceHigh} />
      </View>
      {layerDraft.binauralEnabled ? <>
        <View style={styles.wrap}>{beatPresets.map(([label, beatHz]) => <Chip key={label} label={label} selected={Math.round(layerDraft.binaural.beatHz) === beatHz} onPress={() => updateLayerDraftBinaural({ beatHz })} />)}</View>
        <View style={styles.sliderBlock}><Text style={styles.controlLabel}>Carrier {Math.round(layerDraft.binaural.baseHz)} Hz</Text><Slider value={layerDraft.binaural.baseHz} minimumValue={120} maximumValue={260} onValueChange={(baseHz) => updateLayerDraftBinaural({ baseHz })} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.faint} thumbTintColor={theme.colors.text} /></View>
        <View style={styles.sliderBlock}><Text style={styles.controlLabel}>Beat {layerDraft.binaural.beatHz.toFixed(1)} Hz</Text><Slider value={layerDraft.binaural.beatHz} minimumValue={1} maximumValue={14} onValueChange={(beatHz) => updateLayerDraftBinaural({ beatHz })} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.faint} thumbTintColor={theme.colors.text} /></View>
        <View style={styles.sliderBlock}><Text style={styles.controlLabel}>Tone volume {Math.round(layerDraft.binaural.masterVolume * 100)}%</Text><Slider value={layerDraft.binaural.masterVolume} minimumValue={0} maximumValue={1} onValueChange={(masterVolume) => updateLayerDraftBinaural({ masterVolume })} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.faint} thumbTintColor={theme.colors.text} /></View>
      </> : <Text style={styles.mutedSmall}>Tone is off. Your preview and saved mix will contain ambience and imported sounds only.</Text>}
    </Surface>

    <Surface style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={{ flex: 1 }}><H2>Your Sounds</H2><Body muted>Import audio and mix it with Somni layers.</Body></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Import sound" onPress={() => void handleImport()} style={styles.importButton}><Ionicons name="document-attach-outline" size={17} color={theme.colors.background} /><Text style={styles.importText}>Import</Text></Pressable>
      </View>
      {layerDraft.importedLayers.length === 0 ? <Text style={styles.mutedSmall}>No imported sounds yet. Add a local audio file to use it as a custom layer.</Text> : layerDraft.importedLayers.map((layer, index) => <View key={layer.id} style={[styles.layer, index > 0 && styles.layerDivider]}>
        <View style={styles.row}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Toggle ${layer.name}`} onPress={() => updateLayerDraftImported(layer.id, { enabled: !layer.enabled })} style={styles.layerToggle}>
            <View style={styles.icon}><Ionicons name="musical-note" size={22} color={theme.colors.secondary} /></View>
            <View style={{ flex: 1 }}><View style={styles.nameRow}><Text numberOfLines={1} style={styles.name}>{layer.name}</Text><Text style={styles.badge}>Your sound</Text></View><Text style={styles.percent}>{Math.round(layer.volume * 100)}% volume</Text></View>
          </Pressable>
          <Switch accessibilityLabel={`Enable ${layer.name}`} value={layer.enabled} onValueChange={(enabled) => updateLayerDraftImported(layer.id, { enabled })} trackColor={{ false: theme.colors.faint, true: theme.colors.primaryDeep }} thumbColor={layer.enabled ? theme.colors.primary : theme.colors.surfaceHigh} />
        </View>
        {renderLayerControls(layer, (patch) => updateLayerDraftImported(layer.id, patch))}
        <View style={styles.importedFooter}><View style={styles.loopRow}><Text style={styles.controlLabel}>Loop</Text><Switch value={layer.loop} onValueChange={(loop) => updateLayerDraftImported(layer.id, { loop })} trackColor={{ false: theme.colors.faint, true: theme.colors.primaryDeep }} thumbColor={layer.loop ? theme.colors.primary : theme.colors.surfaceHigh} /></View><Pressable accessibilityRole="button" accessibilityLabel={`Remove ${layer.name}`} onPress={() => removeLayerDraftImported(layer.id)}><Text style={styles.removeText}>Remove</Text></Pressable></View>
      </View>)}
    </Surface>

    <Surface style={styles.mixer}>
      <H2>Somni Layers</H2>
      {layerDraft.builtInLayers.map((layer, index) => <View key={layer.id} style={[styles.layer, index > 0 && styles.layerDivider]}>
        <View style={styles.row}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Toggle ${layer.name}`} onPress={() => updateLayerDraftBuiltIn(layer.id, { enabled: !layer.enabled })} style={styles.layerToggle}>
            <View style={[styles.icon, layer.enabled && { backgroundColor: `${theme.colors.secondary}1E` }]}><Ionicons name={layer.icon as keyof typeof Ionicons.glyphMap} size={23} color={layer.id === 'fireplace' ? theme.colors.orange : theme.colors.secondary} /></View>
            <View style={{ flex: 1 }}><Text style={styles.name}>{layer.name}</Text><Text style={styles.percent}>{Math.round(layer.volume * 100)}% volume</Text></View>
          </Pressable>
          <Switch accessibilityLabel={`Enable ${layer.name}`} value={layer.enabled} onValueChange={(enabled) => updateLayerDraftBuiltIn(layer.id, { enabled })} trackColor={{ false: theme.colors.faint, true: theme.colors.primaryDeep }} thumbColor={layer.enabled ? theme.colors.primary : theme.colors.surfaceHigh} />
        </View>
        {renderLayerControls(layer, (patch) => updateLayerDraftBuiltIn(layer.id, patch))}
      </View>)}
    </Surface>

    <Modal transparent visible={saveOpen} animationType="fade" onRequestClose={() => setSaveOpen(false)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <H2>Save Mix</H2>
          <Body muted>This saves a replayable Layer Studio setup, not a flattened audio export.</Body>
          <TextInput value={draftName} onChangeText={setDraftName} placeholder="Untitled mix" placeholderTextColor={theme.colors.faint} style={styles.input} />
          <View style={styles.modalActions}>
            <Pressable accessibilityRole="button" onPress={() => setSaveOpen(false)} style={styles.secondaryButton}><Text style={styles.secondaryText}>Cancel</Text></Pressable>
            <PrimaryButton icon="bookmark" onPress={confirmSave} disabled={!draftName.trim()}>Save</PrimaryButton>
          </View>
        </View>
      </View>
    </Modal>
  </Screen>;
}

const makeStyles = (theme: SomniTheme) => StyleSheet.create({
  transport: { gap: spacing.md, borderColor: theme.colors.primary },
  transportTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  mixName: { color: theme.colors.text, fontSize: 18, fontWeight: '800', marginTop: 6 },
  status: { color: theme.colors.muted, fontSize: 12, marginTop: 5 },
  errorText: { color: theme.colors.orange },
  count: { width: 70, minHeight: 58, borderRadius: radii.lg, backgroundColor: theme.colors.primaryDeep, alignItems: 'center', justifyContent: 'center' },
  countText: { color: theme.colors.text, fontSize: 20, fontWeight: '800' },
  countLabel: { color: theme.colors.muted, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.8 },
  transportActions: { flexDirection: 'row', gap: spacing.sm },
  secondaryButton: { minHeight: 48, borderRadius: radii.pill, borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: theme.colors.surfaceSoft },
  secondaryText: { color: theme.colors.text, fontSize: 13, fontWeight: '700' },
  saveButton: { minHeight: 50, borderRadius: radii.pill, backgroundColor: theme.colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveText: { color: theme.colors.background, fontSize: 14, fontWeight: '800' },
  disabled: { opacity: 0.45 },
  section: { gap: spacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  sliderBlock: { gap: 2 },
  controlLabel: { color: theme.colors.muted, fontSize: 12, fontWeight: '600' },
  mutedSmall: { color: theme.colors.muted, fontSize: 12, lineHeight: 18 },
  importButton: { minHeight: 42, borderRadius: 21, backgroundColor: theme.colors.primary, paddingHorizontal: 13, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  importText: { color: theme.colors.background, fontSize: 11, fontWeight: '800' },
  mixer: { paddingVertical: spacing.md, gap: spacing.sm },
  layer: { gap: 10, paddingVertical: 14 },
  layerDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.divider },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  layerToggle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: theme.colors.text, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  badge: { color: theme.colors.background, backgroundColor: theme.colors.secondary, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3, fontSize: 9, fontWeight: '800', overflow: 'hidden' },
  percent: { color: theme.colors.muted, fontSize: 11, marginTop: 3 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  positions: { flexDirection: 'row', gap: 6, flexShrink: 1 },
  movement: { height: 38, paddingHorizontal: 11, borderRadius: 19, borderWidth: 1, borderColor: theme.colors.border, flexDirection: 'row', alignItems: 'center', gap: 5 },
  movementActive: { backgroundColor: theme.colors.primary },
  moveText: { color: theme.colors.muted, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  importedFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  loopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  removeText: { color: theme.colors.orange, fontSize: 12, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.62)', padding: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  modalCard: { width: '100%', maxWidth: 390, borderRadius: radii.lg, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface, padding: spacing.lg, gap: spacing.md },
  input: { minHeight: 52, borderRadius: radii.md, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSoft, color: theme.colors.text, paddingHorizontal: spacing.md, fontSize: 15 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
