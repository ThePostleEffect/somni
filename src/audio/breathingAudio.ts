export type BreathGuidance = 'visual' | 'audio' | 'both';

export function shouldPlayBreathCue(guidance: BreathGuidance) {
  return guidance === 'audio' || guidance === 'both';
}
