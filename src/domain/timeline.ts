import type { SessionStage } from './types';

export interface TimelinePosition {
  stage: SessionStage;
  stageIndex: number;
  stageProgress: number;
  sessionProgress: number;
  elapsedSeconds: number;
  remainingSeconds: number;
}

export function resolveTimeline(stages: SessionStage[], elapsedSeconds: number): TimelinePosition {
  if (stages.length === 0) throw new Error('A session requires at least one stage.');
  const durations = stages.map((stage) => Math.max(1, stage.durationMinutes * 60));
  const total = durations.reduce((sum, duration) => sum + duration, 0);
  const elapsed = Math.max(0, Math.min(elapsedSeconds, total));
  let cursor = 0;
  let stageIndex = stages.length - 1;
  for (let index = 0; index < stages.length; index += 1) {
    if (elapsed < cursor + durations[index]) {
      stageIndex = index;
      break;
    }
    cursor += durations[index];
  }
  const atEnd = elapsed === total;
  const stageStart = atEnd ? total - durations[stageIndex] : cursor;
  return {
    stage: stages[stageIndex],
    stageIndex,
    stageProgress: atEnd ? 1 : (elapsed - stageStart) / durations[stageIndex],
    sessionProgress: elapsed / total,
    elapsedSeconds: elapsed,
    remainingSeconds: total - elapsed,
  };
}

