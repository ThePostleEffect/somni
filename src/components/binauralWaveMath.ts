export interface WavePathOptions {
  width: number;
  centerY: number;
  amplitude: number;
  cycles: number;
  phase: number;
}

export function buildWavePath({ width, centerY, amplitude, cycles, phase }: WavePathOptions) {
  const points = 72;
  const commands: string[] = [];
  for (let index = 0; index <= points; index += 1) {
    const x = width * index / points;
    const y = centerY + Math.sin(index / points * Math.PI * 2 * cycles + phase) * amplitude;
    commands.push(`${index === 0 ? 'M' : 'L'} ${Number(x.toFixed(2))} ${Number(y.toFixed(2))}`);
  }
  return commands.join(' ');
}

export function getWaveformPhaseStep({ beatHz, isPlaying }: { beatHz: number; isPlaying: boolean }) {
  const normalizedBeat = Math.min(Math.max(beatHz, 0.5), 40);
  return isPlaying ? 0.15 + normalizedBeat * 0.005 : 0.025 + normalizedBeat * 0.0012;
}

export interface WaveformFrameOptions {
  width: number;
  height: number;
  baseHz: number;
  beatHz: number;
  separation: number;
  phase: number;
  isPlaying: boolean;
}

export function buildWaveformFrame({ width, height, baseHz, beatHz, separation, phase, isPlaying }: WaveformFrameOptions) {
  const centerY = height / 2;
  const normalizedBeat = Math.min(Math.max(beatHz, 0.5), 40);
  const energy = isPlaying ? 1 : 0.72;
  const cycles = 1.75 + normalizedBeat / 12;
  const baseAmplitude = 22 + Math.min(baseHz, 1000) / 80;
  const amplitude = Math.min(39, baseAmplitude * energy);
  const rightCycles = cycles + Math.max(0, Math.min(1, separation)) * 0.54;
  const bands = [-42, -18, 18, 42].map((offset) => buildWavePath({
    width,
    centerY: centerY + offset,
    amplitude: Math.max(3, amplitude * 0.11),
    cycles: cycles * 0.55,
    phase: phase * 0.45 + offset / 30,
  }));

  return {
    centerY,
    bands,
    left: buildWavePath({ width, centerY: centerY - 6, amplitude, cycles, phase }),
    right: buildWavePath({ width, centerY: centerY + 6, amplitude, cycles: rightCycles, phase: phase + 0.78 }),
    leftGlow: buildWavePath({ width, centerY: centerY - 6, amplitude: amplitude + 7, cycles: cycles * 0.98, phase: phase - 0.18 }),
    rightGlow: buildWavePath({ width, centerY: centerY + 6, amplitude: amplitude + 7, cycles: rightCycles * 0.98, phase: phase + 0.6 }),
  };
}
