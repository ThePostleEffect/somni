export const BREATHING_READY_PHASE = 'Ready';
export const BEGIN_BREATHING_BUTTON_LABEL = 'Begin breathing';

export const BREATHING_RHYTHM_OPTIONS = [
  { id: 'Relaxation', label: 'Relaxation' },
  { id: 'Sleep', label: 'Sleep' },
  { id: 'Box Breathing', label: 'Box Breathing' },
] as const;

export const BREATHING_GUIDANCE_OPTIONS = [
  { id: 'visual', label: 'Visual only' },
  { id: 'both', label: 'Visual + audio' },
] as const;

export const BREATHING_EXERCISE_DESCRIPTION =
  'When you click the "Begin breathing" button, you will be prompted to breathe in and out for lengths of time. You will also be prompted to hold your breath at times. Please be in a seated or resting position before beginning this exercise.';

export function shouldRunBreathingExercise(hasStarted: boolean) {
  return hasStarted;
}

export function getBreathingAirflowCue(phase: string) {
  if (phase === 'Breathe in') return { label: 'In through your nose' };
  if (phase === 'Breathe out') return { label: 'Out from your mouth' };
  return null;
}
