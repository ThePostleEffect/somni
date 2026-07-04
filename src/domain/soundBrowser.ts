import { layerCatalog, simplePresets } from '../data/presets';
import type { AmbientLayer, SomniSession } from './types';

export function buildSoundPreviewSession(sound: AmbientLayer): SomniSession {
  const enabledLayerIds = new Set([sound.id]);
  const durationMinutes = 30;

  return {
    ...simplePresets[0],
    id: `sound-preview-${sound.id}`,
    title: sound.name,
    subtitle: 'Bundled sound preview',
    mode: 'layers',
    durationMinutes,
    stages: [{
      id: `sound-preview-${sound.id}-stage`,
      name: sound.name,
      durationMinutes,
      description: 'Bundled sound preview',
    }],
    binauralEnabled: false,
    ambientLayers: layerCatalog.map((layer) => ({
      ...layer,
      enabled: enabledLayerIds.has(layer.id),
      stereo: 'center',
      movement: false,
    })),
    importedLayers: [],
    asmrTriggers: [],
    favorite: false,
    builtIn: false,
  };
}
