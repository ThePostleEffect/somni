import {
  BEGIN_BREATHING_BUTTON_LABEL,
  BREATHING_EXERCISE_DESCRIPTION,
  BREATHING_GUIDANCE_OPTIONS,
  BREATHING_READY_PHASE,
  BREATHING_RHYTHM_OPTIONS,
  getBreathingAirflowCue,
  shouldRunBreathingExercise,
} from '../breathingExerciseContent';

describe('breathing exercise content', () => {
  it('does not run the breathing exercise before the user starts it', () => {
    expect(shouldRunBreathingExercise(false)).toBe(false);
    expect(shouldRunBreathingExercise(true)).toBe(true);
  });

  it('uses clear release copy before breathing begins', () => {
    expect(BEGIN_BREATHING_BUTTON_LABEL).toBe('Begin breathing');
    expect(BREATHING_READY_PHASE).toBe('Ready');
    expect(BREATHING_EXERCISE_DESCRIPTION).toContain('When you click the "Begin breathing" button');
    expect(BREATHING_EXERCISE_DESCRIPTION).toContain('prompted to breathe in and out');
    expect(BREATHING_EXERCISE_DESCRIPTION).toContain('prompted to hold your breath');
    expect(BREATHING_EXERCISE_DESCRIPTION).toContain('seated or resting position');
  });

  it('exposes only release-ready rhythm and guidance choices', () => {
    expect(BREATHING_RHYTHM_OPTIONS.map((option) => option.label)).toEqual(['Relaxation', 'Sleep', 'Box Breathing']);
    expect(BREATHING_GUIDANCE_OPTIONS.map((option) => option.label)).toEqual(['Visual only', 'Visual + audio']);
  });

  it('selects the correct airflow cue for breathing phases', () => {
    expect(getBreathingAirflowCue('Ready')).toBeNull();
    expect(getBreathingAirflowCue('Hold softly')).toBeNull();
    expect(getBreathingAirflowCue('Breathe in')).toEqual({ label: 'In through your nose' });
    expect(getBreathingAirflowCue('Breathe out')).toEqual({ label: 'Out from your mouth' });
  });
});
