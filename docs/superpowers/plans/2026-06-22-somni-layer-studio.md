# Somni Layer Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a real Layer Studio where users can preview, edit, import, optionally add binaural tone, and save replayable layered mixes.

**Architecture:** Extend the existing single audio-engine path so preview and saved playback share the same behavior. Add explicit Layer Studio domain objects for imported sources and draft state, then wire the Layers tab to store actions that play and save exact snapshots instead of mutable global layers.

**Tech Stack:** Expo Router, React Native, Zustand persist, AsyncStorage, expo-audio, expo-document-picker, expo-file-system, Jest, ts-jest.

---

## File Structure

- Modify `src/domain/types.ts` to add `ImportedMixSource`, `LayerMixDraft`, `ManagedAudioAsset`, `LayerStudioStatus`, and `binauralEnabled` on `SomniSession`.
- Create `src/domain/layerStudio.ts` for pure helpers: draft creation, source counting, empty-draft validation, mix-session snapshot creation, imported-source updates, and persisted-state migration.
- Create `src/domain/__tests__/layerStudio.test.ts` for draft/session snapshot and migration tests.
- Modify `src/audio/SomniAudioEngine.ts` so tone playback is optional and imported sources resolve through the same player lifecycle as built-in sources.
- Modify `src/audio/audioAssets.ts` to resolve built-in `AmbientLayer` sources only and reject unknown built-in layer ids instead of silently playing rain.
- Modify `src/audio/nativeAudioEngine.ts` to add `resolveImportedSource`.
- Modify `src/audio/__tests__/SomniAudioEngine.test.ts` for optional tone, imported source, and live-edit player cleanup tests.
- Create `src/audio/importedAudioLibrary.ts` for import persistence and platform-specific asset resolution.
- Create `src/audio/__tests__/importedAudioLibrary.test.ts` for validation and no-state-change failure coverage using injected storage fakes.
- Modify `src/store/useSomniStore.ts` to own `layerDraft`, import metadata, preview status, preview controls, save actions, and saved snapshot playback.
- Create `src/store/__tests__/layerStudioStore.test.ts` for store-level saved snapshot playback and empty-preview behavior using a mocked engine.
- Replace `app/(tabs)/layers.tsx` with the Layer Studio transport, binaural card, built-in mixer, imported-source mixer, import action, and save modal.
- Modify `app/(tabs)/asmr.tsx` to label generated ASMR as a plan and make save copy explicit that no whisper audio is generated.

---

### Task 1: Domain Model And Pure Layer Studio Helpers

**Files:**
- Modify: `src/domain/types.ts`
- Create: `src/domain/layerStudio.ts`
- Test: `src/domain/__tests__/layerStudio.test.ts`

- [ ] **Step 1: Write failing domain tests**

Add `src/domain/__tests__/layerStudio.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the failing tests**

Run: `npm test -- src/domain/__tests__/layerStudio.test.ts`

Expected: FAIL because `src/domain/layerStudio.ts` and new types do not exist.

- [ ] **Step 3: Add domain types**

Update `src/domain/types.ts`:

```ts
export type SessionMode = 'simple' | 'journey' | 'layers' | 'breathing' | 'asmr';
export type OrganicMode = 'static' | 'gentle' | 'natural' | 'dream';
export type StereoPosition = 'left' | 'center' | 'right';
export type LayerStudioStatus = 'ready' | 'playing' | 'paused' | 'saving' | 'error';

export interface ManagedAudioAsset {
  id: string;
  name: string;
  uri: string;
  mimeType?: string;
  size?: number;
  createdAt: number;
  temporary?: boolean;
}

export interface ImportedMixSource {
  id: string;
  assetId: string;
  name: string;
  enabled: boolean;
  volume: number;
  stereo: StereoPosition;
  movement: boolean;
  fade: boolean;
  loop: boolean;
  sourceType: 'imported';
}

export interface LayerMixDraft {
  id: string;
  name: string;
  builtInLayers: AmbientLayer[];
  importedLayers: ImportedMixSource[];
  binauralEnabled: boolean;
  binaural: BinauralSettings;
  durationMinutes: number;
  fade: FadeSettings;
  updatedAt: number;
}
```

Also add `binauralEnabled?: boolean` and `importedLayers?: ImportedMixSource[]` to `SomniSession`.

- [ ] **Step 4: Implement pure helpers**

Create `src/domain/layerStudio.ts`:

```ts
import type { AmbientLayer, BinauralSettings, FadeSettings, ImportedMixSource, LayerMixDraft, SomniSession } from './types';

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

export function createLayerMixSession(draft: LayerMixDraft, createdAt = Date.now()): SomniSession {
  const title = draft.name.trim() || 'Untitled mix';
  return {
    id: `layer-mix-${createdAt}`,
    title,
    subtitle: `${getEnabledSourceCount(draft)} source${getEnabledSourceCount(draft) === 1 ? '' : 's'} layered for sleep`,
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
```

- [ ] **Step 5: Run domain tests**

Run: `npm test -- src/domain/__tests__/layerStudio.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit domain work**

Run:

```bash
git add src/domain/types.ts src/domain/layerStudio.ts src/domain/__tests__/layerStudio.test.ts
git commit -m "feat: add layer studio domain model"
```

---

### Task 2: Audio Engine Supports Optional Tone And Imported Sources

**Files:**
- Modify: `src/audio/SomniAudioEngine.ts`
- Modify: `src/audio/audioAssets.ts`
- Modify: `src/audio/nativeAudioEngine.ts`
- Test: `src/audio/__tests__/SomniAudioEngine.test.ts`

- [ ] **Step 1: Add failing audio engine tests**

Append these tests to `src/audio/__tests__/SomniAudioEngine.test.ts`:

```ts
it('skips tone playback when binauralEnabled is false', async () => {
  const players: FakePlayer[] = [];
  const toneResolver = jest.fn(() => 101);
  const engine = createSomniAudioEngine({
    createPlayer: () => { const player = new FakePlayer(); players.push(player); return player; },
    resolveToneSource: toneResolver,
    resolveLayerSource: () => 201,
    resolveImportedSource: () => 'file:///custom.m4a',
  });

  await engine.play({
    ...simplePresets[0],
    binauralEnabled: false,
    ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' })),
  });

  expect(toneResolver).not.toHaveBeenCalled();
  expect(players).toHaveLength(1);
  expect(players[0].loop).toBe(true);
  await engine.stop();
});

it('plays imported sources through stable imported layer keys', async () => {
  const sources: AudioSourceRef[] = [];
  const engine = createSomniAudioEngine({
    createPlayer: (source) => { sources.push(source); return new FakePlayer(); },
    resolveToneSource: () => 101,
    resolveLayerSource: () => 201,
    resolveImportedSource: (layer) => `asset:${layer.assetId}`,
  });

  await engine.play({
    ...simplePresets[0],
    binauralEnabled: false,
    ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })),
    importedLayers: [{
      id: 'imported-1',
      assetId: 'asset-1',
      name: 'Soft piano',
      enabled: true,
      volume: 0.4,
      stereo: 'right',
      movement: false,
      fade: false,
      loop: false,
      sourceType: 'imported',
    }],
  });

  expect(sources).toEqual(['asset:asset-1']);
  await engine.stop();
});

it('pauses sources that are removed during live edits', async () => {
  const players: Record<string, FakePlayer> = {};
  let currentSource = '';
  const engine = createSomniAudioEngine({
    createPlayer: (source) => {
      const player = new FakePlayer();
      players[String(source)] = player;
      currentSource = String(source);
      return player;
    },
    resolveToneSource: () => 101,
    resolveLayerSource: (layer) => layer.id,
    resolveImportedSource: (layer) => layer.assetId,
  });

  await engine.play({ ...simplePresets[0], binauralEnabled: false, ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: layer.id === 'rain' })) });
  expect(currentSource).toBe('rain');

  await engine.play({ ...simplePresets[0], binauralEnabled: false, ambientLayers: simplePresets[0].ambientLayers.map((layer) => ({ ...layer, enabled: false })) });
  expect(players.rain.pauseCalls).toBe(1);
  await engine.stop();
});
```

- [ ] **Step 2: Run the failing audio tests**

Run: `npm test -- src/audio/__tests__/SomniAudioEngine.test.ts`

Expected: FAIL because `resolveImportedSource`, `binauralEnabled`, and imported source handling are missing.

- [ ] **Step 3: Extend audio dependencies and playback**

Update `src/audio/SomniAudioEngine.ts`:

```ts
import type { AmbientLayer, BinauralSettings, ImportedMixSource, SomniSession } from '../domain/types';

interface AudioDependencies {
  createPlayer(source: AudioSourceRef): ManagedAudioPlayer;
  resolveToneSource(settings: BinauralSettings): AudioSourceRef;
  resolveLayerSource(layer: AmbientLayer): AudioSourceRef;
  resolveImportedSource(layer: ImportedMixSource): AudioSourceRef;
}
```

Inside `play(session)`, replace unconditional tone start with:

```ts
const firstStage = session.stages[0];
if (session.binauralEnabled ?? true) {
  activeKeys.add(startTone({ ...session.binaural, beatHz: firstStage?.beatHz ?? session.binaural.beatHz }, false));
}
```

Wrap stage scheduling with the same flag:

```ts
if (session.binauralEnabled ?? true) {
  session.stages.slice(0, -1).forEach(...);
}
```

After built-in layer playback, add:

```ts
(session.importedLayers ?? []).filter((layer) => layer.enabled).forEach((layer) => {
  const key = `imported:${layer.id}`;
  const player = getPlayer(key, dependencies.resolveImportedSource(layer));
  player.loop = layer.loop;
  const targetVolume = Math.max(0, Math.min(1, layer.volume));
  player.volume = layer.fade ? 0 : targetVolume;
  player.play();
  if (layer.fade) rampVolume(player, 0, targetVolume, 2000);
  activeKeys.add(key);
});
```

- [ ] **Step 4: Tighten asset resolution and native adapter**

Update `src/audio/audioAssets.ts`:

```ts
export function resolveLayerSource(layer: AmbientLayer): number {
  const variants = ambient[layer.id];
  if (!variants) throw new Error(`Missing bundled audio for ${layer.name}.`);
  if (layer.movement) return variants.move;
  return variants[layer.stereo];
}
```

Update `src/audio/nativeAudioEngine.ts`:

```ts
import { resolveImportedAudioSource } from './importedAudioLibrary';

export const somniAudioEngine = createSomniAudioEngine({
  createPlayer: (source) => createAudioPlayer(source, { keepAudioSessionActive: true }),
  resolveToneSource: createRenderedToneSource,
  resolveLayerSource,
  resolveImportedSource: resolveImportedAudioSource,
});
```

- [ ] **Step 5: Run audio tests**

Run: `npm test -- src/audio/__tests__/SomniAudioEngine.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit audio engine work**

Run:

```bash
git add src/audio/SomniAudioEngine.ts src/audio/audioAssets.ts src/audio/nativeAudioEngine.ts src/audio/__tests__/SomniAudioEngine.test.ts
git commit -m "feat: play optional and imported layer sources"
```

---

### Task 3: Imported Audio Library

**Files:**
- Create: `src/audio/importedAudioLibrary.ts`
- Test: `src/audio/__tests__/importedAudioLibrary.test.ts`

- [ ] **Step 1: Write failing imported library tests**

Create `src/audio/__tests__/importedAudioLibrary.test.ts`:

```ts
import { createImportedAudioLibrary } from '../importedAudioLibrary';

describe('importedAudioLibrary', () => {
  it('rejects non-audio picker assets', async () => {
    const library = createImportedAudioLibrary({
      now: () => 123,
      createId: () => 'asset-1',
      platform: 'native',
      copyToLibrary: jest.fn(),
      saveWebBlob: jest.fn(),
      resolveWebBlob: jest.fn(),
    });

    await expect(library.importAudio({ name: 'notes.txt', uri: 'file:///notes.txt', mimeType: 'text/plain' })).rejects.toThrow('audio file');
  });

  it('copies native audio imports into Somni-owned storage', async () => {
    const copyToLibrary = jest.fn(async () => 'file:///somni/audio/asset-1.m4a');
    const library = createImportedAudioLibrary({
      now: () => 123,
      createId: () => 'asset-1',
      platform: 'native',
      copyToLibrary,
      saveWebBlob: jest.fn(),
      resolveWebBlob: jest.fn(),
    });

    const asset = await library.importAudio({ name: 'rain.m4a', uri: 'file:///cache/rain.m4a', mimeType: 'audio/mp4', size: 2048 });

    expect(copyToLibrary).toHaveBeenCalledWith('file:///cache/rain.m4a', 'asset-1', 'rain.m4a');
    expect(asset).toEqual({ id: 'asset-1', name: 'rain.m4a', uri: 'file:///somni/audio/asset-1.m4a', mimeType: 'audio/mp4', size: 2048, createdAt: 123, temporary: false });
  });

  it('marks web imports temporary when durable blob storage is unavailable', async () => {
    const library = createImportedAudioLibrary({
      now: () => 123,
      createId: () => 'asset-1',
      platform: 'web',
      copyToLibrary: jest.fn(),
      saveWebBlob: jest.fn(async () => null),
      resolveWebBlob: jest.fn(),
    });

    const asset = await library.importAudio({ name: 'piano.mp3', uri: 'blob:local', mimeType: 'audio/mpeg' });

    expect(asset.temporary).toBe(true);
    expect(asset.uri).toBe('blob:local');
  });
});
```

- [ ] **Step 2: Run the failing imported library tests**

Run: `npm test -- src/audio/__tests__/importedAudioLibrary.test.ts`

Expected: FAIL because the module is missing.

- [ ] **Step 3: Implement imported audio library with injectable core**

Create `src/audio/importedAudioLibrary.ts`:

```ts
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import type { DocumentPickerAsset } from 'expo-document-picker';
import type { AudioSourceRef } from './SomniAudioEngine';
import type { ImportedMixSource, ManagedAudioAsset } from '../domain/types';

export interface ImportedAudioLibraryDeps {
  now(): number;
  createId(): string;
  platform: 'native' | 'web';
  copyToLibrary(sourceUri: string, assetId: string, name: string): Promise<string>;
  saveWebBlob(assetId: string, asset: Pick<DocumentPickerAsset, 'uri' | 'file'>): Promise<string | null>;
  resolveWebBlob(assetId: string): Promise<string | null> | string | null;
}

function isAudioAsset(asset: Pick<DocumentPickerAsset, 'name' | 'mimeType'>): boolean {
  const mimeType = asset.mimeType ?? '';
  const name = asset.name.toLowerCase();
  return mimeType.startsWith('audio/') || /\.(m4a|mp3|wav|aac|ogg|flac)$/i.test(name);
}

export function createImportedAudioLibrary(deps: ImportedAudioLibraryDeps) {
  return {
    async importAudio(asset: DocumentPickerAsset): Promise<ManagedAudioAsset> {
      if (!isAudioAsset(asset)) throw new Error('Please choose an audio file.');
      const id = deps.createId();
      if (deps.platform === 'web') {
        const durableUri = await deps.saveWebBlob(id, asset);
        return {
          id,
          name: asset.name,
          uri: durableUri ?? asset.uri,
          mimeType: asset.mimeType,
          size: asset.size,
          createdAt: deps.now(),
          temporary: !durableUri,
        };
      }
      const uri = await deps.copyToLibrary(asset.uri, id, asset.name);
      return { id, name: asset.name, uri, mimeType: asset.mimeType, size: asset.size, createdAt: deps.now(), temporary: false };
    },
  };
}

function extensionFor(name: string): string {
  const match = name.match(/\.[a-z0-9]+$/i);
  return match?.[0] ?? '.m4a';
}

async function copyToLibrary(sourceUri: string, assetId: string, name: string): Promise<string> {
  const directory = `${FileSystem.documentDirectory ?? ''}somni/imported-audio/`;
  await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  const destination = `${directory}${assetId}${extensionFor(name)}`;
  await FileSystem.copyAsync({ from: sourceUri, to: destination });
  return destination;
}

const webBlobs = new Map<string, string>();

async function saveWebBlob(assetId: string, asset: Pick<DocumentPickerAsset, 'uri' | 'file'>): Promise<string | null> {
  if (!asset.file || typeof URL === 'undefined') return null;
  const url = URL.createObjectURL(asset.file);
  webBlobs.set(assetId, url);
  return url;
}

export const importedAudioLibrary = createImportedAudioLibrary({
  now: () => Date.now(),
  createId: () => `asset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  platform: Platform.OS === 'web' ? 'web' : 'native',
  copyToLibrary,
  saveWebBlob,
  resolveWebBlob: (assetId) => webBlobs.get(assetId) ?? null,
});

export function resolveImportedAudioSource(layer: ImportedMixSource): AudioSourceRef {
  return layer.assetId;
}
```

During store implementation, `resolveImportedAudioSource` will be changed to read the persisted asset URI from a resolver map.

- [ ] **Step 4: Run imported library tests**

Run: `npm test -- src/audio/__tests__/importedAudioLibrary.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit imported library**

Run:

```bash
git add src/audio/importedAudioLibrary.ts src/audio/__tests__/importedAudioLibrary.test.ts
git commit -m "feat: add imported audio library"
```

---

### Task 4: Store Layer Draft, Preview, Save, And Snapshot Playback

**Files:**
- Modify: `src/store/useSomniStore.ts`
- Test: `src/store/__tests__/layerStudioStore.test.ts`
- Modify: `src/audio/importedAudioLibrary.ts`

- [ ] **Step 1: Write failing store tests**

Create `src/store/__tests__/layerStudioStore.test.ts`:

```ts
import { act } from 'react-test-renderer';
import { useSomniStore } from '../useSomniStore';
import { somniAudioEngine } from '../../audio/nativeAudioEngine';

jest.mock('../../audio/nativeAudioEngine', () => ({
  somniAudioEngine: { play: jest.fn(async () => undefined), pause: jest.fn(async () => undefined), stop: jest.fn(async () => undefined) },
}));

describe('Layer Studio store', () => {
  beforeEach(() => {
    useSomniStore.persist?.clearStorage?.();
    useSomniStore.setState(useSomniStore.getInitialState(), true);
    jest.clearAllMocks();
  });

  it('does not preview an empty draft', async () => {
    act(() => {
      useSomniStore.getState().layerDraft.builtInLayers.forEach((layer) => useSomniStore.getState().updateLayerDraftBuiltIn(layer.id, { enabled: false }));
    });

    await act(async () => {
      await useSomniStore.getState().startLayerPreview();
    });

    expect(somniAudioEngine.play).not.toHaveBeenCalled();
    expect(useSomniStore.getState().audioError).toBe('Add or enable a sound to begin.');
  });

  it('saves and replays a layer mix snapshot instead of current draft layers', async () => {
    await act(async () => {
      useSomniStore.getState().updateLayerDraftName('Saved Rain');
      useSomniStore.getState().updateLayerDraftBuiltIn('rain', { enabled: true, volume: 0.2 });
      useSomniStore.getState().updateLayerDraftBuiltIn('ocean', { enabled: false });
      useSomniStore.getState().saveLayerMix();
    });
    const saved = useSomniStore.getState().sessions.find((session) => session.title === 'Saved Rain');
    expect(saved).toBeTruthy();

    act(() => {
      useSomniStore.getState().updateLayerDraftBuiltIn('rain', { enabled: false });
      useSomniStore.getState().updateLayerDraftBuiltIn('ocean', { enabled: true, volume: 0.9 });
    });

    await act(async () => {
      useSomniStore.getState().startSession(saved!.id);
    });

    const played = (somniAudioEngine.play as jest.Mock).mock.calls.at(-1)?.[0];
    expect(played.title).toBe('Saved Rain');
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'rain').enabled).toBe(true);
    expect(played.ambientLayers.find((layer: { id: string }) => layer.id === 'ocean').enabled).toBe(false);
  });
});
```

- [ ] **Step 2: Run failing store tests**

Run: `npm test -- src/store/__tests__/layerStudioStore.test.ts`

Expected: FAIL because store actions are missing.

- [ ] **Step 3: Add store state and actions**

Update `SomniState` in `src/store/useSomniStore.ts` with:

```ts
layerDraft: LayerMixDraft;
layerPreviewStatus: LayerStudioStatus;
managedAudioAssets: ManagedAudioAsset[];
updateLayerDraftName: (name: string) => void;
updateLayerDraftBuiltIn: (id: string, patch: Partial<AmbientLayer>) => void;
updateLayerDraftImported: (id: string, patch: Partial<ImportedMixSource>) => void;
updateLayerDraftBinaural: (patch: Partial<BinauralSettings>) => void;
setLayerDraftBinauralEnabled: (enabled: boolean) => void;
importLayerAudio: (asset: DocumentPickerAsset) => Promise<void>;
removeLayerDraftImported: (id: string) => void;
startLayerPreview: () => Promise<void>;
pauseLayerPreview: () => Promise<void>;
stopLayerPreview: () => Promise<void>;
saveLayerMix: () => SomniSession | null;
```

Initialize with:

```ts
layerDraft: createDefaultLayerDraft(layerCatalog, allBuiltInPresets[0].binaural, { enabled: true, durationMinutes: 8 }, 30),
layerPreviewStatus: 'ready',
managedAudioAssets: [],
```

Implement preview via:

```ts
startLayerPreview: async () => {
  const state = get();
  if (!isLayerDraftAudible(state.layerDraft)) {
    set({ audioError: 'Add or enable a sound to begin.', layerPreviewStatus: 'error', isPlaying: false });
    return;
  }
  const preview = createLayerMixSession(state.layerDraft, Date.now());
  set({ activeSessionId: preview.id, isPlaying: true, audioError: null, layerPreviewStatus: 'playing' });
  try {
    await somniAudioEngine.play(resolveSessionAudioSources(preview, state.managedAudioAssets));
  } catch (error) {
    set({ isPlaying: false, layerPreviewStatus: 'error', audioError: error instanceof Error ? error.message : 'Audio could not start.' });
  }
},
```

Implement `saveLayerMix` with `createLayerMixSession`, append to `sessions`, set favorite, and return the saved session.

- [ ] **Step 4: Resolve imported asset ids before playback**

In `src/store/useSomniStore.ts`, add:

```ts
function resolveSessionAudioSources(session: SomniSession, assets: ManagedAudioAsset[]): SomniSession {
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  return {
    ...session,
    importedLayers: (session.importedLayers ?? []).map((layer) => {
      const asset = byId.get(layer.assetId);
      return asset ? { ...layer, assetId: asset.uri } : layer;
    }),
  };
}
```

This keeps the persisted session stable while giving the engine a platform-playable source string.

- [ ] **Step 5: Fix saved-session playback**

Change `startSession`, `togglePlayback`, and `updateSession` so `somniAudioEngine.play` receives the saved session snapshot, not `{ ...session, ambientLayers: state.layers }`. Keep `updateLayer` for the old global mixer, but do not use it for saved Layer Studio sessions.

- [ ] **Step 6: Run store tests**

Run: `npm test -- src/store/__tests__/layerStudioStore.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit store work**

Run:

```bash
git add src/store/useSomniStore.ts src/store/__tests__/layerStudioStore.test.ts src/audio/importedAudioLibrary.ts
git commit -m "feat: save and preview layer studio mixes"
```

---

### Task 5: Layer Studio UI

**Files:**
- Modify: `app/(tabs)/layers.tsx`

- [ ] **Step 1: Replace Layers screen with studio structure**

Use these UI sections in `app/(tabs)/layers.tsx`:

```tsx
<Screen>
  <H1>Layer Studio</H1>
  <Body muted>Build a real mix from Somni ambience, optional binaural tone, and your own imported sounds.</Body>
  <StudioTransport />
  <BinauralToneCard />
  <ImportedSoundCard />
  <BuiltInLayerMixer />
  <SaveMixModal />
  <MiniPlayer />
</Screen>
```

The component may stay in one file for this pass because it is screen-local. Extract helpers only when a section becomes hard to scan.

- [ ] **Step 2: Implement transport controls**

Transport behavior:

```tsx
const canPlay = isLayerDraftAudible(layerDraft);
const isPreviewing = layerPreviewStatus === 'playing';
const primaryLabel = isPreviewing ? 'Pause preview' : 'Play preview';
const primaryAction = isPreviewing ? pauseLayerPreview : startLayerPreview;
```

Render source count, status, Play/Pause, Stop, and Save Mix. Disable Play and Save when `canPlay` is false or a save is in progress. Show `audioError` inline.

- [ ] **Step 3: Implement binaural tone card**

Use a `Switch` wired to `setLayerDraftBinauralEnabled`. Show chips for sleep-oriented beat presets:

```ts
const beatPresets = [
  ['Deep sleep', 2],
  ['Dream drift', 4],
  ['Relax', 8],
  ['Focus calm', 12],
] as const;
```

When selected, call `updateLayerDraftBinaural({ beatHz })`. Add sliders for `baseHz`, `beatHz`, and `masterVolume`.

- [ ] **Step 4: Implement import card**

Use `expo-document-picker`:

```ts
const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true, multiple: false });
if (!result.canceled) await importLayerAudio(result.assets[0]);
```

Render imported layers with name, `Your sound` badge, enabled switch, volume slider, stereo chips, loop toggle, and remove action.

- [ ] **Step 5: Wire built-in mixer to draft actions**

Use `layerDraft.builtInLayers` instead of `layers`. Each existing row calls `updateLayerDraftBuiltIn(layer.id, patch)`. Keep the visual styling from the current dark themed mixer.

- [ ] **Step 6: Implement save modal**

Use React Native `Modal` and `TextInput`. On submit:

```ts
updateLayerDraftName(draftName);
const saved = saveLayerMix();
if (saved) setSaveOpen(false);
```

Show copy that saving stores a replayable mix configuration, not a flattened export.

- [ ] **Step 7: Run typecheck**

Run: `npm run typecheck`

Expected: PASS.

- [ ] **Step 8: Commit Layer Studio UI**

Run:

```bash
git add app/(tabs)/layers.tsx
git commit -m "feat: build layer studio screen"
```

---

### Task 6: ASMR Copy Boundary

**Files:**
- Modify: `app/(tabs)/asmr.tsx`

- [ ] **Step 1: Relabel ASMR output as a plan**

Change the header copy:

```tsx
<Body muted>Describe a comforting scene. Somni turns it into a structured plan. It does not generate whisper audio yet.</Body>
```

Change plan title:

```tsx
<Text style={styles.planTitle}>Your 30-minute ASMR plan</Text>
```

Change save button:

```tsx
<PrimaryButton icon="bookmark-outline" onPress={save}>Save plan</PrimaryButton>
```

- [ ] **Step 2: Change ASMR save alert**

Update `save()` alert:

```ts
Alert.alert('Plan saved', 'This saves the ASMR structure in Favorites. Whispering and named triggers will only play when real audio files are attached in Layer Studio or a future ASMR audio scheduler.');
```

- [ ] **Step 3: Run typecheck**

Run: `npm run typecheck`

Expected: PASS.

- [ ] **Step 4: Commit ASMR boundary copy**

Run:

```bash
git add app/(tabs)/asmr.tsx
git commit -m "fix: clarify asmr plan limitations"
```

---

### Task 7: Full Verification

**Files:**
- Verify all changed files.

- [ ] **Step 1: Run all tests**

Run: `npm test`

Expected: PASS.

- [ ] **Step 2: Run typecheck**

Run: `npm run typecheck`

Expected: PASS.

- [ ] **Step 3: Build web export**

Run: `npm run export:web`

Expected: PASS.

- [ ] **Step 4: Browser smoke test**

Open `http://localhost:8081/layers` in the in-app browser. Verify:

- Play is available when at least one source is enabled.
- Disabling all sources disables preview and shows `Add or enable a sound to begin.`
- Binaural switch can add/remove the tone source from the count.
- Imported sound controls render after selecting an audio file.
- Save Mix opens the modal and creates a favorite session.
- Mobile viewport still shows the transport, import card, and mixer controls.

- [ ] **Step 5: Final commit if verification fixes were needed**

If verification required fixes, commit them:

```bash
git add <fixed-files>
git commit -m "fix: polish layer studio verification issues"
```

---

## Self-Review

**Spec coverage:** The plan covers Layer Studio transport, built-in layers, optional binaural tone, imported audio, saved replayable snapshots, engine changes, ASMR boundary copy, mobile-aware UI, and verification. Flattened export, cloud sync, AI voice, ASMR scheduling, waveform editing, and mastering remain out of scope.

**Placeholder scan:** No `TBD`, `TODO`, or unspecified “add tests later” steps remain. Each test and implementation step gives concrete code or behavior.

**Type consistency:** The plan consistently uses `LayerMixDraft`, `ImportedMixSource`, `ManagedAudioAsset`, `binauralEnabled`, `importedLayers`, and `LayerStudioStatus`.
