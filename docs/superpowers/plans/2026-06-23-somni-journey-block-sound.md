# Journey Block Sound Editing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Journey timeline blocks tappable sound scenes with per-block binaural settings, ambience layers, reusable saved block templates, and playback that follows each block's audio design.

**Architecture:** Extend `SessionStage` with optional audio overrides and add pure Journey block helpers that merge stage settings with parent session defaults. Store saved block templates in the persisted Somni store, then wire a compact Journey Block editor to those helpers. Playback uses the existing retained-player audio engine by resolving the active stage into a playable session snapshot at each stage boundary.

**Tech Stack:** Expo Router, React Native, Zustand persist, AsyncStorage, `@react-native-community/slider`, Expo Audio, Jest, ts-jest.

---

## File Structure

- Modify `src/domain/types.ts` to add stage-level audio override fields and `JourneyBlockTemplate`.
- Create `src/domain/journeyBlocks.ts` for pure Journey block helpers: clone stage audio, create a default stage, summarize stage audio, convert templates, and resolve playable stage audio.
- Create `src/domain/__tests__/journeyBlocks.test.ts` for fallback, override, template, and silent-block coverage.
- Modify `src/domain/timeline.ts` to expose `resolveTimelineBoundaries` for audio stage scheduling.
- Modify `src/domain/__tests__/timeline.test.ts` to cover boundary offsets.
- Modify `src/audio/SomniAudioEngine.ts` to schedule full stage audio updates for Journey sessions instead of only changing `beatHz`.
- Modify `src/audio/__tests__/SomniAudioEngine.test.ts` to verify built-in layer and binaural changes across stage boundaries.
- Modify `src/store/useSomniStore.ts` to persist `journeyBlockTemplates` and add actions for saving, adding, applying, and updating Journey blocks.
- Create `src/store/__tests__/journeyBlocksStore.test.ts` for template persistence and one-block editing behavior.
- Create `src/components/JourneyBlockEditor.tsx` for the compact block editor.
- Modify `app/(tabs)/journey.tsx` to make timeline cards selectable, show summaries, display the editor, and add saved templates.

---

### Task 1: Journey Block Domain Model And Helpers

**Files:**
- Modify: `src/domain/types.ts`
- Create: `src/domain/journeyBlocks.ts`
- Test: `src/domain/__tests__/journeyBlocks.test.ts`

- [ ] **Step 1: Write failing domain tests**

Create `src/domain/__tests__/journeyBlocks.test.ts`:

```ts
import { layerCatalog, journeyPresets } from '../../data/presets';
import {
  blockTemplateToStage,
  createDefaultJourneyStage,
  resolveStageAudio,
  stageToBlockTemplate,
  summarizeStageAudio,
  updateStageAmbientLayer,
} from '../journeyBlocks';
import type { JourneyBlockTemplate, SessionStage } from '../types';

const session = journeyPresets[0];

describe('journeyBlocks domain helpers', () => {
  it('falls back to parent journey audio when a stage has no overrides', () => {
    const stage = session.stages[0];

    const resolved = resolveStageAudio(session, stage);

    expect(resolved.binauralEnabled).toBe(session.binauralEnabled ?? true);
    expect(resolved.binaural).toEqual({ ...session.binaural, beatHz: stage.beatHz ?? session.binaural.beatHz });
    expect(resolved.ambientLayers).toEqual(session.ambientLayers);
    expect(resolved.ambientLayers).not.toBe(session.ambientLayers);
  });

  it('uses stage-level binaural and layer overrides', () => {
    const stage: SessionStage = {
      ...session.stages[0],
      binauralEnabled: false,
      binaural: { ...session.binaural, beatHz: 3, masterVolume: 0.2 },
      ambientLayers: session.ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'pink-noise', volume: 0.33 })),
    };

    const resolved = resolveStageAudio(session, stage);

    expect(resolved.binauralEnabled).toBe(false);
    expect(resolved.binaural.beatHz).toBe(3);
    expect(resolved.binaural.masterVolume).toBe(0.2);
    expect(resolved.ambientLayers.find((layer) => layer.id === 'pink-noise')).toMatchObject({ enabled: true, volume: 0.33 });
  });

  it('creates a default stage with copied audio defaults', () => {
    const stage = createDefaultJourneyStage(session, 1700000000000);

    expect(stage.id).toBe('journey-stage-1700000000000');
    expect(stage.name).toBe('Ambient Hold');
    expect(stage.binauralEnabled).toBe(session.binauralEnabled ?? true);
    expect(stage.binaural).toEqual(session.binaural);
    expect(stage.binaural).not.toBe(session.binaural);
    expect(stage.ambientLayers).toEqual(session.ambientLayers);
    expect(stage.ambientLayers).not.toBe(session.ambientLayers);
  });

  it('round-trips a saved block template without sharing references', () => {
    const stage: SessionStage = {
      ...session.stages[0],
      ambientLayers: session.ambientLayers.map((layer) => ({ ...layer })),
    };

    const template = stageToBlockTemplate(stage, 1700000000000);
    const restored = blockTemplateToStage(template, 1700000000100);

    expect(template.name).toBe(stage.name);
    expect(restored.id).toBe('journey-stage-1700000000100');
    expect(restored.name).toBe(stage.name);
    expect(restored.ambientLayers).toEqual(stage.ambientLayers);
    expect(restored.ambientLayers).not.toBe(stage.ambientLayers);
  });

  it('summarizes audible and silent blocks', () => {
    const audible = summarizeStageAudio({
      ...session.stages[0],
      binauralEnabled: true,
      binaural: { ...session.binaural, beatHz: 4 },
      ambientLayers: [{ ...layerCatalog[0], enabled: true, name: 'Rain' }],
      importedLayers: [{ id: 'custom', assetId: 'asset-1', name: 'Piano', enabled: true, volume: 0.4, stereo: 'center', movement: false, fade: false, loop: true, sourceType: 'imported' }],
    });

    expect(audible).toEqual(['4 Hz tone', 'Rain', '1 custom sound']);
    expect(summarizeStageAudio({ ...session.stages[0], binauralEnabled: false, ambientLayers: [], importedLayers: [] })).toEqual(['Silent block']);
  });

  it('updates a stage ambient layer immutably', () => {
    const stage: SessionStage = {
      ...session.stages[0],
      ambientLayers: session.ambientLayers.map((layer) => ({ ...layer })),
    };

    const updated = updateStageAmbientLayer(stage, 'rain', { volume: 0.72 });

    expect(updated.ambientLayers?.find((layer) => layer.id === 'rain')?.volume).toBe(0.72);
    expect(updated.ambientLayers).not.toBe(stage.ambientLayers);
  });

  it('keeps imported layers on templates for playback support', () => {
    const template: JourneyBlockTemplate = {
      id: 'template-1',
      name: 'Library rain block',
      durationMinutes: 12,
      description: 'Imported loop',
      binauralEnabled: false,
      binaural: session.binaural,
      ambientLayers: [],
      importedLayers: [{ id: 'custom', assetId: 'asset-1', name: 'Library rain', enabled: true, volume: 0.4, stereo: 'center', movement: false, fade: false, loop: true, sourceType: 'imported' }],
      createdAt: 1,
      updatedAt: 2,
    };

    const stage = blockTemplateToStage(template, 3);

    expect(stage.importedLayers?.[0]).toMatchObject({ assetId: 'asset-1', enabled: true });
    expect(stage.importedLayers).not.toBe(template.importedLayers);
  });
});
```

- [ ] **Step 2: Run the failing domain tests**

Run: `npm test -- src/domain/__tests__/journeyBlocks.test.ts`

Expected: FAIL because `src/domain/journeyBlocks.ts`, stage audio fields, and `JourneyBlockTemplate` do not exist.

- [ ] **Step 3: Extend shared types**

Update `SessionStage` and add `JourneyBlockTemplate` in `src/domain/types.ts`:

```ts
export interface SessionStage {
  id: string;
  name: string;
  durationMinutes: number;
  beatHz?: number;
  description?: string;
  triggers?: string[];
  binauralEnabled?: boolean;
  binaural?: BinauralSettings;
  ambientLayers?: AmbientLayer[];
  importedLayers?: ImportedMixSource[];
}

export interface JourneyBlockTemplate {
  id: string;
  name: string;
  durationMinutes: number;
  description?: string;
  binauralEnabled: boolean;
  binaural: BinauralSettings;
  ambientLayers: AmbientLayer[];
  importedLayers: ImportedMixSource[];
  createdAt: number;
  updatedAt: number;
}
```

- [ ] **Step 4: Implement Journey block helpers**

Create `src/domain/journeyBlocks.ts`:

```ts
import { cloneAmbientLayers, cloneImportedLayers } from './layerStudio';
import type { AmbientLayer, BinauralSettings, ImportedMixSource, JourneyBlockTemplate, SessionStage, SomniSession } from './types';

export interface ResolvedStageAudio {
  binauralEnabled: boolean;
  binaural: BinauralSettings;
  ambientLayers: AmbientLayer[];
  importedLayers: ImportedMixSource[];
}

export function cloneStageAudio(stage: SessionStage): Pick<SessionStage, 'binauralEnabled' | 'binaural' | 'ambientLayers' | 'importedLayers'> {
  return {
    binauralEnabled: stage.binauralEnabled,
    binaural: stage.binaural ? { ...stage.binaural } : undefined,
    ambientLayers: stage.ambientLayers ? cloneAmbientLayers(stage.ambientLayers) : undefined,
    importedLayers: stage.importedLayers ? cloneImportedLayers(stage.importedLayers) : undefined,
  };
}

export function resolveStageAudio(session: SomniSession, stage: SessionStage): ResolvedStageAudio {
  const parentBinaural = { ...session.binaural, beatHz: stage.beatHz ?? session.binaural.beatHz };
  return {
    binauralEnabled: stage.binauralEnabled ?? session.binauralEnabled ?? true,
    binaural: stage.binaural ? { ...stage.binaural } : parentBinaural,
    ambientLayers: cloneAmbientLayers(stage.ambientLayers ?? session.ambientLayers),
    importedLayers: cloneImportedLayers(stage.importedLayers ?? session.importedLayers ?? []),
  };
}

export function createDefaultJourneyStage(session: SomniSession, createdAt = Date.now()): SessionStage {
  return {
    id: `journey-stage-${createdAt}`,
    name: 'Ambient Hold',
    durationMinutes: 10,
    beatHz: session.binaural.beatHz,
    description: 'Continue softly',
    binauralEnabled: session.binauralEnabled ?? true,
    binaural: { ...session.binaural },
    ambientLayers: cloneAmbientLayers(session.ambientLayers),
    importedLayers: cloneImportedLayers(session.importedLayers ?? []),
  };
}

export function stageToBlockTemplate(stage: SessionStage, createdAt = Date.now()): JourneyBlockTemplate {
  return {
    id: `journey-block-${createdAt}`,
    name: stage.name.trim() || 'Untitled block',
    durationMinutes: stage.durationMinutes,
    description: stage.description,
    binauralEnabled: stage.binauralEnabled ?? true,
    binaural: stage.binaural ? { ...stage.binaural } : {
      baseHz: 180,
      beatHz: stage.beatHz ?? 4,
      stereoSeparation: 0.9,
      leftVolume: 0.55,
      rightVolume: 0.55,
      masterVolume: 0.42,
      organicMode: 'gentle',
      driftAmount: 0.05,
      driftSpeed: 0.04,
      randomization: 0.02,
    },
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
  if (stage.binauralEnabled ?? true) {
    labels.push(`${stage.binaural?.beatHz ?? stage.beatHz ?? 4} Hz tone`);
  }
  labels.push(...(stage.ambientLayers ?? []).filter((layer) => layer.enabled).slice(0, 2).map((layer) => layer.name));
  const customCount = (stage.importedLayers ?? []).filter((layer) => layer.enabled).length;
  if (customCount > 0) labels.push(`${customCount} custom sound${customCount === 1 ? '' : 's'}`);
  return labels.length > 0 ? labels : ['Silent block'];
}
```

- [ ] **Step 5: Run domain tests**

Run: `npm test -- src/domain/__tests__/journeyBlocks.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit domain work**

Run:

```bash
git add src/domain/types.ts src/domain/journeyBlocks.ts src/domain/__tests__/journeyBlocks.test.ts
git commit -m "feat: add journey block audio helpers"
```

---

### Task 2: Timeline Stage Boundaries And Audio Playback Resolution

**Files:**
- Modify: `src/domain/timeline.ts`
- Modify: `src/domain/__tests__/timeline.test.ts`
- Modify: `src/audio/SomniAudioEngine.ts`
- Modify: `src/audio/__tests__/SomniAudioEngine.test.ts`

- [ ] **Step 1: Add failing timeline boundary tests**

Append to `src/domain/__tests__/timeline.test.ts`:

```ts
import { resolveTimelineBoundaries } from '../timeline';

it('returns millisecond offsets for stage changes after the first stage', () => {
  expect(resolveTimelineBoundaries(stages)).toEqual([
    { stage: stages[1], stageIndex: 1, delayMs: 600000 },
    { stage: stages[2], stageIndex: 2, delayMs: 1500000 },
  ]);
});

it('clamps negative stage durations to zero for boundary scheduling', () => {
  const oddStages: SessionStage[] = [
    { id: 'a', name: 'A', durationMinutes: -1 },
    { id: 'b', name: 'B', durationMinutes: 2 },
  ];

  expect(resolveTimelineBoundaries(oddStages)).toEqual([{ stage: oddStages[1], stageIndex: 1, delayMs: 0 }]);
});
```

- [ ] **Step 2: Implement boundary helper**

Add to `src/domain/timeline.ts`:

```ts
export interface TimelineBoundary {
  stage: SessionStage;
  stageIndex: number;
  delayMs: number;
}

export function resolveTimelineBoundaries(stages: SessionStage[]): TimelineBoundary[] {
  let delayMs = 0;
  return stages.slice(0, -1).map((stage, index) => {
    delayMs += Math.max(0, stage.durationMinutes) * 60_000;
    return { stage: stages[index + 1], stageIndex: index + 1, delayMs };
  });
}
```

- [ ] **Step 3: Run timeline tests**

Run: `npm test -- src/domain/__tests__/timeline.test.ts`

Expected: PASS.

- [ ] **Step 4: Add failing audio engine tests for block-level Journey changes**

Append to `src/audio/__tests__/SomniAudioEngine.test.ts`:

```ts
it('applies stage-level ambience at journey boundaries', async () => {
  jest.useFakeTimers();
  const sessions = require('../../data/presets');
  const base = sessions.journeyPresets[0];
  const created: string[] = [];
  const engine = createSomniAudioEngine({
    createPlayer: (source) => {
      created.push(String(source));
      return new FakePlayer();
    },
    resolveToneSource: (settings) => `tone:${settings.beatHz}`,
    resolveLayerSource: (layer) => layer.id,
    resolveImportedSource: (layer) => layer.assetId,
  });

  await engine.play({
    ...base,
    stages: [
      { ...base.stages[0], durationMinutes: 1, ambientLayers: base.ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' })) },
      { ...base.stages[1], ambientLayers: base.ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'pink-noise' })) },
    ],
  });

  expect(created).toContain('rain');
  expect(created).not.toContain('pink-noise');

  jest.advanceTimersByTime(60000);
  await Promise.resolve();

  expect(created).toContain('pink-noise');
  jest.useRealTimers();
});

it('uses stage-level binaural settings instead of parent beat only', async () => {
  jest.useFakeTimers();
  const sessions = require('../../data/presets');
  const base = sessions.journeyPresets[0];
  const tones: string[] = [];
  const engine = createSomniAudioEngine({
    createPlayer: (source) => {
      tones.push(String(source));
      return new FakePlayer();
    },
    resolveToneSource: (settings) => `tone:${settings.beatHz}:${settings.masterVolume}`,
    resolveLayerSource: (layer) => layer.id,
    resolveImportedSource: (layer) => layer.assetId,
  });

  await engine.play({
    ...base,
    stages: [
      { ...base.stages[0], durationMinutes: 1, binaural: { ...base.binaural, beatHz: 6, masterVolume: 0.4 } },
      { ...base.stages[1], binaural: { ...base.binaural, beatHz: 2, masterVolume: 0.1 } },
    ],
  });

  expect(tones).toContain('tone:6:0.4');

  jest.advanceTimersByTime(60000);
  await Promise.resolve();

  expect(tones).toContain('tone:2:0.1');
  jest.useRealTimers();
});
```

- [ ] **Step 5: Resolve active stage audio in the engine**

Update imports in `src/audio/SomniAudioEngine.ts`:

```ts
import { resolveStageAudio } from '../domain/journeyBlocks';
import { resolveTimelineBoundaries } from '../domain/timeline';
```

Replace the stage-only tone scheduling block with a local helper inside `play(session)`:

```ts
const playStageAudio = (stage = session.stages[0], crossfadeTone = false): Set<string> => {
  const stageAudio = session.mode === 'journey' && stage ? resolveStageAudio(session, stage) : {
    binauralEnabled: session.binauralEnabled ?? true,
    binaural: { ...session.binaural, beatHz: stageBeatHz(session, stage?.beatHz) },
    ambientLayers: session.ambientLayers,
    importedLayers: session.importedLayers ?? [],
  };
  const stageKeys = new Set<string>();
  if (stageAudio.binauralEnabled) {
    const previousToneKey = activeToneKey;
    const nextToneKey = startTone(stageAudio.binaural, crossfadeTone);
    stageKeys.add(nextToneKey);
    if (previousToneKey !== nextToneKey) stageKeys.add(previousToneKey);
  }
  stageAudio.ambientLayers.filter((layer) => layer.enabled).forEach((layer) => {
    const key = `layer:${layer.id}`;
    const wasActive = activePlayerKeys.has(key);
    const existing = players.get(key);
    const source = dependencies.resolveLayerSource(layer);
    const player = getPlayer(key, source);
    player.loop = true;
    const targetVolume = Math.max(0, Math.min(1, layer.volume));
    const retained = wasActive && existing?.source === source;
    if (!retained) player.play();
    setLayerVolume(player, targetVolume, retained, layer.fade && !retained);
    stageKeys.add(key);
  });
  stageAudio.importedLayers.filter((layer) => layer.enabled).forEach((layer) => {
    if (!dependencies.resolveImportedSource) throw new Error(`Missing imported audio resolver for ${layer.name}.`);
    const key = `imported:${layer.id}`;
    const source = dependencies.resolveImportedSource(layer);
    const wasActive = activePlayerKeys.has(key);
    const existing = players.get(key);
    const player = getPlayer(key, source);
    player.loop = layer.loop;
    const targetVolume = Math.max(0, Math.min(1, layer.volume));
    const retained = wasActive && existing?.source === source;
    if (!retained) player.play();
    setLayerVolume(player, targetVolume, retained, layer.fade && !retained);
    stageKeys.add(key);
  });
  return stageKeys;
};
```

Call it once at the start and at Journey boundaries:

```ts
const firstStage = session.stages[0];
const activeKeys = playStageAudio(firstStage, false);

if (session.mode === 'journey') {
  resolveTimelineBoundaries(session.stages).forEach((boundary) => {
    schedule(() => {
      const stageKeys = playStageAudio(boundary.stage, true);
      players.forEach(({ player }, key) => {
        if (!stageKeys.has(key) && activePlayerKeys.has(key)) fadeOutAndPause(player);
      });
      activePlayerKeys = stageKeys;
    }, boundary.delayMs);
  });
}
```

Replace the inactive-player cleanup near the end of `play(session)` with:

```ts
players.forEach(({ player }, key) => {
  if (!activeKeys.has(key) && activePlayerKeys.has(key)) fadeOutAndPause(player);
});
activePlayerKeys = activeKeys;
```

Then remove the old `shouldPlayTone` variable, stage-only tone scheduling, and duplicated top-level ambient/imported layer loops from `play(session)` so all playback flows through `playStageAudio`.

- [ ] **Step 6: Run focused audio tests**

Run: `npm test -- src/audio/__tests__/SomniAudioEngine.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit playback work**

Run:

```bash
git add src/domain/timeline.ts src/domain/__tests__/timeline.test.ts src/audio/SomniAudioEngine.ts src/audio/__tests__/SomniAudioEngine.test.ts
git commit -m "feat: play journey block audio at stage boundaries"
```

---

### Task 3: Store Saved Journey Block Templates

**Files:**
- Modify: `src/store/useSomniStore.ts`
- Test: `src/store/__tests__/journeyBlocksStore.test.ts`

- [ ] **Step 1: Write failing store tests**

Create `src/store/__tests__/journeyBlocksStore.test.ts`:

```ts
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

jest.mock('../../audio/nativeAudioEngine', () => ({
  somniAudioEngine: { play: jest.fn(async () => undefined), pause: jest.fn(async () => undefined), stop: jest.fn(async () => undefined), fadeOut: jest.fn(async () => undefined) },
}));

import { journeyPresets } from '../../data/presets';
import { useSomniStore } from '../useSomniStore';

describe('Journey block store actions', () => {
  beforeEach(() => {
    useSomniStore.setState(useSomniStore.getInitialState(), true);
    jest.clearAllMocks();
  });

  it('saves a stage as a reusable journey block template', () => {
    const stage = {
      ...journeyPresets[0].stages[0],
      binauralEnabled: true,
      binaural: { ...journeyPresets[0].binaural, beatHz: 4 },
      ambientLayers: journeyPresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' })),
    };

    const template = useSomniStore.getState().saveJourneyBlockTemplate(stage);

    expect(template.name).toBe(stage.name);
    expect(useSomniStore.getState().journeyBlockTemplates).toHaveLength(1);
    expect(useSomniStore.getState().journeyBlockTemplates[0].ambientLayers).not.toBe(stage.ambientLayers);
  });

  it('converts a saved block template into a new stage', () => {
    const template = useSomniStore.getState().saveJourneyBlockTemplate({
      ...journeyPresets[0].stages[0],
      binauralEnabled: false,
      binaural: { ...journeyPresets[0].binaural, beatHz: 2 },
      ambientLayers: [],
    });

    const stage = useSomniStore.getState().createStageFromJourneyBlockTemplate(template.id, 1700000000000);

    expect(stage).toMatchObject({ id: 'journey-stage-1700000000000', name: template.name, binauralEnabled: false });
    expect(stage?.ambientLayers).toEqual([]);
  });

  it('migrates old persisted state with no journey block templates', () => {
    const migrated = useSomniStore.persist.getOptions().migrate?.({ sessions: [], settings: { defaultMinutes: 20 } }, 4) as ReturnType<typeof useSomniStore.getState>;

    expect(migrated.journeyBlockTemplates).toEqual([]);
  });
});
```

- [ ] **Step 2: Add store types and actions**

Update imports in `src/store/useSomniStore.ts`:

```ts
import { blockTemplateToStage, stageToBlockTemplate } from '../domain/journeyBlocks';
import type { AmbientLayer, BinauralSettings, CustomTrigger, ImportedMixSource, JournalEntry, JourneyBlockTemplate, LayerMixDraft, LayerStudioStatus, ListeningRecord, ManagedAudioAsset, SessionStage, SomniSession } from '../domain/types';
```

Add to `SomniState`:

```ts
journeyBlockTemplates: JourneyBlockTemplate[];
saveJourneyBlockTemplate: (stage: SessionStage) => JourneyBlockTemplate;
deleteJourneyBlockTemplate: (id: string) => void;
createStageFromJourneyBlockTemplate: (id: string, createdAt?: number) => SessionStage | null;
```

Add initial state and actions:

```ts
journeyBlockTemplates: [],
saveJourneyBlockTemplate: (stage) => {
  const template = stageToBlockTemplate(stage, Date.now());
  set((state) => ({ journeyBlockTemplates: [template, ...state.journeyBlockTemplates.filter((item) => item.name !== template.name)] }));
  return template;
},
deleteJourneyBlockTemplate: (id) => set((state) => ({ journeyBlockTemplates: state.journeyBlockTemplates.filter((template) => template.id !== id) })),
createStageFromJourneyBlockTemplate: (id, createdAt = Date.now()) => {
  const template = get().journeyBlockTemplates.find((item) => item.id === id);
  return template ? blockTemplateToStage(template, createdAt) : null;
},
```

Update `migrate`:

```ts
journeyBlockTemplates: state.journeyBlockTemplates ?? [],
```

Update `partialize` to persist templates:

```ts
partialize: ({ sessions, layers, savedSessionIds, history, journal, customTriggers, settings, layerDraft, managedAudioAssets, journeyBlockTemplates }) => ({ sessions, layers, savedSessionIds, history, journal, customTriggers, settings, layerDraft, managedAudioAssets, journeyBlockTemplates }),
```

- [ ] **Step 3: Run store tests**

Run: `npm test -- src/store/__tests__/journeyBlocksStore.test.ts`

Expected: PASS.

- [ ] **Step 4: Commit store template work**

Run:

```bash
git add src/store/useSomniStore.ts src/store/__tests__/journeyBlocksStore.test.ts
git commit -m "feat: persist journey block templates"
```

---

### Task 4: Compact Journey Block Editor Component

**Files:**
- Create: `src/components/JourneyBlockEditor.tsx`

- [ ] **Step 1: Create editor component**

Create `src/components/JourneyBlockEditor.tsx`:

```tsx
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Body, Chip, Label, PrimaryButton, Surface } from './ui';
import { summarizeStageAudio, updateStageAmbientLayer } from '../domain/journeyBlocks';
import type { AmbientLayer, BinauralSettings, JourneyBlockTemplate, SessionStage } from '../domain/types';
import { useSomniTheme } from '../theme/ThemeProvider';
import type { SomniTheme } from '../theme/themes';
import { radii } from '../theme/tokens';

interface JourneyBlockEditorProps {
  stage: SessionStage;
  templates: JourneyBlockTemplate[];
  onChange: (stage: SessionStage) => void;
  onSaveTemplate: (stage: SessionStage) => void;
  onAddTemplate: (templateId: string) => void;
}

const beatPresets = [
  ['Deep', 2],
  ['Dream', 4],
  ['Drift', 6],
  ['Relax', 8],
] as const;

function ensureBinaural(stage: SessionStage): BinauralSettings {
  return stage.binaural ?? {
    baseHz: 180,
    beatHz: stage.beatHz ?? 4,
    stereoSeparation: 0.9,
    leftVolume: 0.55,
    rightVolume: 0.55,
    masterVolume: 0.42,
    organicMode: 'gentle',
    driftAmount: 0.05,
    driftSpeed: 0.04,
    randomization: 0.02,
  };
}

export function JourneyBlockEditor({ stage, templates, onChange, onSaveTemplate, onAddTemplate }: JourneyBlockEditorProps) {
  const theme = useSomniTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const binaural = ensureBinaural(stage);
  const layers = stage.ambientLayers ?? [];
  const summary = summarizeStageAudio(stage).join(' · ');

  const patchBinaural = (patch: Partial<BinauralSettings>) => {
    const next = { ...binaural, ...patch };
    onChange({ ...stage, binaural: next, beatHz: next.beatHz });
  };

  const updateLayer = (id: string, patch: Partial<AmbientLayer>) => onChange(updateStageAmbientLayer(stage, id, patch));

  return (
    <Surface style={styles.editor}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Label>Selected Block</Label>
          <Text style={styles.summary}>{summary}</Text>
        </View>
        <Pressable style={styles.saveTemplate} onPress={() => onSaveTemplate(stage)}>
          <Ionicons name="bookmark-outline" size={17} color={theme.colors.primary} />
          <Text style={styles.saveTemplateText}>Save block</Text>
        </Pressable>
      </View>

      <TextInput value={stage.name} onChangeText={(name) => onChange({ ...stage, name })} style={styles.input} placeholder="Block name" placeholderTextColor={theme.colors.faint} />
      <TextInput value={stage.description ?? ''} onChangeText={(description) => onChange({ ...stage, description })} style={[styles.input, styles.description]} placeholder="Block description" placeholderTextColor={theme.colors.faint} multiline />

      <View style={styles.rowBetween}>
        <View>
          <Text style={styles.cardTitle}>Binaural tone</Text>
          <Body muted>{stage.binauralEnabled === false ? 'Tone disabled for this block' : `${binaural.beatHz} Hz at ${Math.round(binaural.masterVolume * 100)}%`}</Body>
        </View>
        <Switch value={stage.binauralEnabled ?? true} onValueChange={(binauralEnabled) => onChange({ ...stage, binauralEnabled })} />
      </View>

      <View style={styles.chips}>
        {beatPresets.map(([label, beatHz]) => <Chip key={label} label={`${label} ${beatHz} Hz`} selected={binaural.beatHz === beatHz} onPress={() => patchBinaural({ beatHz })} />)}
      </View>

      <Text style={styles.sliderLabel}>Carrier {Math.round(binaural.baseHz)} Hz</Text>
      <Slider minimumValue={120} maximumValue={260} value={binaural.baseHz} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.border} thumbTintColor={theme.colors.primary} onValueChange={(baseHz) => patchBinaural({ baseHz: Math.round(baseHz) })} />
      <Text style={styles.sliderLabel}>Tone volume {Math.round(binaural.masterVolume * 100)}%</Text>
      <Slider minimumValue={0} maximumValue={1} value={binaural.masterVolume} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.border} thumbTintColor={theme.colors.primary} onValueChange={(masterVolume) => patchBinaural({ masterVolume })} />

      <Label>Ambience in this block</Label>
      <ScrollView style={styles.layers} nestedScrollEnabled>
        {layers.map((layer) => (
          <View key={layer.id} style={styles.layerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{layer.name}</Text>
              <Text style={styles.detail}>{Math.round(layer.volume * 100)}% · {layer.stereo}</Text>
            </View>
            <Switch value={layer.enabled} onValueChange={(enabled) => updateLayer(layer.id, { enabled })} />
            <Slider style={styles.layerSlider} minimumValue={0} maximumValue={1} value={layer.volume} minimumTrackTintColor={theme.colors.primary} maximumTrackTintColor={theme.colors.border} thumbTintColor={theme.colors.primary} onValueChange={(volume) => updateLayer(layer.id, { volume })} />
          </View>
        ))}
      </ScrollView>

      {templates.length > 0 && <Label>Saved blocks</Label>}
      <View style={styles.chips}>
        {templates.map((template) => <Chip key={template.id} label={template.name} selected={false} onPress={() => onAddTemplate(template.id)} />)}
      </View>
      <PrimaryButton icon="checkmark-circle-outline" onPress={() => onChange(stage)}>Apply block changes</PrimaryButton>
    </Surface>
  );
}

const makeStyles = (theme: SomniTheme) => StyleSheet.create({
  editor: { gap: 14, borderRadius: radii.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summary: { color: theme.colors.muted, marginTop: 4, fontSize: 12 },
  saveTemplate: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderRadius: radii.sm, borderWidth: 1, borderColor: theme.colors.border },
  saveTemplateText: { color: theme.colors.primary, fontWeight: '700', fontSize: 12 },
  input: { color: theme.colors.text, borderWidth: 1, borderColor: theme.colors.border, borderRadius: radii.md, paddingHorizontal: 12, paddingVertical: 10 },
  description: { minHeight: 76, textAlignVertical: 'top' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  cardTitle: { color: theme.colors.text, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sliderLabel: { color: theme.colors.muted, fontSize: 12 },
  layers: { maxHeight: 310 },
  layerRow: { gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  detail: { color: theme.colors.muted, fontSize: 12, marginTop: 2 },
  layerSlider: { width: '100%' },
});
```

- [ ] **Step 2: Run typecheck**

Run: `npm run typecheck`

Expected: PASS.

- [ ] **Step 3: Commit editor component**

Run:

```bash
git add src/components/JourneyBlockEditor.tsx
git commit -m "feat: add journey block editor"
```

---

### Task 5: Journey Screen Integration

**Files:**
- Modify: `app/(tabs)/journey.tsx`

- [ ] **Step 1: Initialize stages with copied block audio**

Replace local preset selection setup in `app/(tabs)/journey.tsx`:

```tsx
import { JourneyBlockEditor } from '../../src/components/JourneyBlockEditor';
import { createDefaultJourneyStage, resolveStageAudio, summarizeStageAudio } from '../../src/domain/journeyBlocks';
```

Add:

```tsx
const preparePresetStages = (session: SomniSession) => session.stages.map((stage) => {
  const audio = resolveStageAudio(session, stage);
  return {
    ...stage,
    binauralEnabled: audio.binauralEnabled,
    binaural: audio.binaural,
    ambientLayers: audio.ambientLayers,
    importedLayers: audio.importedLayers,
  };
});
```

Initialize state:

```tsx
const [stages, setStages] = useState<SessionStage[]>(() => preparePresetStages(selected));
const [editingStageId, setEditingStageId] = useState<string | null>(stages[0]?.id ?? null);
const editingStage = stages.find((stage) => stage.id === editingStageId) ?? stages[0];
```

- [ ] **Step 2: Use store template actions**

Add selectors:

```tsx
const journeyBlockTemplates = useSomniStore((state) => state.journeyBlockTemplates);
const saveJourneyBlockTemplate = useSomniStore((state) => state.saveJourneyBlockTemplate);
const createStageFromJourneyBlockTemplate = useSomniStore((state) => state.createStageFromJourneyBlockTemplate);
```

Update `choose`:

```tsx
const choose = (id: string) => {
  const next = journeyPresets.find((item) => item.id === id)!;
  const nextStages = preparePresetStages(next);
  setSelectedId(id);
  setStages(nextStages);
  setEditingStageId(nextStages[0]?.id ?? null);
};
```

- [ ] **Step 3: Make timeline cards selectable and summarize sound content**

Wrap each `Surface` in a `Pressable`:

```tsx
<Pressable style={{ flex: 1 }} onPress={() => setEditingStageId(stage.id)}>
  <Surface style={[styles.stage, editingStageId === stage.id && styles.stageActive]}>
    <TextInput value={stage.name} onChangeText={(name) => update(stage.id, { name })} style={styles.stageName} />
    <Text style={styles.detail}>{stage.description}</Text>
    <View style={styles.summaryPills}>
      {summarizeStageAudio(stage).map((label) => <Text key={label} style={styles.summaryPill}>{label}</Text>)}
    </View>
    <View style={styles.controls}>...</View>
  </Surface>
</Pressable>
```

Add styles:

```ts
stageActive: { borderColor: theme.colors.primary, borderWidth: 1 },
summaryPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
summaryPill: { color: theme.colors.primary, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: theme.colors.surfaceSoft },
```

- [ ] **Step 4: Add new stages and saved templates**

Replace the Add stage action:

```tsx
<Pressable style={styles.add} onPress={() => {
  const nextStage = createDefaultJourneyStage(selected, Date.now());
  setStages((items) => [...items, nextStage]);
  setEditingStageId(nextStage.id);
}}>
```

Add editor below timeline:

```tsx
{editingStage && (
  <JourneyBlockEditor
    stage={editingStage}
    templates={journeyBlockTemplates}
    onChange={(nextStage) => update(nextStage.id, nextStage)}
    onSaveTemplate={(stage) => saveJourneyBlockTemplate(stage)}
    onAddTemplate={(templateId) => {
      const stage = createStageFromJourneyBlockTemplate(templateId);
      if (!stage) return;
      setStages((items) => [...items, stage]);
      setEditingStageId(stage.id);
    }}
  />
)}
```

- [ ] **Step 5: Save custom journeys with block audio**

Keep the existing `save` flow and include stage audio fields by saving `stages` directly:

```tsx
const save = () => saveSession({
  ...selected,
  id: `custom-${Date.now()}`,
  title: `${selected.title} Edit`,
  stages,
  durationMinutes: stages.reduce((sum, stage) => sum + stage.durationMinutes, 0),
  builtIn: false,
  favorite: true,
} as SomniSession);
```

- [ ] **Step 6: Run typecheck**

Run: `npm run typecheck`

Expected: PASS.

- [ ] **Step 7: Commit Journey UI integration**

Run:

```bash
git add app/(tabs)/journey.tsx
git commit -m "feat: edit audio on journey timeline blocks"
```

---

### Task 6: Journey Playback Store Smoke Coverage

**Files:**
- Modify: `src/store/__tests__/journeyBlocksStore.test.ts`

- [ ] **Step 1: Add active Journey playback smoke test**

Append to `src/store/__tests__/journeyBlocksStore.test.ts`:

```ts
import { somniAudioEngine } from '../../audio/nativeAudioEngine';

it('plays a saved custom journey with stage audio overrides intact', async () => {
  const base = journeyPresets[0];
  const custom = {
    ...base,
    id: 'custom-journey',
    title: 'Custom Journey',
    builtIn: false,
    favorite: true,
    stages: [
      {
        ...base.stages[0],
        binauralEnabled: true,
        binaural: { ...base.binaural, beatHz: 4, masterVolume: 0.3 },
        ambientLayers: base.ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' })),
      },
    ],
  };

  useSomniStore.getState().saveSession(custom);
  await useSomniStore.getState().startSession('custom-journey');

  const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
  expect(played.stages[0].binaural).toMatchObject({ beatHz: 4, masterVolume: 0.3 });
  expect(played.stages[0].ambientLayers.find((layer: { id: string }) => layer.id === 'rain').enabled).toBe(true);
});
```

- [ ] **Step 2: Run Journey store tests**

Run: `npm test -- src/store/__tests__/journeyBlocksStore.test.ts`

Expected: PASS.

- [ ] **Step 3: Commit smoke coverage**

Run:

```bash
git add src/store/__tests__/journeyBlocksStore.test.ts
git commit -m "test: cover saved journey block playback"
```

---

### Task 7: Full Verification

**Files:**
- Verify all changed files.

- [ ] **Step 1: Run Journey-focused tests**

Run:

```bash
npm test -- src/domain/__tests__/journeyBlocks.test.ts src/domain/__tests__/timeline.test.ts src/store/__tests__/journeyBlocksStore.test.ts src/audio/__tests__/SomniAudioEngine.test.ts
```

Expected: PASS.

- [ ] **Step 2: Run the full unit suite**

Run: `npm test`

Expected: PASS.

- [ ] **Step 3: Run TypeScript validation**

Run: `npm run typecheck`

Expected: PASS.

- [ ] **Step 4: Build the web app**

Run: `npm run export:web`

Expected: PASS.

- [ ] **Step 5: Browser smoke test the Journey workflow**

Open `http://localhost:8081/journey` in the in-app browser and verify:

- Tapping a timeline block selects it and shows the editor.
- Editing name, description, duration, tone, and ambience updates only the selected block.
- The timeline card summary changes when ambience or binaural tone changes.
- Saving a block adds it to the saved block choices.
- Adding a saved block creates a new timeline node with copied audio settings.
- Saving the custom journey produces a favorite session.
- Playing the saved custom journey keeps the bottom mini player visible and changes stage sound at the configured stage boundary.
- Mobile viewport shows the selected block editor without hiding timeline controls.

- [ ] **Step 6: Commit verification fixes**

When verification changes files, run:

```bash
git add <fixed-files>
git commit -m "fix: polish journey block editing"
```

---

## Self-Review

**Spec coverage:** This plan covers tappable Journey blocks, compact per-block editing, binaural controls, built-in ambience, imported-layer data support, saved block templates, playback at stage boundaries, legacy journey fallback, and full verification. ASMR audio generation, flattened exports, cloud sync, and advanced waveform editing stay outside this first release slice.

**Placeholder scan:** The plan avoids empty work items and gives concrete tests, types, helper functions, UI wiring, commands, and expected outcomes for every task.

**Type consistency:** The plan consistently uses `SessionStage`, `JourneyBlockTemplate`, `resolveStageAudio`, `stageToBlockTemplate`, `blockTemplateToStage`, `journeyBlockTemplates`, and the existing Layer Studio clone helpers.
