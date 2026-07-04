import { summarizeHistory } from '../stats';

describe('summarizeHistory', () => {
  it('summarizes listening history and finds most-used values', () => {
    const summary = summarizeHistory([
      { id: '1', sessionId: 'sleep', mode: 'simple', completedMinutes: 30, layerIds: ['rain'], completedAt: 1 },
      { id: '2', sessionId: 'sleep', mode: 'simple', completedMinutes: 60, layerIds: ['rain', 'white-noise'], completedAt: 2 },
      { id: '3', sessionId: 'focus', mode: 'journey', completedMinutes: 15, layerIds: ['white-noise'], completedAt: 3 },
    ]);
    expect(summary).toEqual({ totalMinutes: 105, totalSessions: 3, averageMinutes: 35, mostUsedLayer: 'rain', mostUsedMode: 'simple' });
  });
});
