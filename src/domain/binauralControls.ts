import type { BinauralPulseShape, BinauralSettings, BinauralWaveType } from './types';

export const binauralReleaseControls = [
  { id: 'base-tone', label: 'Base Tone' },
  { id: 'beat-frequency', label: 'Beat Frequency' },
  { id: 'wave-type', label: 'Wave Type' },
  { id: 'pulse-shape', label: 'Pulse Shape' },
  { id: 'blend', label: 'Blend' },
  { id: 'warmth', label: 'Warmth' },
] as const;

export const BINAURAL_PREVIEW_SESSION_CONTROL_NOTE = 'Applies when you start a session.';

export function getBinauralSessionControlState(isPreviewing: boolean) {
  return {
    disabled: isPreviewing,
    note: isPreviewing ? BINAURAL_PREVIEW_SESSION_CONTROL_NOTE : undefined,
  };
}

export const waveTypeOptions: Array<{ value: BinauralWaveType; label: string; note: string }> = [
  { value: 'sine', label: 'Sine', note: 'Smooth' },
  { value: 'triangle', label: 'Triangle', note: 'Textured' },
  { value: 'soft-square', label: 'Soft Square', note: 'Rounded pulse' },
  { value: 'square', label: 'Square', note: 'Box tone' },
];

export const pulseShapeOptions: Array<{ value: BinauralPulseShape; label: string; note: string }> = [
  { value: 'steady', label: 'Steady', note: 'Even tone' },
  { value: 'breathing', label: 'Breathing', note: 'Slow swell' },
  { value: 'waves', label: 'Waves', note: 'Rolling motion' },
  { value: 'flutter', label: 'Flutter', note: 'More active' },
];

const pulsePatches: Record<BinauralPulseShape, Partial<BinauralSettings>> = {
  steady: { pulseShape: 'steady', organicMode: 'static', driftAmount: 0, driftSpeed: 0, randomization: 0 },
  breathing: { pulseShape: 'breathing', organicMode: 'gentle', driftAmount: 0.16, driftSpeed: 0.18, randomization: 0.08 },
  waves: { pulseShape: 'waves', organicMode: 'natural', driftAmount: 0.28, driftSpeed: 0.38, randomization: 0.18 },
  flutter: { pulseShape: 'flutter', organicMode: 'dream', driftAmount: 0.42, driftSpeed: 0.75, randomization: 0.3 },
};

export function resolveToneStylePatch(patch: Partial<Pick<BinauralSettings, 'pulseShape' | 'waveType' | 'blend' | 'warmth'>>) {
  return patch.pulseShape ? { ...patch, ...pulsePatches[patch.pulseShape] } : patch;
}
