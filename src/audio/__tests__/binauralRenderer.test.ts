import { renderBinauralWav } from '../binauralRenderer';
import type { BinauralSettings } from '../../domain/types';

const settings: BinauralSettings = {
  baseHz: 180,
  beatHz: 3,
  stereoSeparation: 1,
  leftVolume: 0.8,
  rightVolume: 0.8,
  masterVolume: 0.8,
  organicMode: 'static',
  driftAmount: 0,
  driftSpeed: 0.25,
  randomization: 0,
};

function channelSamples(bytes: Uint8Array, channel: 0 | 1) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const samples: number[] = [];
  for (let offset = 44 + channel * 2; offset < bytes.length; offset += 4) samples.push(view.getInt16(offset, true));
  return samples;
}

function estimateFrequency(samples: number[], sampleRate: number) {
  let crossings = 0;
  for (let index = 1; index < samples.length; index += 1) if (samples[index - 1] <= 0 && samples[index] > 0) crossings += 1;
  return crossings / (samples.length / sampleRate);
}

describe('renderBinauralWav', () => {
  it('renders a valid 16-bit stereo PCM wave file', () => {
    const bytes = renderBinauralWav(settings, { durationSeconds: 1, sampleRate: 8000 });
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('RIFF');
    expect(new TextDecoder().decode(bytes.slice(8, 12))).toBe('WAVE');
    expect(view.getUint16(22, true)).toBe(2);
    expect(view.getUint32(24, true)).toBe(8000);
    expect(view.getUint16(34, true)).toBe(16);
    expect(bytes.length).toBe(44 + 8000 * 2 * 2);
  });

  it('renders the selected base frequency left and beat difference right', () => {
    const bytes = renderBinauralWav(settings, { durationSeconds: 4, sampleRate: 8000 });
    expect(estimateFrequency(channelSamples(bytes, 0), 8000)).toBeCloseTo(180, 0);
    expect(estimateFrequency(channelSamples(bytes, 1), 8000)).toBeCloseTo(183, 0);
  });

  it('renders organic drift deterministically without clipping', () => {
    const organic = { ...settings, organicMode: 'dream' as const, driftAmount: 0.8, driftSpeed: 0.7, randomization: 0.55 };
    const first = renderBinauralWav(organic, { durationSeconds: 2, sampleRate: 8000 });
    const second = renderBinauralWav(organic, { durationSeconds: 2, sampleRate: 8000 });
    expect(first).toEqual(second);
    const samples = [...channelSamples(first, 0), ...channelSamples(first, 1)];
    expect(Math.max(...samples)).toBeLessThanOrEqual(32767);
    expect(Math.min(...samples)).toBeGreaterThanOrEqual(-32768);
  });

  it('applies master volume to both channels', () => {
    const loud = renderBinauralWav({ ...settings, masterVolume: 1 }, { durationSeconds: 1, sampleRate: 8000 });
    const quiet = renderBinauralWav({ ...settings, masterVolume: 0.25 }, { durationSeconds: 1, sampleRate: 8000 });
    const loudPeak = Math.max(...channelSamples(loud, 0).map(Math.abs));
    const quietPeak = Math.max(...channelSamples(quiet, 0).map(Math.abs));
    expect(quietPeak / loudPeak).toBeCloseTo(0.25, 1);
  });

  it('renders distinct tone shapes for listener-facing wave types', () => {
    const sine = renderBinauralWav({ ...settings, waveType: 'sine' }, { durationSeconds: 1, sampleRate: 8000 });
    const square = renderBinauralWav({ ...settings, waveType: 'square' }, { durationSeconds: 1, sampleRate: 8000 });
    const triangle = renderBinauralWav({ ...settings, waveType: 'triangle' }, { durationSeconds: 1, sampleRate: 8000 });

    expect(channelSamples(square, 0).slice(100, 120)).not.toEqual(channelSamples(sine, 0).slice(100, 120));
    expect(channelSamples(triangle, 0).slice(100, 120)).not.toEqual(channelSamples(sine, 0).slice(100, 120));
  });

  it('applies pulse shape as an audible amplitude movement', () => {
    const steady = renderBinauralWav({ ...settings, pulseShape: 'steady' }, { durationSeconds: 4, sampleRate: 8000 });
    const breathing = renderBinauralWav({ ...settings, pulseShape: 'breathing' }, { durationSeconds: 4, sampleRate: 8000 });
    const steadySamples = channelSamples(steady, 0).map(Math.abs);
    const breathingSamples = channelSamples(breathing, 0).map(Math.abs);

    const firstSecondSteady = steadySamples.slice(0, 8000).reduce((sum, value) => sum + value, 0);
    const firstSecondBreathing = breathingSamples.slice(0, 8000).reduce((sum, value) => sum + value, 0);

    expect(firstSecondBreathing).not.toBeCloseTo(firstSecondSteady, -3);
  });
});
