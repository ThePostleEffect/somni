import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Body, Chip, H1, Label, PrimaryButton, Screen, Surface } from '../../src/components/ui';
import { journeyPresets } from '../../src/data/presets';
import type { SessionStage, SomniSession } from '../../src/domain/types';
import { useSomniStore } from '../../src/store/useSomniStore';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import type { SomniTheme } from '../../src/theme/themes';
import { radii } from '../../src/theme/tokens';

export default function JourneyScreen() {
  const theme = useSomniTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [selectedId, setSelectedId] = useState('fast-sleeper');
  const selected = journeyPresets.find((item) => item.id === selectedId) ?? journeyPresets[0];
  const [stages, setStages] = useState<SessionStage[]>(selected.stages);
  const saveSession = useSomniStore((state) => state.saveSession);
  const choose = (id: string) => { const next = journeyPresets.find((item) => item.id === id)!; setSelectedId(id); setStages(next.stages.map((stage) => ({ ...stage }))); };
  const update = (id: string, patch: Partial<SessionStage>) => setStages((items) => items.map((stage) => stage.id === id ? { ...stage, ...patch } : stage));
  const save = () => saveSession({ ...selected, id: `custom-${Date.now()}`, title: `${selected.title} Edit`, stages, durationMinutes: stages.reduce((sum, stage) => sum + stage.durationMinutes, 0), builtIn: false, favorite: true } as SomniSession);
  return <Screen>
    <H1>Journey</H1><Body muted>Shape a gentle path from wakefulness into rest.</Body>
    <View style={styles.chips}>{journeyPresets.map((preset) => <Chip key={preset.id} label={preset.title} selected={selectedId === preset.id} onPress={() => choose(preset.id)} />)}</View>
    <Surface style={styles.summary}><View style={styles.summaryIcon}><Ionicons name="moon" size={23} color={theme.colors.text} /></View><View style={{ flex: 1 }}><Text style={styles.title}>{selected.title}</Text><Text style={styles.detail}>{selected.subtitle}</Text></View><Text style={styles.duration}>{stages.reduce((sum, stage) => sum + stage.durationMinutes, 0)} min</Text></Surface>
    <Label>Timeline</Label>
    <View style={styles.timeline}>{stages.map((stage, index) => <View key={stage.id} style={styles.stageWrap}>
      <View style={styles.rail}><View style={styles.number}><Text style={styles.numberText}>{index + 1}</Text></View>{index < stages.length - 1 && <View style={styles.line} />}</View>
      <Surface style={styles.stage}><TextInput value={stage.name} onChangeText={(name) => update(stage.id, { name })} style={styles.stageName} /><Text style={styles.detail}>{stage.description}</Text><View style={styles.controls}><Pressable style={styles.stepper} onPress={() => update(stage.id, { durationMinutes: Math.max(1, stage.durationMinutes - 5) })}><Ionicons name="remove" size={17} color={theme.colors.text} /></Pressable><Text style={styles.controlValue}>{stage.durationMinutes} min</Text><Pressable style={styles.stepper} onPress={() => update(stage.id, { durationMinutes: stage.durationMinutes + 5 })}><Ionicons name="add" size={17} color={theme.colors.text} /></Pressable><Text style={styles.hz}>{stage.beatHz} Hz</Text>{stages.length > 1 && <Pressable onPress={() => setStages((items) => items.filter((item) => item.id !== stage.id))}><Ionicons name="trash-outline" size={18} color={theme.colors.faint} /></Pressable>}</View></Surface>
    </View>)}</View>
    <Pressable style={styles.add} onPress={() => setStages((items) => [...items, { id: `stage-${Date.now()}`, name: 'Ambient Hold', durationMinutes: 10, beatHz: 2, description: 'Continue softly' }])}><Ionicons name="add" size={20} color={theme.colors.primary} /><Text style={styles.addText}>Add stage</Text></Pressable>
    <PrimaryButton icon="bookmark-outline" onPress={save}>Save custom journey</PrimaryButton>
  </Screen>;
}
const makeStyles = (theme: SomniTheme) => StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, summary: { flexDirection: 'row', alignItems: 'center', gap: 12 }, summaryIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: theme.colors.primaryDeep, alignItems: 'center', justifyContent: 'center' }, title: { color: theme.colors.text, fontSize: 19, fontWeight: '600' }, detail: { color: theme.colors.muted, fontSize: 12, marginTop: 4 }, duration: { color: theme.colors.text, fontSize: 13, fontWeight: '600' }, timeline: { gap: 0 }, stageWrap: { flexDirection: 'row', minHeight: 126 }, rail: { width: 40, alignItems: 'center' }, number: { width: 34, height: 34, borderRadius: 17, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center' }, numberText: { color: theme.colors.background, fontWeight: '800' }, line: { width: 1, flex: 1, backgroundColor: theme.colors.primary, opacity: 0.6 }, stage: { flex: 1, marginBottom: 12, borderRadius: radii.md }, stageName: { color: theme.colors.text, fontSize: 16, fontWeight: '600', padding: 0 }, controls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }, stepper: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center' }, controlValue: { color: theme.colors.text, fontSize: 12 }, hz: { color: theme.colors.primary, fontSize: 12, marginLeft: 'auto' }, add: { minHeight: 54, borderRadius: radii.md, borderWidth: 1, borderStyle: 'dashed', borderColor: theme.colors.faint, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }, addText: { color: theme.colors.primary, fontWeight: '600' } });
