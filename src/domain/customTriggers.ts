import type { CustomTrigger } from './types';

export interface PickedAudioAsset {
  name: string;
  uri: string;
}

export function customTriggerFromAsset(asset: PickedAudioAsset, index: number, now = Date.now()): CustomTrigger {
  const name = asset.name.replace(/\.[^/.]+$/, '').trim() || `My trigger ${index + 1}`;
  return {
    id: `custom-${now}`,
    name,
    category: 'Imported audio',
    uri: asset.uri,
    volume: 0.5,
    stereo: 'center',
    loopable: true,
  };
}
