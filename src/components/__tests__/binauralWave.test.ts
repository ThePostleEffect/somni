import { buildWavePath, buildWaveformFrame, getWaveformPhaseStep } from '../binauralWaveMath';

describe('buildWavePath', () => {
  it('changes geometry with beat frequency and animation phase', () => {
    const calm = buildWavePath({ width: 320, centerY: 80, amplitude: 30, cycles: 2, phase: 0 });
    const faster = buildWavePath({ width: 320, centerY: 80, amplitude: 30, cycles: 5, phase: 0 });
    const moving = buildWavePath({ width: 320, centerY: 80, amplitude: 30, cycles: 2, phase: 1 });
    expect(calm.startsWith('M 0 80')).toBe(true);
    expect(faster).not.toBe(calm);
    expect(moving).not.toBe(calm);
  });
});

describe('getWaveformPhaseStep', () => {
  it('keeps the waveform moving slowly while idle and faster while playing', () => {
    const idle = getWaveformPhaseStep({ beatHz: 6, isPlaying: false });
    const live = getWaveformPhaseStep({ beatHz: 6, isPlaying: true });

    expect(idle).toBeGreaterThan(0);
    expect(idle).toBeLessThan(live);
  });
});

describe('buildWaveformFrame', () => {
  it('builds layered signal paths for the waveform field', () => {
    const frame = buildWaveformFrame({ width: 340, height: 176, baseHz: 180, beatHz: 6, separation: 0.9, phase: 0.5, isPlaying: false });

    expect(frame.left).toContain('M 0');
    expect(frame.right).toContain('M 0');
    expect(frame.leftGlow).not.toBe(frame.left);
    expect(frame.rightGlow).not.toBe(frame.right);
    expect(frame.bands).toHaveLength(4);
    expect(frame.centerY).toBe(88);
  });
});
