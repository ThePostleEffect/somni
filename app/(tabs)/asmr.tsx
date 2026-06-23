import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Body, Chip, H1, Label, PrimaryButton, Screen, Surface } from '../../src/components/ui';
import { simplePresets } from '../../src/data/presets';
import { generateAsmrPlan, type AsmrPlan, type AsmrVoice, type ComfortFilter } from '../../src/domain/asmr';
import { customTriggerFromAsset } from '../../src/domain/customTriggers';
import { useSomniStore } from '../../src/store/useSomniStore';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import type { SomniTheme } from '../../src/theme/themes';
import { radii, spacing } from '../../src/theme/tokens';

const triggerOptions = ['whispering', 'ear-to-ear-whisper', 'tapping', 'scratching', 'brushing', 'page-turning', 'keyboard-typing', 'rain-on-window', 'fabric-sounds', 'glass-sounds', 'wooden-objects', 'scissors', 'personal-attention', 'sleep-story', 'counting-down', 'repeated-phrases', 'crinkle-sounds', 'mouth-sounds'];
const filters: Array<[ComfortFilter, string]> = [['no-mouth-sounds', 'No mouth sounds'], ['no-sudden-sounds', 'No sudden sounds'], ['no-intense-whispering', 'No intense whispering'], ['no-close-ear', 'No close-ear effects'], ['no-talking', 'No talking']];
const voices: Array<[AsmrVoice, string]> = [['none', 'No voice'], ['soft-whisper', 'Soft whisper'], ['breathy-whisper', 'Breathier whisper'], ['calm-spoken', 'Calm spoken'], ['personal-attention', 'Personal attention']];

export default function AsmrScreen() {
  const theme = useSomniTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [prompt, setPrompt] = useState('Make me a 30-minute cozy library sleep session with soft whispering, page turning, rain, and a fade into deep sleep.');
  const [voice, setVoice] = useState<AsmrVoice>('soft-whisper'); const [triggers, setTriggers] = useState(['whispering', 'page-turning', 'rain-on-window']); const [comfortFilters, setComfortFilters] = useState<ComfortFilter[]>(['no-sudden-sounds']); const [plan, setPlan] = useState<AsmrPlan | null>(null);
  const { saveSession, addCustomTrigger, customTriggers } = useSomniStore();
  const toggle = (value: string, all: string[], setAll: (next: string[]) => void) => setAll(all.includes(value) ? all.filter((item) => item !== value) : [...all, value]);
  const generatedColors = useMemo(() => [theme.colors.primary, theme.colors.secondary, theme.colors.primaryDeep, theme.colors.orange, theme.colors.faint], [theme]);
  const generate = () => setPlan(generateAsmrPlan({ prompt, durationMinutes: 30, voice, triggers, comfortFilters }));
  const save = () => { if (!plan) return; const base = simplePresets[0]; saveSession({ ...base, id: plan.id, title: 'Cozy ASMR', subtitle: plan.title, mode: 'asmr', durationMinutes: plan.durationMinutes, stages: plan.stages.map((stage) => ({ ...stage, beatHz: 3 })), asmrTriggers: plan.triggers, favorite: true, builtIn: false }); Alert.alert('Plan saved', 'This saves the ASMR structure in Favorites. Whispering and named triggers will only play when real audio files are attached in Layer Studio or a future ASMR audio scheduler.'); };
  const addTrigger = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true, multiple: false });
    if (result.canceled) return;
    addCustomTrigger(customTriggerFromAsset(result.assets[0], customTriggers.length));
  };
  return <Screen><H1>ASMR Generator</H1><Body muted>Describe a comforting scene. Somni turns it into a structured plan. It does not generate whisper audio yet.</Body>
    <Label>What would you like to hear?</Label><TextInput value={prompt} onChangeText={setPrompt} multiline style={styles.prompt} placeholder="A cozy library with rain..." placeholderTextColor={theme.colors.faint} />
    <Label>Voice</Label><View style={styles.wrap}>{voices.map(([id, label]) => <Chip key={id} label={label} selected={voice === id} onPress={() => setVoice(id)} />)}</View>
    <Label>Triggers</Label><View style={styles.wrap}>{triggerOptions.map((item) => <Chip key={item} label={item.replaceAll('-', ' ')} selected={triggers.includes(item)} onPress={() => toggle(item, triggers, setTriggers)} />)}</View>
    <Label>Comfort filters</Label><View style={styles.wrap}>{filters.map(([id, label]) => <Chip key={id} label={label} selected={comfortFilters.includes(id)} onPress={() => toggle(id, comfortFilters, (next) => setComfortFilters(next as ComfortFilter[]))} />)}</View>
    <PrimaryButton icon="sparkles" onPress={generate}>Create my session</PrimaryButton>
    {plan && <Surface style={styles.plan}><View style={styles.planHeader}><View><Text style={styles.planTitle}>Your 30-minute ASMR plan</Text><Text style={styles.planDetail}>{plan.voice === 'none' ? 'Sound only' : plan.voice.replaceAll('-', ' ')}</Text></View><Ionicons name="sparkles" size={24} color={theme.colors.primary} /></View><View style={styles.bar}>{plan.stages.map((stage, index) => <View key={stage.id} style={{ flex: stage.durationMinutes, backgroundColor: generatedColors[index], height: 18 }} />)}</View>{plan.stages.map((stage, index) => <View key={stage.id} style={styles.planRow}><View style={[styles.dot, { backgroundColor: generatedColors[index] }]} /><View style={{ flex: 1 }}><Text style={styles.stageName}>{stage.name}</Text><Text style={styles.stageDetail}>{stage.triggers.join(' + ').replaceAll('-', ' ')}  ·  {stage.stereo}</Text></View><Text style={styles.stageTime}>{stage.durationMinutes} min</Text></View>)}<PrimaryButton icon="bookmark-outline" onPress={save}>Save plan</PrimaryButton></Surface>}
    <Surface><View style={styles.planHeader}><View style={{ flex: 1 }}><Text style={styles.planTitle}>Your trigger library</Text><Text style={styles.planDetail}>Import a local audio file to keep in your Somni library.</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Import audio trigger" style={styles.importButton} onPress={() => void addTrigger()}><Ionicons name="document-attach-outline" size={17} color={theme.colors.background} /><Text style={styles.importText}>Import</Text></Pressable></View>{customTriggers.map((trigger) => <View key={trigger.id} style={styles.customRow}><Ionicons name="musical-note" size={18} color={theme.colors.secondary} /><Text style={styles.stageName}>{trigger.name}</Text><Text style={styles.stageDetail}>{trigger.category}</Text></View>)}</Surface>
  </Screen>;
}
const makeStyles = (theme: SomniTheme) => StyleSheet.create({ prompt: { minHeight: 112, backgroundColor: theme.colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: theme.colors.border, color: theme.colors.text, padding: spacing.md, fontSize: 15, lineHeight: 21, textAlignVertical: 'top' }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, plan: { gap: spacing.md, borderColor: theme.colors.primary }, planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }, planTitle: { color: theme.colors.text, fontSize: 16, fontWeight: '700' }, planDetail: { color: theme.colors.muted, fontSize: 11, marginTop: 4, maxWidth: 270 }, bar: { height: 18, flexDirection: 'row', borderRadius: 9, overflow: 'hidden' }, planRow: { flexDirection: 'row', alignItems: 'center', gap: 10 }, dot: { width: 9, height: 9, borderRadius: 5 }, stageName: { color: theme.colors.text, fontSize: 13, fontWeight: '600', textTransform: 'capitalize' }, stageDetail: { color: theme.colors.muted, fontSize: 10, marginTop: 3, textTransform: 'capitalize' }, stageTime: { color: theme.colors.muted, fontSize: 11 }, importButton: { minHeight: 38, borderRadius: 19, backgroundColor: theme.colors.primary, paddingHorizontal: 13, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' }, importText: { color: theme.colors.background, fontSize: 11, fontWeight: '800' }, customRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 12, marginTop: 12, borderTopWidth: 1, borderTopColor: theme.colors.border } });
