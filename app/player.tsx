import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { ThemeArtwork } from '../src/components/ThemeArtwork';
import { Body, Chip, H2, IconButton, Label, Screen, Surface } from '../src/components/ui';
import { pulseShapeOptions, resolveToneStylePatch, waveTypeOptions } from '../src/domain/binauralControls';
import type { BinauralSettings } from '../src/domain/types';
import { useSomniStore } from '../src/store/useSomniStore';
import { useSomniTheme } from '../src/theme/ThemeProvider';
import { radii, spacing } from '../src/theme/tokens';

export default function PlayerScreen() {
  const router = useRouter();
  const theme = useSomniTheme();
  const { activePlaybackContext, sessions, isPlaying, audioError, togglePlayback, toggleFavorite, stop, updateActiveSessionAmbientLayer, updateSession } = useSomniStore();
  const activeSessionId = activePlaybackContext?.type === 'session' ? activePlaybackContext.id : null;
  const session = activeSessionId ? sessions.find((item) => item.id === activeSessionId) : undefined;
  const [minutes, setMinutes] = useState(session?.durationMinutes ?? 30);
  const [fade, setFade] = useState(session?.fade.enabled ?? true);
  const [advanced, setAdvanced] = useState(false);
  const [binaural, setBinaural] = useState<BinauralSettings | null>(session?.binaural ?? null);
  useEffect(() => {
    if (!session) return;
    setMinutes(session.durationMinutes);
    setFade(session.fade.enabled);
    setBinaural(session.binaural);
  }, [session?.id, session?.durationMinutes, session?.fade.enabled, session?.binaural]);
  const commitBinaural = (patch: Partial<BinauralSettings>) => {
    if (!session) return;
    setBinaural((current) => current ? { ...current, ...patch } : { ...session.binaural, ...patch });
    updateSession(session.id, { binaural: patch });
  };
  const changeMinutes = (next: number) => {
    if (!session) return;
    setMinutes(next);
    updateSession(session.id, { durationMinutes: next, stages: session.stages.map((stage, index) => index === session.stages.length - 1 ? { ...stage, durationMinutes: Math.max(1, stage.durationMinutes + next - session.durationMinutes) } : stage) });
  };
  const close = () => { if (!isPlaying) stop(); router.back(); };
  if (!session || !binaural) {
    return <Screen>
      <View style={styles.header}><IconButton name="chevron-down" accessibilityLabel="Close player" onPress={close} /><Text style={[styles.nowPlaying, { color: theme.colors.muted }]}>Now playing</Text><View style={styles.stop} /></View>
      <Surface><H2>No active session</H2><Body muted>Start a saved session to use the player controls.</Body></Surface>
    </Screen>;
  }
  return <Screen>
    <View style={styles.header}><IconButton name="chevron-down" accessibilityLabel="Close player" onPress={close} /><Text style={[styles.nowPlaying, { color: theme.colors.muted }]}>Now playing</Text><IconButton name={session.favorite ? 'heart' : 'heart-outline'} accessibilityLabel="Toggle favorite" active={session.favorite} onPress={() => toggleFavorite(session.id)} /></View>
    <ThemeArtwork style={styles.hero} imageStyle={styles.heroImage}>
      <View style={styles.heroContent}><Text style={[styles.stage, { color: theme.colors.primary }]}>{session.stages[0]?.name}</Text><Text style={[styles.title, { color: theme.colors.text }]}>{session.title}</Text><Text style={[styles.subtitle, { color: theme.colors.muted }]}>{session.subtitle}</Text></View>
    </ThemeArtwork>
    {audioError ? <View style={[styles.error, { backgroundColor: `${theme.colors.danger}18` }]}><Ionicons name="alert-circle-outline" size={18} color={theme.colors.danger} /><Text style={[styles.errorText, { color: theme.colors.danger }]}>{audioError}</Text></View> : null}
    <View style={styles.sessionState}><View><Text style={[styles.ready, { color: theme.colors.text }]}>{isPlaying ? 'Session in progress' : 'Ready when you are'}</Text><Text style={[styles.duration, { color: theme.colors.muted }]}>{minutes} minute session</Text></View><View style={[styles.liveDot, { backgroundColor: isPlaying ? theme.colors.green : theme.colors.faint }]} /></View>
    <View style={styles.transport}><Pressable accessibilityRole="button" onPress={() => { stop(); router.back(); }} style={[styles.stop, { borderColor: theme.colors.border }]}><Ionicons name="stop" size={20} color={theme.colors.muted} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause' : 'Play'} onPress={togglePlayback} style={[styles.play, { backgroundColor: theme.colors.primary }]}><Ionicons name={isPlaying ? 'pause' : 'play'} size={34} color={theme.colors.background} /></Pressable><View style={styles.stop} /></View>

    <Surface><View style={styles.row}><View><H2>Session length</H2><Body muted>Settle in for {minutes} minutes</Body></View><Stepper value={minutes} onMinus={() => changeMinutes(Math.max(5, minutes - 5))} onPlus={() => changeMinutes(minutes + 5)} /></View></Surface>
    <Surface><View style={styles.row}><View><H2>Fade out</H2><Body muted>Ease into quiet over {session.fade.durationMinutes} minutes</Body></View><Switch value={fade} onValueChange={(enabled) => { setFade(enabled); updateSession(session.id, { fade: { enabled } }); }} trackColor={{ false: theme.colors.faint, true: theme.colors.primaryDeep }} thumbColor={fade ? theme.colors.primary : theme.colors.surfaceHigh} /></View></Surface>
    {session.ambientLayers.length > 0 ? <><Label>Ambient layer</Label><View style={styles.wrap}>{session.ambientLayers.map((layer) => <Chip key={layer.id} label={layer.name} selected={layer.enabled} onPress={() => updateActiveSessionAmbientLayer(layer.id, { enabled: !layer.enabled })} />)}</View></> : null}
    <Surface style={styles.controls}>
      <View><Label>Wave Type</Label><View style={styles.optionGrid}>{waveTypeOptions.map((option) => <Pressable key={option.value} onPress={() => commitBinaural(resolveToneStylePatch({ waveType: option.value }))} style={[styles.option, (binaural.waveType ?? 'sine') === option.value && styles.optionActive]}><Text style={[styles.optionLabel, (binaural.waveType ?? 'sine') === option.value && styles.optionLabelActive]}>{option.label}</Text><Text style={styles.optionNote}>{option.note}</Text></Pressable>)}</View></View>
      <View><Label>Pulse Shape</Label><View style={styles.optionGrid}>{pulseShapeOptions.map((option) => <Pressable key={option.value} onPress={() => commitBinaural(resolveToneStylePatch({ pulseShape: option.value }))} style={[styles.option, (binaural.pulseShape ?? 'breathing') === option.value && styles.optionActive]}><Text style={[styles.optionLabel, (binaural.pulseShape ?? 'breathing') === option.value && styles.optionLabelActive]}>{option.label}</Text><Text style={styles.optionNote}>{option.note}</Text></Pressable>)}</View></View>
      <Frequency label="Blend" value={binaural.blend ?? 0.35} min={0} max={1} step={0.01} format={(value) => value < 0.34 ? 'Clear' : value < 0.67 ? 'Soft' : 'Melted'} onChange={(blend) => commitBinaural(resolveToneStylePatch({ blend }))} />
      <Frequency label="Warmth" value={binaural.warmth ?? 0.45} min={0} max={1} step={0.01} format={(value) => value < 0.34 ? 'Bright' : value < 0.67 ? 'Warm' : 'Deep'} onChange={(warmth) => commitBinaural(resolveToneStylePatch({ warmth }))} />
    </Surface>
    <Surface><Pressable onPress={() => setAdvanced(!advanced)} style={styles.row}><View><H2>Tone controls</H2><Body muted>Base tone, beat, and volume</Body></View><Ionicons name={advanced ? 'chevron-up' : 'chevron-down'} size={20} color={theme.colors.muted} /></Pressable>{advanced ? <View style={styles.controls}><Frequency label="Base Tone" value={binaural.baseHz} min={50} max={1000} step={1} format={(value) => `${value.toFixed(0)} Hz`} onChange={(baseHz) => commitBinaural({ baseHz })} /><Frequency label="Beat Frequency" value={binaural.beatHz} min={0.5} max={40} step={0.1} format={(value) => `${value.toFixed(1)} Hz`} onChange={(beatHz) => commitBinaural({ beatHz })} /><Frequency label="Master volume" value={binaural.masterVolume} min={0} max={1} step={0.01} format={percent} onChange={(masterVolume) => commitBinaural({ masterVolume })} /></View> : null}</Surface>
    <Pressable onPress={() => router.push('/breathing')} style={[styles.breathing, { borderColor: theme.colors.divider }]}><Ionicons name="ellipse-outline" size={26} color={theme.colors.secondary} /><View style={{ flex: 1 }}><Text style={[styles.ready, { color: theme.colors.text }]}>Breathing sync</Text><Text style={[styles.duration, { color: theme.colors.muted }]}>Add a guided rhythm</Text></View><Ionicons name="chevron-forward" size={18} color={theme.colors.muted} /></Pressable>
  </Screen>;
}

const percent = (value: number) => `${Math.round(value * 100)}%`;
function Stepper({ value, onMinus, onPlus }: { value: number; onMinus: () => void; onPlus: () => void }) { const theme = useSomniTheme(); return <View style={[styles.stepper, { borderColor: theme.colors.border }]}><Pressable onPress={onMinus}><Ionicons name="remove" size={18} color={theme.colors.text} /></Pressable><Text style={[styles.stepValue, { color: theme.colors.text }]}>{value}</Text><Pressable onPress={onPlus}><Ionicons name="add" size={18} color={theme.colors.text} /></Pressable></View>; }
function Frequency({ label, value, min, max, step, format, onChange }: { label: string; value: number; min: number; max: number; step: number; format: (value: number) => string; onChange: (value: number) => void }) { const theme = useSomniTheme(); return <View><View style={styles.row}><Text style={[styles.freqLabel, { color: theme.colors.text }]}>{label}</Text><Text style={[styles.freqValue, { color: theme.colors.primary }]}>{format(value)}</Text></View><Slider accessibilityLabel={label} value={value} minimumValue={min} maximumValue={max} step={step} onValueChange={onChange} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.faint} thumbTintColor={theme.colors.text} /></View>; }

const styles = StyleSheet.create({ header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, nowPlaying: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' }, hero: { height: 300, borderRadius: 28, overflow: 'hidden' }, heroImage: { borderRadius: 28 }, heroContent: { flex: 1, justifyContent: 'flex-end', padding: spacing.lg }, stage: { fontSize: 11, fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase' }, title: { fontFamily: 'serif', fontSize: 38, marginTop: 6 }, subtitle: { fontSize: 13, marginTop: 4 }, error: { minHeight: 42, borderRadius: radii.sm, paddingHorizontal: spacing.md, flexDirection: 'row', gap: 8, alignItems: 'center' }, errorText: { fontSize: 12, flex: 1 }, sessionState: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, ready: { fontSize: 14, fontWeight: '700' }, duration: { fontSize: 11, marginTop: 4 }, liveDot: { width: 8, height: 8, borderRadius: 4 }, transport: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xl }, play: { width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center' }, stop: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, stepper: { flexDirection: 'row', gap: 13, alignItems: 'center', borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, height: 40 }, stepValue: { fontSize: 14, fontWeight: '700' }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, controls: { gap: spacing.md, marginTop: spacing.md }, optionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }, option: { width: '48%', minHeight: 58, borderRadius: radii.sm, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', paddingHorizontal: 12 }, optionActive: { borderColor: '#BEB7FF', backgroundColor: 'rgba(190,183,255,0.14)' }, optionLabel: { color: 'rgba(255,255,255,0.68)', fontSize: 13, fontWeight: '800' }, optionLabelActive: { color: '#FFFFFF' }, optionNote: { color: 'rgba(255,255,255,0.45)', fontSize: 10, marginTop: 3 }, freqLabel: { fontSize: 13 }, freqValue: { fontSize: 12, fontWeight: '700' }, breathing: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth } });
