import type { BinauralSettings } from '../domain/types';

export interface BinauralRenderOptions {
  durationSeconds?: number;
  sampleRate?: number;
}

const modeDepth = { static: 0, gentle: 0.3, natural: 0.62, dream: 1 } as const;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value));
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index));
}

function mix(left: number, right: number, amount: number) {
  return left * (1 - amount) + right * amount;
}

function pulseEnvelope(shape: BinauralSettings['pulseShape'], progress: number) {
  switch (shape ?? 'steady') {
    case 'breathing':
      return 0.68 + 0.32 * (0.5 - 0.5 * Math.cos(Math.PI * 2 * progress));
    case 'waves':
      return 0.72 + 0.22 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * progress * 2.2)) + 0.06 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * progress * 5.1));
    case 'flutter':
      return 0.64 + 0.2 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * progress * 6)) + 0.16 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * progress * 13));
    case 'steady':
    default:
      return 1;
  }
}

function toneSample(phase: number, settings: BinauralSettings) {
  const sine = Math.sin(phase);
  const blend = clamp(settings.blend ?? 0.35, 0, 1);
  const warmth = clamp(settings.warmth ?? 0.45, 0, 1);
  switch (settings.waveType ?? 'sine') {
    case 'triangle': {
      const triangle = (2 / Math.PI) * Math.asin(sine);
      return mix(triangle, sine, blend * 0.45 + warmth * 0.2);
    }
    case 'soft-square': {
      const softness = 1.8 + (1 - warmth) * 2.6;
      const shaped = Math.tanh(sine * softness);
      return mix(shaped, sine, blend * 0.55);
    }
    case 'square': {
      const square = sine >= 0 ? 1 : -1;
      const softened = mix(square, Math.tanh(sine * 3), warmth * 0.55);
      return mix(softened, sine, blend * 0.5);
    }
    case 'sine':
    default:
      return sine;
  }
}

export function renderBinauralWav(settings: BinauralSettings, options: BinauralRenderOptions = {}) {
  const durationSeconds = clamp(options.durationSeconds ?? 30, 1, 120);
  const sampleRate = Math.round(clamp(options.sampleRate ?? 22050, 8000, 48000));
  const frameCount = Math.round(durationSeconds * sampleRate);
  const bytes = new Uint8Array(44 + frameCount * 4);
  const view = new DataView(bytes.buffer);
  const baseHz = clamp(settings.baseHz, 50, Math.min(1000, sampleRate / 2 - 50));
  const beatHz = clamp(settings.beatHz, 0.5, 40) * clamp(settings.stereoSeparation, 0, 1);
  const driftDepth = Math.min(3.5, Math.max(0.12, settings.beatHz * 0.32)) * clamp(settings.driftAmount, 0, 1) * modeDepth[settings.organicMode];
  const primaryCycles = Math.max(1, Math.round(1 + clamp(settings.driftSpeed, 0, 1) * 3));
  const secondaryCycles = primaryCycles + 1;
  const randomMix = clamp(settings.randomization, 0, 1) * 0.38;
  const amplitude = 0.42;

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, bytes.length - 8, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, frameCount * 4, true);

  let leftPhase = 0;
  let rightPhase = 0;
  for (let frame = 0; frame < frameCount; frame += 1) {
    const progress = frame / frameCount;
    const primary = Math.sin(Math.PI * 2 * primaryCycles * progress);
    const secondary = Math.sin(Math.PI * 2 * secondaryCycles * progress + Math.PI * 0.37);
    const drift = driftDepth * ((1 - randomMix) * primary + randomMix * secondary);
    leftPhase += Math.PI * 2 * baseHz / sampleRate;
    rightPhase += Math.PI * 2 * (baseHz + beatHz + drift) / sampleRate;
    const master = clamp(settings.masterVolume, 0, 1) * pulseEnvelope(settings.pulseShape, progress);
    const left = clamp(toneSample(leftPhase, settings) * amplitude * master * clamp(settings.leftVolume, 0, 1), -1, 1);
    const right = clamp(toneSample(rightPhase, settings) * amplitude * master * clamp(settings.rightVolume, 0, 1), -1, 1);
    view.setInt16(44 + frame * 4, Math.round(left * 32767), true);
    view.setInt16(46 + frame * 4, Math.round(right * 32767), true);
  }
  return bytes;
}
