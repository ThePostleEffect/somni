import { getBinauralSessionControlState, binauralReleaseControls, resolveToneStylePatch } from '../binauralControls';

describe('binaural release controls', () => {
  it('exposes listener-facing sound design controls instead of engineering controls', () => {
    const labels = binauralReleaseControls.map((control) => control.label);

    expect(labels).toEqual(['Base Tone', 'Beat Frequency', 'Wave Type', 'Pulse Shape', 'Blend', 'Warmth']);
    expect(labels).not.toContain('Left channel');
    expect(labels).not.toContain('Right channel');
    expect(labels).not.toContain('Drift amount');
    expect(labels).not.toContain('Drift speed');
  });

  it('maps pulse styles to real tone settings', () => {
    expect(resolveToneStylePatch({ pulseShape: 'breathing' })).toMatchObject({
      pulseShape: 'breathing',
      organicMode: 'gentle',
      driftAmount: 0.16,
      driftSpeed: 0.18,
      randomization: 0.08,
    });
    expect(resolveToneStylePatch({ pulseShape: 'flutter' })).toMatchObject({
      pulseShape: 'flutter',
      organicMode: 'dream',
      driftAmount: 0.42,
      driftSpeed: 0.75,
    });
  });

  it('marks session-only controls as next-session changes while previewing', () => {
    expect(getBinauralSessionControlState(true)).toEqual({
      disabled: true,
      note: 'Applies when you start a session.',
    });
    expect(getBinauralSessionControlState(false)).toEqual({
      disabled: false,
      note: undefined,
    });
  });
});
