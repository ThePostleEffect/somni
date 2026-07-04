import { cloneAmbientLayers, cloneImportedLayers } from './layerStudio';
import type { AmbientLayer, BinauralSettings, ImportedMixSource, JourneyBlockTemplate, SessionStage, SomniSession } from './types';

export interface ResolvedStageAudio {
  binauralEnabled: boolean;
  binaural: BinauralSettings;
  ambientLayers: AmbientLayer[];
  importedLayers: ImportedMixSource[];
}

const fallbackBinaural = (beatHz = 4): BinauralSettings => ({
  baseHz: 180,
  beatHz,
  stereoSeparation: 0.9,
  leftVolume: 0.55,
  rightVolume: 0.55,
  masterVolume: 0.42,
  organicMode: 'gentle',
  driftAmount: 0.05,
  driftSpeed: 0.04,
  randomization: 0.02,
});

export function resolveStageAudio(session: SomniSession, stage: SessionStage): ResolvedStageAudio {
  const parentBinaural = { ...session.binaural, beatHz: stage.beatHz ?? session.binaural.beatHz };
  return {
    binauralEnabled: stage.binauralEnabled ?? session.binauralEnabled ?? true,
    binaural: stage.binaural ? { ...stage.binaural } : parentBinaural,
    ambientLayers: cloneAmbientLayers(stage.ambientLayers ?? session.ambientLayers),
    importedLayers: cloneImportedLayers(stage.importedLayers ?? session.importedLayers ?? []),
  };
}

export function prepareJourneyStageForEditing(session: SomniSession, stage: SessionStage): SessionStage {
  const audio = resolveStageAudio(session, stage);
  return {
    ...stage,
    beatHz: audio.binaural.beatHz,
    binauralEnabled: audio.binauralEnabled,
    binaural: audio.binaural,
    ambientLayers: audio.ambientLayers,
    importedLayers: audio.importedLayers,
  };
}

export function createDefaultJourneyStage(session: SomniSession, createdAt = Date.now()): SessionStage {
  return prepareJourneyStageForEditing(session, {
    id: `journey-stage-${createdAt}`,
    name: 'Ambient Hold',
    durationMinutes: 10,
    beatHz: session.binaural.beatHz,
    description: 'Continue softly',
  });
}

export function stageToBlockTemplate(stage: SessionStage, createdAt = Date.now()): JourneyBlockTemplate {
  const binaural = stage.binaural ? { ...stage.binaural } : fallbackBinaural(stage.beatHz);
  return {
    id: `journey-block-${createdAt}`,
    name: stage.name.trim() || 'Untitled block',
    durationMinutes: stage.durationMinutes,
    description: stage.description,
    binauralEnabled: stage.binauralEnabled ?? true,
    binaural,
    ambientLayers: cloneAmbientLayers(stage.ambientLayers ?? []),
    importedLayers: cloneImportedLayers(stage.importedLayers ?? []),
    createdAt,
    updatedAt: createdAt,
  };
}

export function blockTemplateToStage(template: JourneyBlockTemplate, createdAt = Date.now()): SessionStage {
  return {
    id: `journey-stage-${createdAt}`,
    name: template.name,
    durationMinutes: template.durationMinutes,
    description: template.description,
    beatHz: template.binaural.beatHz,
    binauralEnabled: template.binauralEnabled,
    binaural: { ...template.binaural },
    ambientLayers: cloneAmbientLayers(template.ambientLayers),
    importedLayers: cloneImportedLayers(template.importedLayers),
  };
}

export function updateStageAmbientLayer(stage: SessionStage, id: string, patch: Partial<AmbientLayer>): SessionStage {
  return {
    ...stage,
    ambientLayers: (stage.ambientLayers ?? []).map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)),
  };
}

export function summarizeStageAudio(stage: SessionStage): string[] {
  const labels: string[] = [];
  if (stage.binauralEnabled ?? true) labels.push(`${stage.binaural?.beatHz ?? stage.beatHz ?? 4} Hz tone`);
  labels.push(...(stage.ambientLayers ?? []).filter((layer) => layer.enabled).slice(0, 2).map((layer) => layer.name));
  const customCount = (stage.importedLayers ?? []).filter((layer) => layer.enabled).length;
  if (customCount > 0) labels.push(`${customCount} custom sound${customCount === 1 ? '' : 's'}`);
  return labels.length > 0 ? labels : ['Silent block'];
}
