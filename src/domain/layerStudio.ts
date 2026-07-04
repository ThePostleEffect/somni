import type { AmbientLayer, BinauralSettings, FadeSettings, ImportedMixSource, LayerMixDraft, ManagedAudioAsset, SomniSession } from './types';

export function cloneAmbientLayers(layers: AmbientLayer[]): AmbientLayer[] {
  return layers.map((layer) => ({ ...layer }));
}

export function cloneImportedLayers(layers: ImportedMixSource[]): ImportedMixSource[] {
  return layers.map((layer) => ({ ...layer }));
}

export function createDefaultLayerDraft(layers: AmbientLayer[], binaural: BinauralSettings, fade: FadeSettings, durationMinutes: number): LayerMixDraft {
  return {
    id: 'layer-draft',
    name: 'Untitled mix',
    builtInLayers: cloneAmbientLayers(layers),
    importedLayers: [],
    binauralEnabled: false,
    binaural: { ...binaural },
    durationMinutes,
    fade: { ...fade },
    updatedAt: Date.now(),
  };
}

export function getEnabledSourceCount(draft: LayerMixDraft): number {
  const builtInCount = draft.builtInLayers.filter((layer) => layer.enabled).length;
  const importedCount = draft.importedLayers.filter((layer) => layer.enabled).length;
  return builtInCount + importedCount + (draft.binauralEnabled ? 1 : 0);
}

export function isLayerDraftAudible(draft: LayerMixDraft): boolean {
  return getEnabledSourceCount(draft) > 0;
}

export function updateBuiltInLayer(draft: LayerMixDraft, id: string, patch: Partial<AmbientLayer>): LayerMixDraft {
  return {
    ...draft,
    builtInLayers: draft.builtInLayers.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)),
    updatedAt: Date.now(),
  };
}

export function updateImportedLayer(draft: LayerMixDraft, id: string, patch: Partial<ImportedMixSource>): LayerMixDraft {
  return {
    ...draft,
    importedLayers: draft.importedLayers.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)),
    updatedAt: Date.now(),
  };
}

export function createImportedMixSourceFromAsset(asset: ManagedAudioAsset): ImportedMixSource {
  return {
    id: `imported-${asset.id}`,
    assetId: asset.id,
    name: asset.name,
    enabled: true,
    volume: 0.45,
    stereo: 'center',
    movement: false,
    fade: false,
    loop: true,
    sourceType: 'imported',
  };
}

export function createLayerMixSession(draft: LayerMixDraft, createdAt = Date.now()): SomniSession {
  const title = draft.name.trim() || 'Untitled mix';
  const sourceCount = getEnabledSourceCount(draft);
  return {
    id: `layer-mix-${createdAt}`,
    title,
    subtitle: `${sourceCount} source${sourceCount === 1 ? '' : 's'} layered for sleep`,
    mode: 'layers',
    durationMinutes: draft.durationMinutes,
    stages: [{ id: `layer-mix-${createdAt}-stage`, name: title, durationMinutes: draft.durationMinutes, beatHz: draft.binaural.beatHz, description: 'Custom Layer Studio mix' }],
    binauralEnabled: draft.binauralEnabled,
    binaural: { ...draft.binaural },
    ambientLayers: cloneAmbientLayers(draft.builtInLayers),
    importedLayers: cloneImportedLayers(draft.importedLayers),
    asmrTriggers: [],
    fade: { ...draft.fade },
    favorite: true,
    color: '#8275E8',
    icon: 'layers',
    builtIn: false,
  };
}

export function migrateSessionBinauralFlag(session: SomniSession): SomniSession {
  return { ...session, binauralEnabled: session.binauralEnabled ?? true, importedLayers: session.importedLayers ?? [] };
}
