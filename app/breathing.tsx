import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { shouldPlayBreathCue, type BreathGuidance } from '../src/audio/breathingAudio';
import { BEGIN_BREATHING_BUTTON_LABEL, BREATHING_EXERCISE_DESCRIPTION, BREATHING_GUIDANCE_OPTIONS, BREATHING_READY_PHASE, BREATHING_RHYTHM_OPTIONS, getBreathingAirflowCue, shouldRunBreathingExercise } from '../src/components/breathingExerciseContent';
import { Body, Chip, IconButton, Label, PrimaryButton, Screen, Surface } from '../src/components/ui';
import { useSomniTheme } from '../src/theme/ThemeProvider';
import { spacing, radii } from '../src/theme/tokens';

const presets = { Relaxation: [4, 0, 6, 0], Sleep: [4, 0, 8, 0], 'Box Breathing': [4, 4, 4, 4] } as const;

export default function BreathingScreen() {
  const router = useRouter();
  const theme = useSomniTheme();
  const scale = useRef(new Animated.Value(0.72)).current;
  const [preset, setPreset] = useState<keyof typeof presets>('Sleep');
  const [guidance, setGuidance] = useState<BreathGuidance>('both');
  const [phase, setPhase] = useState(BREATHING_READY_PHASE);
  const [hasStarted, setHasStarted] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const cue = useAudioPlayer(require('../assets/audio/breath-cue.m4a'));
  const [inhale, holdIn, exhale, holdOut] = presets[preset];
  const airflowCue = getBreathingAirflowCue(phase);
  useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion); }, []);
  useEffect(() => {
    if (!shouldRunBreathingExercise(hasStarted)) {
      setPhase(BREATHING_READY_PHASE);
      scale.setValue(0.72);
      return;
    }
    let mounted = true;
    const native = Platform.OS !== 'web';
    const animate = () => {
      if (!mounted) return;
      setPhase('Breathe in');
      const inhaleAnimation = reduceMotion ? Animated.delay(inhale * 1000) : Animated.timing(scale, { toValue: 1.15, duration: inhale * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
      inhaleAnimation.start(() => { setPhase(holdIn ? 'Hold softly' : 'Breathe out'); setTimeout(() => { if (!mounted) return; setPhase('Breathe out'); const exhaleAnimation = reduceMotion ? Animated.delay(exhale * 1000) : Animated.timing(scale, { toValue: 0.72, duration: exhale * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }); exhaleAnimation.start(() => setTimeout(animate, holdOut * 1000)); }, holdIn * 1000); });
    };
    animate();
    return () => { mounted = false; scale.stopAnimation(); };
  }, [hasStarted, preset, scale, inhale, holdIn, exhale, holdOut, reduceMotion]);
  useEffect(() => { if (hasStarted && shouldPlayBreathCue(guidance) && (phase === 'Breathe in' || phase === 'Breathe out')) { void cue.seekTo(0); cue.play(); } }, [cue, guidance, hasStarted, phase]);
  return <Screen style={styles.screen}>
    <View style={styles.header}><IconButton name="chevron-down" accessibilityLabel="Close breathing" onPress={() => router.back()} /><Label>Breathing sync</Label><View style={{ width: 44 }} /></View>
    <Surface style={styles.intro}><View style={styles.introIcon}><Ionicons name="leaf-outline" size={22} color={theme.colors.primary} /></View><View style={styles.introCopy}><Text style={[styles.introTitle, { color: theme.colors.text }]}>Two-minute breathing reset</Text><Body muted>{BREATHING_EXERCISE_DESCRIPTION}</Body></View></Surface>
    <View style={styles.orbArea}><Animated.View style={{ transform: [{ scale }] }}><LinearGradient colors={theme.gradients.orb} style={[styles.ring3, { boxShadow: `0 0 30px ${theme.colors.primary}66` }]}><View style={[styles.ring2, { borderColor: theme.colors.border, backgroundColor: `${theme.colors.background}25` }]}><View style={[styles.orb, { backgroundColor: `${theme.colors.background}66` }]}><Text style={[styles.phase, { color: theme.colors.text }]}>{phase}</Text><Text style={[styles.seconds, { color: theme.colors.muted }]}>{hasStarted ? `${phase === 'Breathe in' ? inhale : exhale} sec` : 'Begin when ready'}</Text></View></View></LinearGradient></Animated.View>{airflowCue ? <BreathingAirflowCue label={airflowCue.label} color={theme.colors.primary} /> : null}</View>
    <Text style={[styles.prompt, { color: theme.colors.muted }]}>{hasStarted ? 'Let the orb set the pace. Keep every breath comfortable.' : 'Choose a rhythm, then begin when you are settled.'}</Text>
    <View style={styles.controls}><Label>Rhythm</Label><View style={styles.wrap}>{BREATHING_RHYTHM_OPTIONS.map((item) => <Chip key={item.id} label={item.label} selected={preset === item.id} onPress={() => setPreset(item.id)} />)}</View><Label>Guidance</Label><View style={styles.wrap}>{BREATHING_GUIDANCE_OPTIONS.map((item) => <Chip key={item.id} label={item.label} selected={guidance === item.id} onPress={() => setGuidance(item.id)} />)}</View>{hasStarted ? <Pressable style={[styles.finish, { backgroundColor: theme.colors.primary }]} onPress={() => router.back()}><Ionicons name="moon" size={20} color={theme.colors.background} /><Text style={[styles.finishText, { color: theme.colors.background }]}>Return to session</Text></Pressable> : <PrimaryButton icon="play" onPress={() => setHasStarted(true)}>{BEGIN_BREATHING_BUTTON_LABEL}</PrimaryButton>}</View>
  </Screen>;
}

function BreathingAirflowCue({ label, color }: { label: string; color: string }) {
  return <View accessibilityRole="text" style={styles.airflowCue}><Text style={[styles.airflowText, { color }]}>{label}</Text></View>;
}

const styles = StyleSheet.create({ screen: { flex: 1 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, intro: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }, introIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' }, introCopy: { flex: 1, gap: 6 }, introTitle: { fontSize: 16, fontWeight: '800' }, orbArea: { minHeight: 270, alignItems: 'center', justifyContent: 'center' }, ring3: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center' }, ring2: { width: 180, height: 180, borderRadius: 90, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, orb: { width: 138, height: 138, borderRadius: 69, alignItems: 'center', justifyContent: 'center' }, airflowCue: { position: 'absolute', right: 0, top: 106, maxWidth: 110, minHeight: 44, borderRadius: radii.pill, paddingHorizontal: 13, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' }, airflowText: { fontSize: 12, lineHeight: 16, fontWeight: '900', textAlign: 'center' }, phase: { fontSize: 18, fontWeight: '700' }, seconds: { fontSize: 12, marginTop: 5 }, prompt: { textAlign: 'center', lineHeight: 20, paddingHorizontal: spacing.xl }, controls: { gap: spacing.md, paddingBottom: spacing.lg }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, finish: { height: 56, borderRadius: radii.pill, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm }, finishText: { fontWeight: '800' } });
