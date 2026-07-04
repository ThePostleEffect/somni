import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Body, Chip, H1, Label, PrimaryButton, Screen, Surface } from '../../src/components/ui';
import { JourneyBlockEditor } from '../../src/components/JourneyBlockEditor';
import { customJourneyPreset, journeyPresets } from '../../src/data/presets';
import { createDefaultJourneyStage, prepareJourneyStageForEditing, summarizeStageAudio } from '../../src/domain/journeyBlocks';
import type { SessionStage, SomniSession } from '../../src/domain/types';
import { useSomniStore } from '../../src/store/useSomniStore';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import type { SomniTheme } from '../../src/theme/themes';
import { radii, spacing } from '../../src/theme/tokens';

const preparePresetStages = (session: SomniSession) => session.stages.map((stage) => prepareJourneyStageForEditing(session, stage));
const journeyOptions = [customJourneyPreset, ...journeyPresets];

export default function JourneyScreen() {
  const theme = useSomniTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [selectedId, setSelectedId] = useState('fast-sleeper');
  const selected = journeyOptions.find((item) => item.id === selectedId) ?? journeyPresets[0];
  const [stages, setStages] = useState<SessionStage[]>(() => preparePresetStages(selected));
  const [journeyTitle, setJourneyTitle] = useState(selected.title);
  const [editingStageId, setEditingStageId] = useState<string | null>(stages[0]?.id ?? null);
  const [editorOpen, setEditorOpen] = useState(false);
  const saveSession = useSomniStore((state) => state.saveSession);
  const startTemporarySession = useSomniStore((state) => state.startTemporarySession);
  const journeyBlockTemplates = useSomniStore((state) => state.journeyBlockTemplates);
  const saveJourneyBlockTemplate = useSomniStore((state) => state.saveJourneyBlockTemplate);
  const createStageFromJourneyBlockTemplate = useSomniStore((state) => state.createStageFromJourneyBlockTemplate);
  const editingStage = stages.find((stage) => stage.id === editingStageId) ?? stages[0] ?? null;
  const totalMinutes = stages.reduce((sum, stage) => sum + stage.durationMinutes, 0);
  const canSaveJourney = stages.length > 0 && journeyTitle.trim().length > 0;

  const choose = (id: string) => {
    const next = journeyOptions.find((item) => item.id === id) ?? journeyPresets[0];
    const nextStages = preparePresetStages(next);
    setSelectedId(id);
    setJourneyTitle(next.title);
    setStages(nextStages);
    setEditingStageId(nextStages[0]?.id ?? null);
    setEditorOpen(false);
  };

  const updateStage = (id: string, patch: Partial<SessionStage>) => setStages((items) => items.map((stage) => (stage.id === id ? { ...stage, ...patch } : stage)));
  const replaceStage = (nextStage: SessionStage) => setStages((items) => items.map((stage) => (stage.id === nextStage.id ? nextStage : stage)));

  const removeStage = (id: string) => setStages((items) => {
    const next = items.filter((stage) => stage.id !== id);
    if (editingStageId === id) {
      setEditingStageId(next[0]?.id ?? null);
      setEditorOpen(false);
    }
    return next;
  });

  const openEditor = (stageId: string) => {
    setEditingStageId(stageId);
    setEditorOpen(true);
  };

  const addStage = () => {
    const nextStage = createDefaultJourneyStage(selected, Date.now());
    setStages((items) => [...items, nextStage]);
    openEditor(nextStage.id);
  };

  const addTemplateStage = (templateId: string) => {
    const nextStage = createStageFromJourneyBlockTemplate(templateId);
    if (!nextStage) return;
    setStages((items) => [...items, nextStage]);
    setEditingStageId(nextStage.id);
    setEditorOpen(true);
  };

  const buildJourneySession = (id: string, favorite: boolean): SomniSession => ({
    ...selected,
    id,
    title: journeyTitle.trim() || selected.title,
    subtitle: selected.id === 'custom-journey' ? 'Custom sleep journey' : selected.subtitle,
    stages,
    durationMinutes: totalMinutes,
    builtIn: false,
    favorite,
  } as SomniSession);

  const save = () => saveSession(buildJourneySession(`custom-${Date.now()}`, true));
  const startJourney = () => void startTemporarySession(buildJourneySession('journey-live', false));

  return (
    <Screen>
      <H1>Journey</H1>
      <Body muted>Shape a gentle path from wakefulness into rest. Tap the edit button on any node to customize exactly what you hear there.</Body>

      <View style={styles.chips}>{journeyOptions.map((preset) => <Chip key={preset.id} label={preset.title} selected={selectedId === preset.id} onPress={() => choose(preset.id)} />)}</View>

      <Surface style={styles.summary}>
        <View style={styles.summaryIcon}><Ionicons name="moon" size={23} color={theme.colors.text} /></View>
        <View style={{ flex: 1 }}>
          {selectedId === 'custom-journey' ? <TextInput value={journeyTitle} onChangeText={setJourneyTitle} placeholder="Name this journey" placeholderTextColor={theme.colors.faint} selectTextOnFocus style={styles.titleInput} /> : <Text style={styles.title}>{selected.title}</Text>}
          <Text style={styles.detail}>{selected.subtitle}</Text>
        </View>
        <Text style={styles.duration}>{totalMinutes} min</Text>
      </Surface>

      <Pressable accessibilityRole="button" accessibilityLabel="Start Journey" disabled={!canSaveJourney} onPress={startJourney} style={({ pressed }) => [styles.startJourneyWrap, !canSaveJourney && styles.disabled, pressed && styles.pressed]}>
        <LinearGradient colors={[theme.colors.primary, theme.colors.secondary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.startJourney}>
          <View style={styles.startIcon}>
            <Ionicons name="play" size={21} color={theme.colors.background} />
          </View>
          <View style={styles.startCopy}>
            <Text style={styles.startLabel}>Start Journey</Text>
            <Text style={styles.startDetail}>{totalMinutes} min · {stages.length} stage{stages.length === 1 ? '' : 's'}</Text>
          </View>
          <Ionicons name="arrow-forward" size={21} color={theme.colors.background} />
        </LinearGradient>
      </Pressable>

      <Label>Timeline</Label>
      {stages.length === 0 ? (
        <Surface style={styles.emptyTimeline}>
          <Ionicons name="git-branch-outline" size={28} color={theme.colors.primary} />
          <Text style={styles.emptyTitle}>Start from a blank journey</Text>
          <Text style={styles.emptyDetail}>Add your first node, edit its tone and layers, then save the journey under the name above.</Text>
        </Surface>
      ) : null}
      <View style={styles.timeline}>
        {stages.map((stage, index) => (
          <View key={stage.id} style={styles.stageWrap}>
            <View style={styles.rail}>
              <View style={styles.number}><Text style={styles.numberText}>{index + 1}</Text></View>
              {index < stages.length - 1 && <View style={styles.line} />}
            </View>
            <Surface style={[styles.stage, editingStageId === stage.id && styles.stageActive]}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${stage.name} journey block`} onPress={() => openEditor(stage.id)} style={styles.editButton}>
                <Ionicons name="create-outline" size={18} color={theme.colors.background} />
              </Pressable>
              <TextInput value={stage.name} onChangeText={(name) => updateStage(stage.id, { name })} selectTextOnFocus style={styles.stageName} />
              <Text style={styles.detail}>{stage.description}</Text>
              <View style={styles.summaryPills}>
                {summarizeStageAudio(stage).map((label) => <Text key={label} style={styles.summaryPill}>{label}</Text>)}
              </View>
              <View style={styles.controls}>
                <Pressable style={styles.stepper} onPress={() => updateStage(stage.id, { durationMinutes: Math.max(1, stage.durationMinutes - 5) })}>
                  <Ionicons name="remove" size={17} color={theme.colors.text} />
                </Pressable>
                <Text style={styles.controlValue}>{stage.durationMinutes} min</Text>
                <Pressable style={styles.stepper} onPress={() => updateStage(stage.id, { durationMinutes: stage.durationMinutes + 5 })}>
                  <Ionicons name="add" size={17} color={theme.colors.text} />
                </Pressable>
                <Text style={styles.hz}>{stage.binaural?.beatHz ?? stage.beatHz} Hz</Text>
                {stages.length > 1 && <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${stage.name} journey block`} onPress={() => removeStage(stage.id)}><Ionicons name="trash-outline" size={18} color={theme.colors.faint} /></Pressable>}
              </View>
            </Surface>
          </View>
        ))}
      </View>

      <Pressable style={styles.add} onPress={addStage}>
        <Ionicons name="add" size={20} color={theme.colors.primary} />
        <Text style={styles.addText}>Add stage</Text>
      </Pressable>

      {journeyBlockTemplates.length > 0 ? (
        <>
          <Label>Saved Blocks</Label>
          <View style={styles.chips}>{journeyBlockTemplates.map((template) => <Chip key={template.id} label={template.name} onPress={() => addTemplateStage(template.id)} />)}</View>
        </>
      ) : null}

      <PrimaryButton icon="bookmark-outline" disabled={!canSaveJourney} style={!canSaveJourney ? styles.disabled : undefined} onPress={save}>Save custom journey</PrimaryButton>

      <JourneyBlockEditor
        visible={editorOpen}
        stage={editingStage}
        templates={journeyBlockTemplates}
        onChange={replaceStage}
        onClose={() => setEditorOpen(false)}
        onSaveTemplate={(stage) => saveJourneyBlockTemplate(stage)}
        onAddTemplate={addTemplateStage}
      />
    </Screen>
  );
}

const makeStyles = (theme: SomniTheme) => StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: theme.colors.primaryDeep, alignItems: 'center', justifyContent: 'center' },
  title: { color: theme.colors.text, fontSize: 19, fontWeight: '600' },
  titleInput: { color: theme.colors.text, fontSize: 19, fontWeight: '700', padding: 0, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  detail: { color: theme.colors.muted, fontSize: 12, marginTop: 4, paddingRight: 36 },
  duration: { color: theme.colors.text, fontSize: 13, fontWeight: '600' },
  startJourneyWrap: { borderRadius: radii.lg, shadowColor: theme.colors.primary, shadowOpacity: 0.32, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } },
  startJourney: { minHeight: 68, borderRadius: radii.lg, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  startIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(5, 8, 24, 0.24)', alignItems: 'center', justifyContent: 'center' },
  startCopy: { flex: 1 },
  startLabel: { color: theme.colors.background, fontSize: 17, fontWeight: '900' },
  startDetail: { color: theme.colors.background, opacity: 0.72, fontSize: 12, fontWeight: '700', marginTop: 3 },
  timeline: { gap: 0 },
  emptyTimeline: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  emptyTitle: { color: theme.colors.text, fontSize: 15, fontWeight: '800' },
  emptyDetail: { color: theme.colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  stageWrap: { flexDirection: 'row', minHeight: 142 },
  rail: { width: 40, alignItems: 'center' },
  number: { width: 34, height: 34, borderRadius: 17, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: theme.colors.background, fontWeight: '800' },
  line: { width: 1, flex: 1, backgroundColor: theme.colors.primary, opacity: 0.6 },
  stage: { flex: 1, marginBottom: 12, borderRadius: radii.md, position: 'relative', paddingRight: 52 },
  stageActive: { borderColor: theme.colors.primary, borderWidth: 1 },
  editButton: { position: 'absolute', top: spacing.sm, right: spacing.sm, zIndex: 2, width: 34, height: 34, borderRadius: 17, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center' },
  stageName: { color: theme.colors.text, fontSize: 16, fontWeight: '600', padding: 0, paddingRight: 8 },
  summaryPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, paddingRight: 0 },
  summaryPill: { color: theme.colors.primary, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: theme.colors.surfaceSoft, overflow: 'hidden' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  stepper: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center' },
  controlValue: { color: theme.colors.text, fontSize: 12 },
  hz: { color: theme.colors.primary, fontSize: 12, marginLeft: 'auto' },
  add: { minHeight: 54, borderRadius: radii.md, borderWidth: 1, borderStyle: 'dashed', borderColor: theme.colors.faint, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  addText: { color: theme.colors.primary, fontWeight: '600' },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.45 },
});
