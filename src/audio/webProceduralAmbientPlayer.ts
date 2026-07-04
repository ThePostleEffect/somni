import type { AmbientLayer } from '../domain/types';
import type { AudioSourceRef, LayerLoopConfig, ManagedAudioPlayer } from './SomniAudioEngine';

let sharedContext: any;

function clamp(value: number, minimum = 0, maximum = 1) {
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

class WebSpaceAmbiencePlayer implements ManagedAudioPlayer {
  loop = false;
  duration = Number.POSITIVE_INFINITY;
  private outputVolume = 1;
  private playing = false;
  private context: any;
  private masterGain: any;
  private droneA: { oscillator: any; gain: any } | undefined;
  private droneB: { oscillator: any; gain: any } | undefined;
  private subDrone: { oscillator: any; gain: any } | undefined;
  private filter: any;
  private lfo: any;
  private lfoGain: any;

  get volume() {
    return this.outputVolume;
  }

  set volume(value: number) {
    this.outputVolume = clamp(value);
    this.applyGain();
  }

  play() {
    this.context = getAudioContext();
    void this.context.resume?.();
    this.ensureNodes();
    this.playing = true;
    this.applyGain();
  }

  pause() {
    this.playing = false;
    this.applyGain();
  }

  remove() {
    this.playing = false;
    this.stopDrone(this.droneA);
    this.stopDrone(this.droneB);
    this.stopDrone(this.subDrone);
    this.stopNode(this.lfo);
    this.disconnectNode(this.lfo);
    this.disconnectNode(this.lfoGain);
    this.disconnectNode(this.filter);
    this.disconnectNode(this.masterGain);
    this.droneA = undefined;
    this.droneB = undefined;
    this.subDrone = undefined;
    this.lfo = undefined;
    this.lfoGain = undefined;
    this.filter = undefined;
    this.masterGain = undefined;
    this.context = undefined;
  }

  replace(_source: AudioSourceRef) {
    return;
  }

  async seekTo() {
    return Promise.resolve();
  }

  private ensureNodes() {
    if (this.masterGain) return;
    const context = this.context;
    this.masterGain = context.createGain();
    this.masterGain.gain.value = 0;

    this.filter = context.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 420;
    this.filter.Q.value = 0.6;

    this.lfo = context.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.value = 0.018;
    this.lfoGain = context.createGain();
    this.lfoGain.gain.value = 0.08;
    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.masterGain.gain);

    this.droneA = this.createDrone(54, 'sine', 0.22);
    this.droneB = this.createDrone(81, 'triangle', 0.11);
    this.subDrone = this.createDrone(40.5, 'sine', 0.12);

    this.droneA.gain.connect(this.filter);
    this.droneB.gain.connect(this.filter);
    this.subDrone.gain.connect(this.filter);
    this.filter.connect(this.masterGain);
    this.masterGain.connect(context.destination);

    this.droneA.oscillator.start();
    this.droneB.oscillator.start();
    this.subDrone.oscillator.start();
    this.lfo.start();
  }

  private createDrone(frequency: number, type: OscillatorType, gainValue: number) {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.value = gainValue;
    oscillator.connect(gain);
    return { oscillator, gain };
  }

  private stopDrone(drone: { oscillator: any; gain: any } | undefined) {
    this.stopNode(drone?.oscillator);
    this.disconnectNode(drone?.oscillator);
    this.disconnectNode(drone?.gain);
  }

  private stopNode(node: any) {
    try {
      node?.stop?.();
    } catch {
      // Oscillator stop can throw if cleanup races with prior disposal.
    }
  }

  private disconnectNode(node: any) {
    try {
      node?.disconnect?.();
    } catch {
      // Disconnect is best-effort during rapid playback replacement.
    }
  }

  private applyGain() {
    if (!this.context || !this.masterGain) return;
    const target = this.playing ? this.outputVolume * 0.46 : 0;
    this.masterGain.gain.setTargetAtTime(target, this.context.currentTime, 0.12);
  }
}

export function createWebProceduralAmbientPlayer(layer: AmbientLayer, config: LayerLoopConfig): ManagedAudioPlayer | undefined {
  if (layer.id !== 'space' || config.loopMode !== 'procedural') return undefined;
  return new WebSpaceAmbiencePlayer();
}
