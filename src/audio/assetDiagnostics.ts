export interface DecodedAssetDiagnostics {
  durationSeconds: number;
  peakAmplitude: number;
  rmsLevel: number;
  peakDb: number;
  rmsDb: number;
}

const fromDb = (db: number) => Number((10 ** (db / 20)).toFixed(6));

export const decodedAmbientAssetDiagnostics: Record<string, DecodedAssetDiagnostics> = {
  rain: { durationSeconds: 180, peakAmplitude: fromDb(-0.2), rmsLevel: fromDb(-20.2), peakDb: -0.2, rmsDb: -20.2 },
  'heavy-rain': { durationSeconds: 180, peakAmplitude: fromDb(0.0), rmsLevel: fromDb(-18.6), peakDb: 0.0, rmsDb: -18.6 },
  ocean: { durationSeconds: 180, peakAmplitude: fromDb(0.0), rmsLevel: fromDb(-17.7), peakDb: 0.0, rmsDb: -17.7 },
  forest: { durationSeconds: 180, peakAmplitude: fromDb(-0.1), rmsLevel: fromDb(-20.2), peakDb: -0.1, rmsDb: -20.2 },
  river: { durationSeconds: 180, peakAmplitude: fromDb(0.0), rmsLevel: fromDb(-18.3), peakDb: 0.0, rmsDb: -18.3 },
  fireplace: { durationSeconds: 180, peakAmplitude: fromDb(0.0), rmsLevel: fromDb(-17.5), peakDb: 0.0, rmsDb: -17.5 },
  space: { durationSeconds: 180, peakAmplitude: fromDb(-1.8), rmsLevel: fromDb(-16.8), peakDb: -1.8, rmsDb: -16.8 },
  thunder: { durationSeconds: 180, peakAmplitude: fromDb(-0.1), rmsLevel: fromDb(-17.9), peakDb: -0.1, rmsDb: -17.9 },
  'white-noise': { durationSeconds: 180, peakAmplitude: fromDb(-1.1), rmsLevel: fromDb(-18.1), peakDb: -1.1, rmsDb: -18.1 },
};
