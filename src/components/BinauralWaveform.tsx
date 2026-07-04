import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Rect, Stop } from 'react-native-svg';
import { useSomniTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';
import { buildWaveformFrame, getWaveformPhaseStep } from './binauralWaveMath';

export function BinauralWaveform({ baseHz, beatHz, separation, isPlaying }: { baseHz: number; beatHz: number; separation: number; isPlaying: boolean }) {
  const theme = useSomniTheme();
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setPhase((value) => (value + getWaveformPhaseStep({ beatHz, isPlaying })) % (Math.PI * 2)), isPlaying ? 50 : 90);
    return () => clearInterval(timer);
  }, [beatHz, isPlaying]);
  const frame = useMemo(() => buildWaveformFrame({ width: 340, height: 190, baseHz, beatHz, separation, phase, isPlaying }), [baseHz, beatHz, separation, phase, isPlaying]);
  return <View style={[styles.container, { backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }]}>
    <View style={styles.top}><View><Text style={[styles.eyebrow, { color: theme.colors.faint }]}>STEREO FIELD</Text><Text style={[styles.title, { color: theme.colors.text }]}>{isPlaying ? 'Live signal' : 'Signal drift'}</Text></View><View style={[styles.status, { borderColor: isPlaying ? theme.colors.green : theme.colors.border, backgroundColor: isPlaying ? `${theme.colors.green}14` : 'transparent' }]}><View style={[styles.statusDot, { backgroundColor: isPlaying ? theme.colors.green : theme.colors.primary }]} /><Text style={[styles.statusText, { color: theme.colors.muted }]}>{isPlaying ? 'PLAYING' : 'IDLE'}</Text></View></View>
    <View style={styles.visualWrap}>
      <Svg width="100%" height={204} viewBox="0 0 340 204">
        <Defs>
          <LinearGradient id="fieldBg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={theme.colors.primary} stopOpacity="0.18" /><Stop offset="0.52" stopColor={theme.colors.surfaceSoft} stopOpacity="0.02" /><Stop offset="1" stopColor={theme.colors.secondary} stopOpacity="0.16" /></LinearGradient>
          <LinearGradient id="left" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={theme.colors.secondary} stopOpacity="0.1" /><Stop offset="0.42" stopColor={theme.colors.secondary} stopOpacity="1" /><Stop offset="1" stopColor={theme.colors.secondary} stopOpacity="0.16" /></LinearGradient>
          <LinearGradient id="right" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={theme.colors.primary} stopOpacity="0.14" /><Stop offset="0.58" stopColor={theme.colors.primary} stopOpacity="1" /><Stop offset="1" stopColor={theme.colors.primary} stopOpacity="0.12" /></LinearGradient>
          <LinearGradient id="centerGlow" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={theme.colors.primary} stopOpacity="0" /><Stop offset="0.5" stopColor={theme.colors.primary} stopOpacity={isPlaying ? '0.3' : '0.18'} /><Stop offset="1" stopColor={theme.colors.secondary} stopOpacity="0" /></LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="340" height="204" rx="22" fill="url(#fieldBg)" />
        <Circle cx="170" cy="102" r={isPlaying ? 63 : 54} fill={theme.colors.primary} opacity={isPlaying ? 0.1 : 0.06} />
        <Circle cx="170" cy="102" r={isPlaying ? 38 : 32} fill={theme.colors.secondary} opacity={isPlaying ? 0.08 : 0.05} />
        {[38, 70, 134, 166].map((y) => <Line key={y} x1="16" y1={y} x2="324" y2={y} stroke={theme.colors.divider} strokeOpacity="0.45" strokeDasharray="2 12" />)}
        {frame.bands.map((band, index) => <Path key={index} d={band} fill="none" stroke={theme.colors.faint} strokeOpacity="0.16" strokeWidth={1} />)}
        <Line x1="20" y1={frame.centerY + 7} x2="320" y2={frame.centerY + 7} stroke="url(#centerGlow)" strokeWidth={isPlaying ? 3 : 2} />
        <Path d={frame.leftGlow} fill="none" stroke={theme.colors.secondary} strokeOpacity={isPlaying ? 0.24 : 0.15} strokeWidth={9} strokeLinecap="round" />
        <Path d={frame.rightGlow} fill="none" stroke={theme.colors.primary} strokeOpacity={isPlaying ? 0.24 : 0.15} strokeWidth={9} strokeLinecap="round" />
        <Path d={frame.left} fill="none" stroke="url(#left)" strokeWidth={3} strokeLinecap="round" />
        <Path d={frame.right} fill="none" stroke="url(#right)" strokeWidth={3} strokeLinecap="round" />
        <Circle cx="170" cy={frame.centerY + 7} r={isPlaying ? 5 : 4} fill={theme.colors.text} opacity={isPlaying ? 0.9 : 0.62} />
      </Svg>
      <View pointerEvents="none" style={[styles.centerBadge, { borderColor: theme.colors.border, backgroundColor: `${theme.colors.background}CC` }]}>
        <Text style={[styles.beat, { color: theme.colors.text }]}>{beatHz.toFixed(1)}</Text>
        <Text style={[styles.beatLabel, { color: theme.colors.muted }]}>Hz diff</Text>
      </View>
    </View>
    <View style={styles.readouts}><View><Text style={[styles.channel, { color: theme.colors.secondary }]}>LEFT</Text><Text style={[styles.frequency, { color: theme.colors.text }]}>{baseHz.toFixed(1)} Hz</Text></View><View style={styles.difference}><Text style={[styles.channel, { color: theme.colors.primary }]}>DRIFT</Text><Text style={[styles.frequency, { color: theme.colors.text }]}>{isPlaying ? 'Live' : 'Idle'}</Text></View><View style={{ alignItems: 'flex-end' }}><Text style={[styles.channel, { color: theme.colors.primary }]}>RIGHT</Text><Text style={[styles.frequency, { color: theme.colors.text }]}>{(baseHz + beatHz * separation).toFixed(1)} Hz</Text></View></View>
  </View>;
}

const styles = StyleSheet.create({ container: { borderRadius: radii.lg, borderWidth: 1, padding: spacing.md, overflow: 'hidden' }, top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, eyebrow: { fontSize: 9, letterSpacing: 1.4, fontWeight: '700' }, title: { fontSize: 16, fontWeight: '600', marginTop: 4 }, status: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 5 }, statusDot: { width: 6, height: 6, borderRadius: 3 }, statusText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.6 }, visualWrap: { marginTop: spacing.sm, minHeight: 204, justifyContent: 'center' }, centerBadge: { position: 'absolute', alignSelf: 'center', top: 68, minWidth: 82, minHeight: 62, borderRadius: radii.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, readouts: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: spacing.xs }, channel: { fontSize: 9, fontWeight: '800', letterSpacing: 1.2 }, frequency: { fontSize: 14, fontWeight: '600', marginTop: 3 }, difference: { alignItems: 'center' }, beat: { fontFamily: 'serif', fontSize: 29 }, beatLabel: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.7 } });
