import { createSomniAudioEngine, type AudioSourceRef, type ManagedAudioPlayer } from '../SomniAudioEngine';
import { layerCatalog, simplePresets } from '../../data/presets';
import { getSoundManifestEntry } from '../soundManifest';

class FakePlayer implements ManagedAudioPlayer {
  loop = false;
  volume = 1;
  duration = 20;
  playCalls = 0;
  pauseCalls = 0;
  removeCalls = 0;
  seekCalls: number[] = [];
  replacedWith: AudioSourceRef[] = [];
  toneUpdates: number[] = [];
  play() { this.playCalls += 1; }
  pause() { this.pauseCalls += 1; }
  remove() { this.removeCalls += 1; }
  replace(source: AudioSourceRef) { this.replacedWith.push(source); }
  updateTone(settings: { beatHz: number }) { this.toneUpdates.push(settings.beatHz); }
  async seekTo(seconds = 0) { this.seekCalls.push(seconds); return Promise.resolve(); }
}

describe('SomniAudioEngine', () => {
  it('starts a looping tone and each enabled ambient layer', async () => {
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: () => 101,
      resolveLayerSource: (layer) => layer.id === 'rain' ? 201 : 202,
    });
    const session = { ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: ['rain', 'white-noise'].includes(layer.id), volume: layer.id === 'rain' ? 0.6 : 0.25, fade: false })) };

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

  it('applies playback master volume to tone and ambient layers', async () => {
    let receivedToneVolume = 0;
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: (binaural) => { receivedToneVolume = binaural.masterVolume; return 101; },
      resolveLayerSource: () => 201,
    });

    await engine.play({
      ...simplePresets[0],
      playbackVolume: 0.5,
      binaural: { ...simplePresets[0].binaural, masterVolume: 0.8 },
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume: 0.6, fade: false })),
    });

    expect(receivedToneVolume).toBeCloseTo(0.4);
    expect(players[1].volume).toBeCloseTo(0.3);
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

  it('crossfades journey block ambience overrides on timeline boundaries', async () => {
    jest.useFakeTimers();
    const createdSources: string[] = [];
    const players: Record<string, FakePlayer> = {};
    const engine = createSomniAudioEngine({
      createPlayer: (source) => {
        const player = new FakePlayer();
        players[String(source)] = player;
        createdSources.push(String(source));
        return player;
      },
      resolveToneSource: (binaural) => `tone-${binaural.beatHz}`,
      resolveLayerSource: (layer) => layer.id,
    });
    const journey = {
      ...simplePresets[0],
      mode: 'journey' as const,
      stages: [
        {
          id: 'rain-block',
          name: 'Rain Block',
          durationMinutes: 0.01,
          beatHz: 8,
          ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume: 0.6, fade: false })),
        },
        {
          id: 'white-noise-block',
          name: 'White Noise Block',
          durationMinutes: 0.01,
          beatHz: 4,
          ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'white-noise', volume: 0.3, fade: false })),
        },
      ],
    };

    await engine.play(journey);

    expect(createdSources).toContain('rain');
    expect(createdSources).not.toContain('white-noise');

    jest.advanceTimersByTime(600);

    expect(createdSources).toContain('white-noise');
    expect(players['white-noise'].volume).toBe(0);
    jest.advanceTimersByTime(250);
    expect(players.rain.pauseCalls).toBe(0);
    expect(players.rain.volume).toBeGreaterThan(0);
    expect(players['white-noise'].volume).toBeGreaterThan(0);
    expect(players['white-noise'].volume).toBeLessThan(0.3);
    jest.advanceTimersByTime(3750);
    expect(players.rain.pauseCalls).toBe(1);
    expect(players.rain.volume).toBe(0);
    expect(players['white-noise'].volume).toBeCloseTo(0.3);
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

  it('crossfades binaural tone changes and releases the replaced rendered tone player', async () => {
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
    expect(players[0].seekCalls).toContain(0);
    expect(players[0].removeCalls).toBe(1);
    expect(players[1].volume).toBe(1);
    await engine.stop();
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('releases superseded rendered tone players during repeated slider updates', async () => {
    jest.useFakeTimers();
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: (binaural) => `tone-${binaural.baseHz}-${binaural.beatHz}-${binaural.masterVolume}`,
      resolveLayerSource: () => 201,
    });
    const withoutLayers = { ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })) };

    await engine.play(withoutLayers);
    await engine.play({ ...withoutLayers, binaural: { ...withoutLayers.binaural, beatHz: 4 } });
    jest.advanceTimersByTime(250);
    await engine.play({ ...withoutLayers, binaural: { ...withoutLayers.binaural, beatHz: 5 } });
    jest.advanceTimersByTime(250);
    await engine.play({ ...withoutLayers, binaural: { ...withoutLayers.binaural, baseHz: 190, beatHz: 5, masterVolume: 0.7 } });
    jest.advanceTimersByTime(3000);

    expect(players).toHaveLength(4);
    expect(players.every((player) => player.replacedWith.length === 0)).toBe(true);
    expect(players.slice(0, 3).every((player) => player.pauseCalls === 1 && player.removeCalls === 1)).toBe(true);
    expect(players[3].removeCalls).toBe(0);
    expect(players.some((player) => player.volume === 1)).toBe(true);
    await engine.stop();
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('releases the active rendered tone player on stop and keeps cleanup idempotent', async () => {
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: (binaural) => `tone-${binaural.beatHz}`,
      resolveLayerSource: () => 201,
    });
    const withoutLayers = { ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })) };

    await engine.play(withoutLayers);
    await engine.stop();
    await engine.stop();

    expect(players).toHaveLength(1);
    expect(players[0].pauseCalls).toBe(1);
    expect(players[0].seekCalls).toContain(0);
    expect(players[0].removeCalls).toBe(1);
  });

  it('releases a rendered tone player when the next playback context disables binaural audio', async () => {
    jest.useFakeTimers();
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: (binaural) => `tone-${binaural.beatHz}`,
      resolveLayerSource: (layer) => layer.id,
    });

    await engine.play({ ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })) });
    await engine.play({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', fade: false })),
    });

    expect(players[0].pauseCalls).toBe(1);
    expect(players[0].seekCalls).toContain(0);
    expect(players[0].removeCalls).toBe(1);
    await engine.stop();
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('updates a live tone player in place when the audio backend supports it', async () => {
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { throw new Error('Rendered tone player should not be used.'); },
      createTonePlayer: (settings: { beatHz: number }) => {
        const player = new FakePlayer();
        players.push(player);
        return player;
      },
      resolveToneSource: () => 'rendered-tone.wav',
      resolveLayerSource: () => 201,
    } as any);
    const withoutLayers = { ...simplePresets[0], ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })) };

    await engine.play(withoutLayers);
    await engine.play({ ...withoutLayers, binaural: { ...withoutLayers.binaural, beatHz: 4 } });
    await engine.play({ ...withoutLayers, binaural: { ...withoutLayers.binaural, beatHz: 5 } });

    expect(players).toHaveLength(1);
    expect(players[0].playCalls).toBe(1);
    expect(players[0].pauseCalls).toBe(0);
    expect(players[0].replacedWith).toEqual([]);
    expect(players[0].toneUpdates).toEqual([withoutLayers.binaural.beatHz, 4, 5]);
    await engine.stop();
  });

  it('crossfades ambient loops with two alternating players instead of hard looping one player', async () => {
    jest.useFakeTimers();
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: () => 101,
      resolveLayerSource: () => 201,
      resolveLayerLoopConfig: () => ({ loopMode: 'crossfade', crossfadeSeconds: 4 }),
    });

    await engine.play({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume: 0.64, fade: false })),
    });

    expect(players).toHaveLength(2);
    expect(players.map((player) => player.loop)).toEqual([false, false]);
    expect(players[0].playCalls).toBe(1);
    expect(players[1].playCalls).toBe(0);
    expect(players[0].volume).toBeCloseTo(0.64);
    expect(players[1].volume).toBe(0);

    jest.advanceTimersByTime(16_000);
    expect(players[1].playCalls).toBe(1);
    expect(players[1].seekCalls).toContain(0);
    jest.advanceTimersByTime(2_000);
    expect(players[0].volume).toBeCloseTo(Math.cos(Math.PI / 4) * 0.64);
    expect(players[1].volume).toBeCloseTo(Math.sin(Math.PI / 4) * 0.64);
    jest.advanceTimersByTime(2_000);
    expect(players[0].pauseCalls).toBe(1);
    expect(players[1].volume).toBeCloseTo(0.64);

    await engine.stop();
    jest.useRealTimers();
  });

  it('does not stack duplicate ambient crossfade loops when the same scene is played repeatedly', async () => {
    jest.useFakeTimers();
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: () => 101,
      resolveLayerSource: () => 201,
      resolveLayerLoopConfig: () => ({ loopMode: 'crossfade', crossfadeSeconds: 4 }),
    });
    const session = {
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume: 0.5, fade: false })),
    };

    await engine.play(session);
    await engine.play({ ...session, ambientLayers: session.ambientLayers.map((layer) => ({ ...layer, volume: 0.7 })) });
    await engine.play({ ...session, ambientLayers: session.ambientLayers.map((layer) => ({ ...layer, volume: 0.3 })) });

    expect(players).toHaveLength(2);
    jest.advanceTimersByTime(48_000);
    expect(players[0].playCalls + players[1].playCalls).toBeLessThanOrEqual(4);

    await engine.stop();
    jest.useRealTimers();
  });

  it('honors normal loop mode for non-crossfaded layers', async () => {
    const players: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      resolveToneSource: () => 101,
      resolveLayerSource: () => 201,
      resolveLayerLoopConfig: () => ({ loopMode: 'normal', crossfadeSeconds: 0 }),
    });

    await engine.play({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume: 0.5, fade: false })),
    });

    expect(players).toHaveLength(1);
    expect(players[0].loop).toBe(true);
    await engine.stop();
  });

  it('can run every built-in ambient layer through three crossfade loop cycles without hard platform looping', async () => {
    jest.useFakeTimers();

    for (const catalogLayer of layerCatalog) {
      const manifest = getSoundManifestEntry(catalogLayer.id)!;
      const players: FakePlayer[] = [];
      const engine = createSomniAudioEngine({
        createPlayer: () => {
          const player = new FakePlayer();
          player.duration = manifest.durationSeconds ?? 40;
          players.push(player);
          return player;
        },
        resolveToneSource: () => 101,
        resolveLayerSource: (layer) => layer.id,
        resolveLayerLoopConfig: (layer) => {
          const entry = getSoundManifestEntry(layer.id)!;
          return { loopMode: entry.loopMode, crossfadeSeconds: entry.crossfadeSeconds, durationSeconds: entry.durationSeconds };
        },
      });

      await engine.play({
        ...simplePresets[0],
        binauralEnabled: false,
        ambientLayers: layerCatalog.map((layer) => ({ ...layer, enabled: layer.id === catalogLayer.id, volume: 0.5, fade: false })),
      });

      jest.advanceTimersByTime(Math.ceil((manifest.durationSeconds ?? 40) * 1000 * 3));

      expect(players).toHaveLength(2);
      expect(players.every((player) => player.loop === false)).toBe(true);
      expect(players[0].playCalls + players[1].playCalls).toBeGreaterThanOrEqual(4);
      await engine.stop();
      jest.runOnlyPendingTimers();
    }

    jest.useRealTimers();
  });

  it('uses a procedural player for space ambience instead of a hard-looped asset when available', async () => {
    const players: FakePlayer[] = [];
    const proceduralPlayers: FakePlayer[] = [];
    const reports: unknown[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
      createProceduralLayerPlayer: (layer) => {
        if (layer.id !== 'space') return undefined;
        const player = new FakePlayer();
        proceduralPlayers.push(player);
        return player;
      },
      resolveToneSource: () => 101,
      resolveLayerSource: (layer) => layer.id,
      resolveLayerLoopConfig: (layer) => layer.id === 'space'
        ? { loopMode: 'procedural', crossfadeSeconds: 0, durationSeconds: 41.706 }
        : { loopMode: 'crossfade', crossfadeSeconds: 12, durationSeconds: 40 },
      resolveLayerDiagnosticReport: (layer, source, config, assignedVolume, playbackStarted) => {
        const report = { layer: layer.id, source, config, assignedVolume, playbackStarted };
        reports.push(report);
        return {
          soundId: layer.id,
          displayName: layer.name,
          filePath: 'assets/audio/ambient/space.m4a',
          resolvedSource: String(source),
          loaded: true,
          duration: Number.POSITIVE_INFINITY,
          peakAmplitude: 1,
          rmsLevel: 0.18,
          defaultVolume: 0.45,
          assignedVolume,
          loopMode: config.loopMode,
          crossfadeSeconds: config.crossfadeSeconds,
          playbackStarted,
          problemsFound: [],
        };
      },
    });

    await engine.play({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: layerCatalog.map((layer) => ({ ...layer, enabled: layer.id === 'space', volume: 0.5, fade: false })),
    });

    expect(players).toHaveLength(0);
    expect(proceduralPlayers).toHaveLength(1);
    expect(proceduralPlayers[0].loop).toBe(false);
    expect(proceduralPlayers[0].playCalls).toBe(1);
    expect(proceduralPlayers[0].volume).toBeCloseTo(0.5);
    expect(reports).toContainEqual(expect.objectContaining({ layer: 'space', source: 'procedural://space', assignedVolume: 0.5, playbackStarted: true }));
    await engine.stop();
    await engine.stop();
    expect(proceduralPlayers[0].pauseCalls).toBe(1);
    expect(proceduralPlayers[0].removeCalls).toBe(1);
  });

  it('releases a procedural ambience player when a later playback context replaces it', async () => {
    const proceduralPlayers: FakePlayer[] = [];
    const engine = createSomniAudioEngine({
      createPlayer: () => new FakePlayer(),
      createProceduralLayerPlayer: (layer) => {
        if (layer.id !== 'space') return undefined;
        const player = new FakePlayer();
        proceduralPlayers.push(player);
        return player;
      },
      resolveToneSource: () => 101,
      resolveLayerSource: (layer) => layer.id,
      resolveLayerLoopConfig: (layer) => layer.id === 'space'
        ? { loopMode: 'procedural', crossfadeSeconds: 0, durationSeconds: 41.706 }
        : { loopMode: 'normal', crossfadeSeconds: 0, durationSeconds: 40 },
    });

    await engine.play({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: layerCatalog.map((layer) => ({ ...layer, enabled: layer.id === 'space', volume: 0.5, fade: false })),
    });
    await engine.play({
      ...simplePresets[0],
      binauralEnabled: false,
      ambientLayers: layerCatalog.map((layer) => ({ ...layer, enabled: layer.id === 'rain', volume: 0.5, fade: false })),
    });

    expect(proceduralPlayers).toHaveLength(1);
    expect(proceduralPlayers[0].pauseCalls).toBe(1);
    expect(proceduralPlayers[0].removeCalls).toBe(1);
    await engine.stop();
  });
});
