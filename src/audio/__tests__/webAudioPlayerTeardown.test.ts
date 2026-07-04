import type { AmbientLayer, BinauralSettings } from '../../domain/types';
import type { LayerLoopConfig } from '../SomniAudioEngine';

class FakeAudioParam {
  value = 0;
  setTargetAtTime = jest.fn((value: number) => {
    this.value = value;
  });
}

class FakeAudioNode {
  connect = jest.fn();
  disconnect = jest.fn();
}

class FakeOscillatorNode extends FakeAudioNode {
  type = 'sine';
  frequency = new FakeAudioParam();
  start = jest.fn();
  stop = jest.fn();
}

class FakeGainNode extends FakeAudioNode {
  gain = new FakeAudioParam();
}

class FakeFilterNode extends FakeAudioNode {
  type = 'lowpass';
  frequency = new FakeAudioParam();
  Q = new FakeAudioParam();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  currentTime = 0;
  destination = new FakeAudioNode();
  oscillators: FakeOscillatorNode[] = [];
  gains: FakeGainNode[] = [];
  filters: FakeFilterNode[] = [];
  mergers: FakeAudioNode[] = [];
  resume = jest.fn();

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  createOscillator() {
    const oscillator = new FakeOscillatorNode();
    this.oscillators.push(oscillator);
    return oscillator;
  }

  createGain() {
    const gain = new FakeGainNode();
    this.gains.push(gain);
    return gain;
  }

  createBiquadFilter() {
    const filter = new FakeFilterNode();
    this.filters.push(filter);
    return filter;
  }

  createChannelMerger() {
    const merger = new FakeAudioNode();
    this.mergers.push(merger);
    return merger;
  }
}

const binauralSettings: BinauralSettings = {
  baseHz: 180,
  beatHz: 4,
  stereoSeparation: 1,
  leftVolume: 0.8,
  rightVolume: 0.8,
  masterVolume: 1,
  organicMode: 'natural',
  driftAmount: 0.6,
  driftSpeed: 0.4,
  randomization: 0.2,
};

const spaceLayer: AmbientLayer = {
  id: 'space',
  name: 'Space Ambience',
  icon: 'sparkles',
  enabled: true,
  volume: 0.5,
  stereo: 'center',
  movement: false,
  fade: false,
};

const proceduralConfig: LayerLoopConfig = {
  loopMode: 'procedural',
  crossfadeSeconds: 0,
  durationSeconds: 180,
};

describe('web procedural audio player teardown', () => {
  beforeEach(() => {
    jest.resetModules();
    FakeAudioContext.instances = [];
    (globalThis as any).AudioContext = FakeAudioContext;
    delete (globalThis as any).webkitAudioContext;
  });

  afterEach(() => {
    jest.useRealTimers();
    delete (globalThis as any).AudioContext;
  });

  it('stops and disconnects binaural tone resources on remove and stays idempotent', () => {
    jest.useFakeTimers();
    const { createWebBinauralTonePlayer } = require('../webBinauralTonePlayer') as typeof import('../webBinauralTonePlayer');
    const player = createWebBinauralTonePlayer(binauralSettings);

    player.play();
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(jest.getTimerCount()).toBeGreaterThan(0);

    const context = FakeAudioContext.instances[0];
    expect(context.oscillators).toHaveLength(2);
    expect(context.gains).toHaveLength(3);
    expect(context.mergers).toHaveLength(1);

    player.remove?.();

    expect(context.oscillators.every((oscillator) => oscillator.stop.mock.calls.length === 1)).toBe(true);
    expect(context.oscillators.every((oscillator) => oscillator.disconnect.mock.calls.length === 1)).toBe(true);
    expect(context.gains.every((gain) => gain.disconnect.mock.calls.length === 1)).toBe(true);
    expect(context.mergers.every((merger) => merger.disconnect.mock.calls.length === 1)).toBe(true);
    expect(jest.getTimerCount()).toBe(0);

    expect(() => player.remove?.()).not.toThrow();
    expect(context.oscillators.every((oscillator) => oscillator.stop.mock.calls.length === 1)).toBe(true);
    expect(context.gains.every((gain) => gain.disconnect.mock.calls.length === 1)).toBe(true);
  });

  it('stops and disconnects procedural ambience resources on remove and stays idempotent', () => {
    const { createWebProceduralAmbientPlayer } = require('../webProceduralAmbientPlayer') as typeof import('../webProceduralAmbientPlayer');
    const player = createWebProceduralAmbientPlayer(spaceLayer, proceduralConfig);

    player?.play();
    expect(FakeAudioContext.instances).toHaveLength(1);

    const context = FakeAudioContext.instances[0];
    expect(context.oscillators).toHaveLength(4);
    expect(context.gains).toHaveLength(5);
    expect(context.filters).toHaveLength(1);

    player?.remove?.();

    expect(context.oscillators.every((oscillator) => oscillator.stop.mock.calls.length === 1)).toBe(true);
    expect(context.oscillators.every((oscillator) => oscillator.disconnect.mock.calls.length === 1)).toBe(true);
    expect(context.gains.every((gain) => gain.disconnect.mock.calls.length === 1)).toBe(true);
    expect(context.filters.every((filter) => filter.disconnect.mock.calls.length === 1)).toBe(true);

    expect(() => player?.remove?.()).not.toThrow();
    expect(context.oscillators.every((oscillator) => oscillator.stop.mock.calls.length === 1)).toBe(true);
    expect(context.gains.every((gain) => gain.disconnect.mock.calls.length === 1)).toBe(true);
  });
});
