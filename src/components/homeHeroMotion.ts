export const HOME_HERO_DRIFT_DURATION_MS = 24000;
export const HOME_HERO_LIGHT_DURATION_MS = 16000;
export const HOME_HERO_WATER_DURATION_MS = 12000;

export type HomeHeroMotionConfig =
  | { enabled: false }
  | {
      enabled: true;
      imageScaleRange: [number, number, number];
      driftXRange: [number, number, number];
      driftYRange: [number, number, number];
      lightOpacityRange: [number, number, number];
      waterOpacityRange: [number, number, number];
    };

export function getHomeHeroMotionConfig(reduceMotion: boolean): HomeHeroMotionConfig {
  if (reduceMotion) return { enabled: false };
  return {
    enabled: true,
    imageScaleRange: [1.04, 1.1, 1.04],
    driftXRange: [-8, 8, -8],
    driftYRange: [4, -6, 4],
    lightOpacityRange: [0.14, 0.32, 0.14],
    waterOpacityRange: [0.18, 0.38, 0.18],
  };
}
