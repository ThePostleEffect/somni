import type { AmbientLayer } from '../domain/types';

interface LayerVariants { center: number; left: number; right: number; move: number }

const ambient: Record<string, LayerVariants> = {
  rain: { center: require('../../assets/audio/ambient/rain.m4a'), left: require('../../assets/audio/ambient/rain-left.m4a'), right: require('../../assets/audio/ambient/rain-right.m4a'), move: require('../../assets/audio/ambient/rain-move.m4a') },
  'heavy-rain': { center: require('../../assets/audio/ambient/heavy-rain.m4a'), left: require('../../assets/audio/ambient/heavy-rain-left.m4a'), right: require('../../assets/audio/ambient/heavy-rain-right.m4a'), move: require('../../assets/audio/ambient/heavy-rain-move.m4a') },
  ocean: { center: require('../../assets/audio/ambient/ocean.m4a'), left: require('../../assets/audio/ambient/ocean-left.m4a'), right: require('../../assets/audio/ambient/ocean-right.m4a'), move: require('../../assets/audio/ambient/ocean-move.m4a') },
  forest: { center: require('../../assets/audio/ambient/forest.m4a'), left: require('../../assets/audio/ambient/forest-left.m4a'), right: require('../../assets/audio/ambient/forest-right.m4a'), move: require('../../assets/audio/ambient/forest-move.m4a') },
  wind: { center: require('../../assets/audio/ambient/wind.m4a'), left: require('../../assets/audio/ambient/wind-left.m4a'), right: require('../../assets/audio/ambient/wind-right.m4a'), move: require('../../assets/audio/ambient/wind-move.m4a') },
  river: { center: require('../../assets/audio/ambient/river.m4a'), left: require('../../assets/audio/ambient/river-left.m4a'), right: require('../../assets/audio/ambient/river-right.m4a'), move: require('../../assets/audio/ambient/river-move.m4a') },
  fireplace: { center: require('../../assets/audio/ambient/fireplace.m4a'), left: require('../../assets/audio/ambient/fireplace-left.m4a'), right: require('../../assets/audio/ambient/fireplace-right.m4a'), move: require('../../assets/audio/ambient/fireplace-move.m4a') },
  fan: { center: require('../../assets/audio/ambient/fan.m4a'), left: require('../../assets/audio/ambient/fan-left.m4a'), right: require('../../assets/audio/ambient/fan-right.m4a'), move: require('../../assets/audio/ambient/fan-move.m4a') },
  space: { center: require('../../assets/audio/ambient/space.m4a'), left: require('../../assets/audio/ambient/space-left.m4a'), right: require('../../assets/audio/ambient/space-right.m4a'), move: require('../../assets/audio/ambient/space-move.m4a') },
  thunder: { center: require('../../assets/audio/ambient/thunder.m4a'), left: require('../../assets/audio/ambient/thunder-left.m4a'), right: require('../../assets/audio/ambient/thunder-right.m4a'), move: require('../../assets/audio/ambient/thunder-move.m4a') },
  'brown-noise': { center: require('../../assets/audio/ambient/brown-noise.m4a'), left: require('../../assets/audio/ambient/brown-noise-left.m4a'), right: require('../../assets/audio/ambient/brown-noise-right.m4a'), move: require('../../assets/audio/ambient/brown-noise-move.m4a') },
  'pink-noise': { center: require('../../assets/audio/ambient/pink-noise.m4a'), left: require('../../assets/audio/ambient/pink-noise-left.m4a'), right: require('../../assets/audio/ambient/pink-noise-right.m4a'), move: require('../../assets/audio/ambient/pink-noise-move.m4a') },
  'white-noise': { center: require('../../assets/audio/ambient/white-noise.m4a'), left: require('../../assets/audio/ambient/white-noise-left.m4a'), right: require('../../assets/audio/ambient/white-noise-right.m4a'), move: require('../../assets/audio/ambient/white-noise-move.m4a') },
};

export function resolveLayerSource(layer: AmbientLayer): number {
  const variants = ambient[layer.id];
  if (!variants) throw new Error(`Missing bundled audio for ${layer.name}.`);
  if (layer.movement) return variants.move;
  return variants[layer.stereo];
}
