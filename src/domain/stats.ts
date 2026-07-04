import type { ListeningRecord, SessionMode } from './types';

function mostFrequent(values: string[]): string | null {
  if (!values.length) return null;
  const counts = values.reduce<Record<string, number>>((all, value) => ({ ...all, [value]: (all[value] ?? 0) + 1 }), {});
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

export function summarizeHistory(records: ListeningRecord[]) {
  const totalMinutes = records.reduce((sum, record) => sum + record.completedMinutes, 0);
  return {
    totalMinutes,
    totalSessions: records.length,
    averageMinutes: records.length ? Math.round(totalMinutes / records.length) : 0,
    mostUsedLayer: mostFrequent(records.flatMap((record) => record.layerIds)),
    mostUsedMode: mostFrequent(records.map((record) => record.mode)) as SessionMode | null,
  };
}

