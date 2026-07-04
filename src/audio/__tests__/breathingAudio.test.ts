import { shouldPlayBreathCue } from '../breathingAudio';

describe('shouldPlayBreathCue', () => {
  it('enables cues only for audio guidance modes', () => {
    expect(shouldPlayBreathCue('visual')).toBe(false);
    expect(shouldPlayBreathCue('audio')).toBe(true);
    expect(shouldPlayBreathCue('both')).toBe(true);
  });
});
