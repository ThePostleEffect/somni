import { createSomniAudioEngine, type AudioSourceRef, type ManagedAudioPlayer } from '../SomniAudioEngine';
import { simplePresets } from '../../data/presets';

class FakePlayer implements ManagedAudioPlayer {
  loop = false;
  volume = 1;
  playCalls = 0;
  pauseCalls = 0;
  replacedWith: AudioSourceRef[] = [];
  play() { this.playCalls += 1; }
  pause() { this.pauseCalls += 1; }
  replace(source: AudioSourceRef) { this.replacedWith.push(source); }
  async seekTo() { return Promise.resolve(); }
}

describe('SomniAudioEngine', () => {
  it('starts a looping tone and each enabled ambient layer', async () => {
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: () => 101,
      resolveLayerSource: (layer) => layer.id === 'rain' ? 201 : 202,
    });
    const session = { ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: ['rain', 'brown-noise'].includes(layer.id), volume: layer.id === 'rain' ? 0.6 : 0.25, fade: false })) };

    await engine.play(session);

    expect(players).toHaveLength(3);
    expect(players.every((player) => player.loop && player.playCalls === 1)).toBe(true);
    expect(players.map((player) => player.volume)).toEqual([1, 0.6, 0.25]);
    await engine.stop();
  });

  it('pauses every active player', async () => {
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: () => 101,
      resolveLayerSource: () => 201,
    });
    await engine.play(simplePresets[0]);

    await engine.pause();

    expect(players.every((player) => player.pauseCalls === 1)).toBe(true);
    await engine.stop();
  });

  it('fades every active player down before pausing it', async () => {
    jest.useFakeTimers();
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: () => 101,
      resolveLayerSource: () => 201,
    });
    await engine.play(simplePresets[0]);

    const fade = engine.fadeOut(1000);

    expect(players.every((player) => player.pauseCalls === 0)).toBe(true);
    jest.advanceTimersByTime(500);
    expect(players.every((player) => player.volume < 1)).toBe(true);
    jest.advanceTimersByTime(500);
    await fade;
    expect(players.every((player) => player.volume === 0 && player.pauseCalls === 1)).toBe(true);
    await engine.stop();
    jest.useRealTimers();
  });

  it('passes the complete binaural settings to the tone renderer', async () => {
    let receivedBaseHz = 0;
    const engine = createSomniAudioEngine({
      createPlayer: () => new FakePlayer(),
      resolveToneSource: (binaural) => { receivedBaseHz = binaural.baseHz; return 101; },
      resolveLayerSource: () => 201,
    });

    await engine.play({ ...simplePresets[0], binaural: { ...simplePresets[0].binaural, baseHz: 432, beatHz: 7.5, organicMode: 'natural' } });

    expect(receivedBaseHz).toBe(432);
    await engine.stop();
  });

  it('renders journey stage frequencies on their timeline boundaries', async () => {
    jest.useFakeTimers();
    const renderedBeats: number[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => new FakePlayer(),
      resolveToneSource: (binaural) => { renderedBeats.push(binaural.beatHz); return binaural.beatHz; },
      resolveLayerSource: () => 201,
    });
    const journey = { ...simplePresets[0], mode: 'journey' as const, stages: [{ id: 'alpha', name: 'Calm', durationMinutes: 0.01, beatHz: 10 }, { id: 'theta', name: 'Drift', durationMinutes: 0.01, beatHz: 6 }, { id: 'delta', name: 'Sleep', durationMinutes: 0.01, beatHz: 2 }] };

    await engine.play(journey);
    expect(renderedBeats).toEqual([10]);
    jest.advanceTimersByTime(600);
    expect(renderedBeats).toEqual([10, 6]);
    jest.advanceTimersByTime(600);
    expect(renderedBeats).toEqual([10, 6, 2]);
    await engine.stop();
    jest.useRealTimers();
  });

  it('passes stereo and movement metadata to the layer source resolver', async () => {
    let received = '';
    const engine = createSomniAudioEngine({
      createPlayer: () => new FakePlayer(),
      resolveToneSource: () => 101,
      resolveLayerSource: (layer) => { received = `${layer.stereo}:${layer.movement}`; return 201; },
    });
    const session = { ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', stereo: 'left' as const, movement: true })) };

    await engine.play(session);

    expect(received).toBe('left:true');
    await engine.stop();
  });

  it('fades an enabled ambient layer in smoothly', async () => {
    jest.useFakeTimers();
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({ createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; }, resolveToneSource: () => 101, resolveLayerSource: () => 201 });
    const session = { ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume: 0.6, fade: true })) };

    await engine.play(session);
    expect(players[1].volume).toBe(0);
    jest.advanceTimersByTime(2000);
    expect(players[1].volume).toBeCloseTo(0.6);
    await engine.stop();
    jest.useRealTimers();
  });

  it('skips tone playback when binauralEnabled is false', async () => {
    const players: FakePlayer[] = [];
    const toneResolver = jest.fn(() => 101);
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: toneResolver,
      resolveLayerSource: () => 201,
      resolveImportedSource: () => 'file:///custom.m4a',
    });

    await engine.play({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' })),
    });

    expect(toneResolver).not.toHaveBeenCalled();
    expect(players).toHaveLength(1);
    expect(players[0].loop).toBe(true);
    await engine.stop();
  });

  it('plays imported sources through stable imported layer keys', async () => {
    const sources: AudioSourceRef[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: (source) => { sources.push(source); return new FakePlayer(); },
      resolveToneSource: () => 101,
      resolveLayerSource: () => 201,
      resolveImportedSource: (layer) => `asset:${layer.assetId}`,
    });

    await engine.play({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })),
      importedLayers: [{
        id: 'imported-1',
        assetId: 'asset-1',
        name: 'Soft piano',
        enabled: true,
        volume: 0.4,
        stereo: 'right',
        movement: false,
        fade: false,
        loop: false,
        sourceType: 'imported',
      }],
    });

    expect(sources).toEqual(['asset:asset-1']);
    await engine.stop();
  });

  it('pauses sources that are removed during live edits', async () => {
    jest.useFakeTimers();
    const players: Record<string, FakePlayer> = {};
    let currentSource = '';
    const engine = createSomniAudioEngine({
      createPlayer: (source) => {
        const player = new FakePlayer();
        players[String(source)] = player;
        currentSource = String(source);
        return player;
      },
      resolveToneSource: () => 101,
      resolveLayerSource: (layer) => layer.id,
      resolveImportedSource: (layer) => layer.assetId,
    });

    await engine.play({ ...simplePresets[0], binauralEnabled: false, ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' })) });
    expect(currentSource).toBe('rain');

    await engine.play({ ...simplePresets[0], binauralEnabled: false, ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })) });
    jest.advanceTimersByTime(250);
    expect(players.rain.pauseCalls).toBe(1);
    await engine.stop();
    jest.useRealTimers();
  });

  it('ramps retained ambient layer volume without replacing or restarting the source', async () => {
    jest.useFakeTimers();
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: () => 101,
      resolveLayerSource: () => 201,
    });
    const withRain = (volume: number) => ({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume, fade: true })),
    });

    await engine.play(withRain(0.35));
    jest.advanceTimersByTime(2000);
    expect(players[0].volume).toBeCloseTo(0.35);

    await engine.play(withRain(0.8));

    expect(players).toHaveLength(1);
    expect(players[0].replacedWith).toEqual([]);
    expect(players[0].playCalls).toBe(1);
    expect(players[0].volume).toBeCloseTo(0.35);
    jest.advanceTimersByTime(250);
    expect(players[0].volume).toBeCloseTo(0.8);
    await engine.stop();
    jest.useRealTimers();
  });

  it('fades removed ambient layers down before pausing them', async () => {
    jest.useFakeTimers();
    const players: Record<string, FakePlayer> = {};
    const engine = createSomniAudioEngine({
      createPlayer: (source) => {
        const player = new FakePlayer();
        players[String(source)] = player;
        return player;
      },
      resolveToneSource: () => 101,
      resolveLayerSource: (layer) => layer.id,
    });

    await engine.play({ ...simplePresets[0], binauralEnabled: false, ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume: 0.6, fade: false })) });
    await engine.play({ ...simplePresets[0], binauralEnabled: false, ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false, fade: false })) });

    expect(players.rain.pauseCalls).toBe(0);
    expect(players.rain.volume).toBeCloseTo(0.6);
    jest.advanceTimersByTime(250);
    expect(players.rain.volume).toBeCloseTo(0);
    expect(players.rain.pauseCalls).toBe(1);
    await engine.stop();
    jest.useRealTimers();
  });

  it('crossfades binaural tone changes instead of replacing the active tone source', async () => {
    jest.useFakeTimers();
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: (binaural) => `tone-${binaural.beatHz}`,
      resolveLayerSource: () => 201,
    });

    await engine.play({ ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })) });
    await engine.play({ ...simplePresets[0], binaural: { ...simplePresets[0].binaural, beatHz: 7 }, ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })) });

    expect(players).toHaveLength(2);
    expect(players[0].replacedWith).toEqual([]);
    expect(players[0].volume).toBe(1);
    expect(players[1].volume).toBe(0);
    jest.advanceTimersByTime(2000);
    expect(players[0].pauseCalls).toBe(1);
    expect(players[1].volume).toBe(1);
    await engine.stop();
    jest.useRealTimers();
  });
});
