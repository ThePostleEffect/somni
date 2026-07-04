import { layerCatalog, simplePresets } from '../../data/presets';
import {
  createDefaultLayerDraft,
  createLayerMixSession,
  getEnabledSourceCount,
  isLayerDraftAudible,
  migrateSessionBinauralFlag,
  updateImportedLayer,
} from '../layerStudio';
import type { ImportedMixSource, SomniSession } from '../types';

describe('layerStudio domain helpers', () => {
  it('creates a default audible draft from the built-in catalog', () => {
    const draft = createDefaultLayerDraft(layerCatalog, simplePresets[0].binaural, simplePresets[0].fade, 30);

    expect(draft.name).toBe('Untitled mix');
    expect(draft.binauralEnabled).toBe(false);
    expect(draft.builtInLayers).toHaveLength(layerCatalog.length);
    expect(isLayerDraftAudible(draft)).toBe(true);
    expect(getEnabledSourceCount(draft)).toBe(1);
  });

  it('counts binaural-only and imported-only drafts as audible', () => {
    const draft = createDefaultLayerDraft(layerCatalog.map((layer) => ({ ...layer, enabled: false })), simplePresets[0].binaural, simplePresets[0].fade, 30);
    expect(isLayerDraftAudible(draft)).toBe(false);

    expect(isLayerDraftAudible({ ...draft, binauralEnabled: true })).toBe(true);

    const imported: ImportedMixSource = {
      id: 'imported-1',
      assetId: 'asset-1',
      name: 'Soft piano.m4a',
      enabled: true,
      volume: 0.5,
      stereo: 'center',
      movement: false,
      fade: false,
      loop: true,
      sourceType: 'imported',
    };
    expect(isLayerDraftAudible({ ...draft, importedLayers: [imported] })).toBe(true);
  });

  it('saves a layers session snapshot without sharing layer references', () => {
    const draft = createDefaultLayerDraft(layerCatalog, simplePresets[0].binaural, simplePresets[0].fade, 45);
    const session = createLayerMixSession(draft, 1700000000000);

    expect(session.mode).toBe('layers');
    expect(session.favorite).toBe(true);
    expect(session.binauralEnabled).toBe(false);
    expect(session.ambientLayers).toEqual(draft.builtInLayers);
    expect(session.ambientLayers).not.toBe(draft.builtInLayers);

    draft.builtInLayers[0].enabled = false;
    expect(session.ambientLayers[0].enabled).toBe(true);
  });

  it('updates imported layers immutably', () => {
    const draft = createDefaultLayerDraft(layerCatalog, simplePresets[0].binaural, simplePresets[0].fade, 30);
    const next = updateImportedLayer({
      ...draft,
      importedLayers: [{
        id: 'custom',
        assetId: 'asset-custom',
        name: 'Library rain',
        enabled: true,
        volume: 0.5,
        stereo: 'center',
        movement: false,
        fade: false,
        loop: true,
        sourceType: 'imported',
      }],
    }, 'custom', { volume: 0.8, stereo: 'left' });

    expect(next.importedLayers[0].volume).toBe(0.8);
    expect(next.importedLayers[0].stereo).toBe('left');
    expect(next.importedLayers).not.toBe(draft.importedLayers);
  });

  it('migrates missing binauralEnabled to true for old saved sessions', () => {
    const oldSession = { ...simplePresets[0] } as SomniSession;
    delete (oldSession as Partial<SomniSession>).binauralEnabled;

    expect(migrateSessionBinauralFlag(oldSession).binauralEnabled).toBe(true);
    expect(migrateSessionBinauralFlag({ ...oldSession, binauralEnabled: false }).binauralEnabled).toBe(false);
  });
});
