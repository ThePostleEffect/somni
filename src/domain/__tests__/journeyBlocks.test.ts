import { journeyPresets } from '../../data/presets';
import {
  blockTemplateToStage,
  createDefaultJourneyStage,
  prepareJourneyStageForEditing,
  resolveStageAudio,
  stageToBlockTemplate,
  summarizeStageAudio,
  updateStageAmbientLayer,
} from '../journeyBlocks';
import type { SessionStage } from '../types';

const journey = journeyPresets[0];

describe('journey block helpers', () => {
  it('prepares a preset stage with copied editable audio controls', () => {
    const stage = prepareJourneyStageForEditing(journey, journey.stages[0]);

    expect(stage.binauralEnabled).toBe(true);
    expect(stage.binaural).toEqual({ ...journey.binaural, beatHz: journey.stages[0].beatHz });
    expect(stage.ambientLayers).toEqual(journey.ambientLayers);
    expect(stage.ambientLayers).not.toBe(journey.ambientLayers);
  });

  it('resolves old stages by falling back to parent journey audio', () => {
    const resolved = resolveStageAudio(journey, journey.stages[1]);

    expect(resolved.binauralEnabled).toBe(true);
    expect(resolved.binaural.beatHz).toBe(journey.stages[1].beatHz);
    expect(resolved.ambientLayers).toEqual(journey.ambientLayers);
  });

  it('uses stage-level audio overrides when present', () => {
    const stage: SessionStage = {
      ...journey.stages[0],
      binauralEnabled: false,
      binaural: { ...journey.binaural, beatHz: 4, masterVolume: 0.25 },
      ambientLayers: journey.ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'white-noise', volume: 0.42 })),
    };

    const resolved = resolveStageAudio(journey, stage);

    expect(resolved.binauralEnabled).toBe(false);
    expect(resolved.binaural).toMatchObject({ beatHz: 4, masterVolume: 0.25 });
    expect(resolved.ambientLayers.find((layer) => layer.id === 'white-noise')).toMatchObject({ enabled: true, volume: 0.42 });
  });

  it('round trips a stage through a saved block template without sharing references', () => {
    const stage = prepareJourneyStageForEditing(journey, journey.stages[0]);
    const template = stageToBlockTemplate(stage, 1700000000000);
    const restored = blockTemplateToStage(template, 1700000000100);

    expect(template.name).toBe(stage.name);
    expect(restored.id).toBe('journey-stage-1700000000100');
    expect(restored.name).toBe(stage.name);
    expect(restored.ambientLayers).toEqual(stage.ambientLayers);
    expect(restored.ambientLayers).not.toBe(stage.ambientLayers);
  });

  it('creates a new editable journey stage from parent defaults', () => {
    const stage = createDefaultJourneyStage(journey, 1700000000000);

    expect(stage).toMatchObject({ id: 'journey-stage-1700000000000', name: 'Ambient Hold', durationMinutes: 10 });
    expect(stage.binaural).toEqual(journey.binaural);
    expect(stage.ambientLayers).toEqual(journey.ambientLayers);
  });

  it('summarizes audible and silent blocks for timeline cards', () => {
    const stage = prepareJourneyStageForEditing(journey, journey.stages[0]);
    expect(summarizeStageAudio(stage)).toContain(`${stage.binaural?.beatHz} Hz tone`);

    expect(summarizeStageAudio({ ...stage, binauralEnabled: false, ambientLayers: stage.ambientLayers?.map((layer) => ({ ...layer, enabled: false })) })).toEqual(['Silent block']);
  });

  it('updates one ambient layer without mutating the stage', () => {
    const stage = prepareJourneyStageForEditing(journey, journey.stages[0]);
    const updated = updateStageAmbientLayer(stage, 'rain', { volume: 0.72 });

    expect(updated.ambientLayers?.find((layer) => layer.id === 'rain')?.volume).toBe(0.72);
    expect(updated.ambientLayers).not.toBe(stage.ambientLayers);
  });
});
