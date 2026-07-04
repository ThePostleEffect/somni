import type { BinauralSettings } from '../domain/types';
import type { AudioSourceRef, ManagedAudioPlayer } from './SomniAudioEngine';

const modeDepth = { static: 0, gentle: 0.3, natural: 0.62, dream: 1 } as const;
let sharedContext: any;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(maximum, value));
}

function getAudioContext() {
  if (sharedContext) return sharedContext;
  const scope = globalThis as any;
  const Context = scope.AudioContext ?? scope.webkitAudioContext;
  if (!Context) throw new Error('Web Audio is not available in this browser.');
  sharedContext = new Context();
  return sharedContext;
}

class WebBinauralTonePlayer implements ManagedAudioPlayer {
  loop = true;
  private settings: BinauralSettings;
  private outputVolume = 1;
  private playing = false;
  private context: any;
  private leftOscillator: any;
  private rightOscillator: any;
  private leftGain: any;
  private rightGain: any;
  private masterGain: any;
  private merger: any;
  private driftTimer: ReturnType<typeof setInterval> | null = null;
  private pulseTimer: ReturnType<typeof setInterval> | null = null;
  private startedAt = 0;

  constructor(settings: BinauralSettings) {
    this.settings = settings;
  }

  get volume() {
    return this.outputVolume;
  }

  set volume(value: number) {
    this.outputVolume = clamp(value, 0, 1);
    this.applyGains();
  }

  play() {
    this.context = getAudioContext();
    void this.context.resume?.();
    this.ensureNodes();
    this.playing = true;
    this.startedAt = Date.now() / 1000;
    this.applySettings();
    this.applyGains();
    this.startDrift();
    this.startPulse();
  }

  pause() {
    this.playing = false;
    this.applyGains();
    this.stopDrift();
    this.stopPulse();
  }

  remove() {
    this.playing = false;
    this.stopDrift();
    this.stopPulse();
    this.stopNode(this.leftOscillator);
    this.stopNode(this.rightOscillator);
    this.disconnectNode(this.leftOscillator);
    this.disconnectNode(this.rightOscillator);
    this.disconnectNode(this.leftGain);
    this.disconnectNode(this.rightGain);
    this.disconnectNode(this.merger);
    this.disconnectNode(this.masterGain);
    this.leftOscillator = undefined;
    this.rightOscillator = undefined;
    this.leftGain = undefined;
    this.rightGain = undefined;
    this.masterGain = undefined;
    this.merger = undefined;
    this.context = undefined;
  }

  replace(_source: AudioSourceRef) {
    return;
  }

  async seekTo() {
    return Promise.resolve();
  }

  updateTone(settings: BinauralSettings) {
    this.settings = settings;
    if (!this.context) return;
    this.applySettings();
    this.startDrift();
    this.startPulse();
  }

  private ensureNodes() {
    if (this.leftOscillator) return;
    const context = this.context;
    this.leftOscillator = context.createOscillator();
    this.rightOscillator = context.createOscillator();
    this.leftGain = context.createGain();
    this.rightGain = context.createGain();
    this.masterGain = context.createGain();
    this.merger = context.createChannelMerger(2);

    this.applyOscillatorShape(this.leftOscillator);
    this.applyOscillatorShape(this.rightOscillator);
    this.masterGain.gain.value = 0;
    this.leftOscillator.connect(this.leftGain);
    this.rightOscillator.connect(this.rightGain);
    this.leftGain.connect(this.merger, 0, 0);
    this.rightGain.connect(this.merger, 0, 1);
    this.merger.connect(this.masterGain);
    this.masterGain.connect(context.destination);
    this.leftOscillator.start();
    this.rightOscillator.start();
  }

  private stopNode(node: any) {
    try {
      node?.stop?.();
    } catch {
      // Oscillator stop can throw if a browser considers it already stopped.
    }
  }

  private disconnectNode(node: any) {
    try {
      node?.disconnect?.();
    } catch {
      // Disconnect is best-effort during rapid playback replacement.
    }
  }

  private applySettings() {
    if (!this.context || !this.leftOscillator) return;
    const now = this.context.currentTime;
    const baseHz = clamp(this.settings.baseHz, 50, 1000);
    this.applyOscillatorShape(this.leftOscillator);
    this.applyOscillatorShape(this.rightOscillator);
    this.leftOscillator.frequency.setTargetAtTime(baseHz, now, 0.035);
    this.applyRightFrequency();
    this.leftGain.gain.setTargetAtTime(clamp(this.settings.leftVolume, 0, 1), now, 0.035);
    this.rightGain.gain.setTargetAtTime(clamp(this.settings.rightVolume, 0, 1), now, 0.035);
    this.applyGains();
  }

  private applyRightFrequency() {
    if (!this.context || !this.rightOscillator) return;
    const beatHz = clamp(this.settings.beatHz, 0.5, 40) * clamp(this.settings.stereoSeparation, 0, 1);
    const rightHz = clamp(this.settings.baseHz, 50, 1000) + beatHz + this.driftOffset();
    this.rightOscillator.frequency.setTargetAtTime(rightHz, this.context.currentTime, 0.08);
  }

  private applyGains() {
    if (!this.context || !this.masterGain) return;
    const target = this.playing ? 0.42 * clamp(this.settings.masterVolume, 0, 1) * this.outputVolume * this.pulseEnvelope() : 0;
    this.masterGain.gain.setTargetAtTime(target, this.context.currentTime, 0.04);
  }

  private applyOscillatorShape(oscillator: any) {
    if (!oscillator) return;
    const waveType = this.settings.waveType ?? 'sine';
    if (waveType === 'soft-square' && this.context?.createPeriodicWave) {
      const warmth = clamp(this.settings.warmth ?? 0.45, 0, 1);
      const real = new Float32Array(8);
      const imag = new Float32Array(8);
      imag[1] = 1;
      imag[3] = 0.26 * (1 - warmth * 0.55);
      imag[5] = 0.14 * (1 - warmth * 0.75);
      imag[7] = 0.08 * (1 - warmth * 0.9);
      oscillator.setPeriodicWave(this.context.createPeriodicWave(real, imag, { disableNormalization: false }));
      return;
    }
    oscillator.type = waveType === 'soft-square' ? 'square' : waveType;
  }

  private pulseEnvelope() {
    const shape = this.settings.pulseShape ?? 'steady';
    if (shape === 'steady') return 1;
    const seconds = Date.now() / 1000 - this.startedAt;
    const progress = seconds / (shape === 'breathing' ? 6 : shape === 'waves' ? 4.5 : 2.5);
    if (shape === 'breathing') return 0.68 + 0.32 * (0.5 - 0.5 * Math.cos(Math.PI * 2 * progress));
    if (shape === 'waves') return 0.72 + 0.22 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * progress * 2.2)) + 0.06 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * progress * 5.1));
    return 0.64 + 0.2 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * progress * 6)) + 0.16 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * progress * 13));
  }

  private driftOffset() {
    const depth = Math.min(3.5, Math.max(0.12, this.settings.beatHz * 0.32)) * clamp(this.settings.driftAmount, 0, 1) * modeDepth[this.settings.organicMode];
    if (!depth) return 0;
    const seconds = Date.now() / 1000;
    const speed = 0.03 + clamp(this.settings.driftSpeed, 0, 1) * 0.12;
    const randomMix = clamp(this.settings.randomization, 0, 1) * 0.38;
    const primary = Math.sin(Math.PI * 2 * speed * seconds);
    const secondary = Math.sin(Math.PI * 2 * speed * 1.7 * seconds + Math.PI * 0.37);
    return depth * ((1 - randomMix) * primary + randomMix * secondary);
  }

  private startDrift() {
    this.stopDrift();
    if (!this.playing || modeDepth[this.settings.organicMode] === 0 || this.settings.driftAmount <= 0) return;
    this.driftTimer = setInterval(() => this.applyRightFrequency(), 100);
  }

  private startPulse() {
    this.stopPulse();
    if (!this.playing || (this.settings.pulseShape ?? 'steady') === 'steady') return;
    this.pulseTimer = setInterval(() => this.applyGains(), 80);
  }

  private stopDrift() {
    if (!this.driftTimer) return;
    clearInterval(this.driftTimer);
    this.driftTimer = null;
  }

  private stopPulse() {
    if (!this.pulseTimer) return;
    clearInterval(this.pulseTimer);
    this.pulseTimer = null;
  }
}

export function createWebBinauralTonePlayer(settings: BinauralSettings): ManagedAudioPlayer {
  return new WebBinauralTonePlayer(settings);
}
