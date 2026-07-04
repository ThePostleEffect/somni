import { simplePresets } from '../../data/presets';
import { patchSession } from '../sessionUpdates';

describe('patchSession', () => {
  it('updates nested binaural and fade settings without losing the session', () => {
    const result = patchSession(simplePresets[0], { binaural: { beatHz: 7.5, organicMode: 'natural' }, fade: { durationMinutes: 12 } });
    expect(result.binaural.beatHz).toBe(7.5);
    expect(result.binaural.organicMode).toBe('natural');
    expect(result.binaural.baseHz).toBe(simplePresets[0].binaural.baseHz);
    expect(result.fade).toEqual({ enabled: true, durationMinutes: 12 });
    expect(result.title).toBe(simplePresets[0].title);
  });
});
