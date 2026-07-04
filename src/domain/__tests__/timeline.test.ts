import { resolveTimeline } from '../timeline';
import type { SessionStage } from '../types';

const stages: SessionStage[] = [
  { id: 'calm', name: 'Calm Mind', durationMinutes: 10, beatHz: 10 },
  { id: 'drift', name: 'Drift Off', durationMinutes: 15, beatHz: 6 },
  { id: 'deep', name: 'Deep Sleep', durationMinutes: 35, beatHz: 2 },
];

describe('resolveTimeline', () => {
  it('resolves the first stage at the session start', () => {
    expect(resolveTimeline(stages, 0)).toMatchObject({ stageIndex: 0, stageProgress: 0 });
  });

  it('advances exactly at a stage boundary', () => {
    expect(resolveTimeline(stages, 10 * 60)).toMatchObject({ stageIndex: 1, stageProgress: 0 });
  });

  it('clamps elapsed time after the final stage', () => {
    expect(resolveTimeline(stages, 99999)).toMatchObject({ stageIndex: 2, stageProgress: 1, sessionProgress: 1 });
  });
});
