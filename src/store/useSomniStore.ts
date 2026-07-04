import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { allBuiltInPresets, layerCatalog } from '../data/presets';
import { blockTemplateToStage, stageToBlockTemplate } from '../domain/journeyBlocks';
import { cloneAmbientLayers, cloneImportedLayers, createDefaultLayerDraft, createImportedMixSourceFromAsset, createLayerMixSession, isLayerDraftAudible, migrateSessionBinauralFlag, updateBuiltInLayer, updateImportedLayer } from '../domain/layerStudio';
import type { AmbientLayer, BinauralSettings, CustomTrigger, ImportedMixSource, JournalEntry, JourneyBlockTemplate, LayerMixDraft, LayerStudioStatus, ListeningRecord, ManagedAudioAsset, SessionStage, SomniSession } from '../domain/types';
import { importedAudioLibrary } from '../audio/importedAudioLibrary';
import { somniAudioEngine } from '../audio/nativeAudioEngine';
import { patchSession, type SessionPatch } from './sessionUpdates';
import type { SomniThemeId } from '../theme/themes';

export interface SomniSettings { defaultMinutes: number; fadeMinutes: number; headphoneReminder: boolean; backgroundPlayback: boolean; comfortFilters: string[]; themeId: SomniThemeId }
type ActivePlaybackContext = { type: 'session'; id: string } | { type: 'temporarySession'; id: string } | { type: 'layerPreview'; id: string } | null;
interface SomniState {
  sessions: SomniSession[]; layers: AmbientLayer[]; activeSessionId: string | null; isPlaying: boolean;
  activePlaybackContext: ActivePlaybackContext; activeTemporarySession: SomniSession | null; activeLayerPreviewSession: SomniSession | null;
  audioError: string | null; playbackVolume: number;
  savedSessionIds: string[]; history: ListeningRecord[]; journal: JournalEntry[]; customTriggers: CustomTrigger[]; settings: SomniSettings;
  layerDraft: LayerMixDraft; layerPreviewStatus: LayerStudioStatus; managedAudioAssets: ManagedAudioAsset[];
  journeyBlockTemplates: JourneyBlockTemplate[];
  startSession: (id: string) => Promise<void>; startTemporarySession: (session: SomniSession) => Promise<void>; togglePlayback: () => Promise<void>; stop: () => void; fadeOut: () => Promise<void>; toggleFavorite: (id: string) => void;
  deleteSavedSession: (id: string) => void; deleteSavedSessions: (ids: string[]) => void;
  saveSession: (session: SomniSession) => boolean; updateLayer: (id: string, patch: Partial<AmbientLayer>) => void; updatePlaybackVolume: (volume: number) => void;
  updateActiveSessionAmbientLayer: (id: string, patch: Partial<AmbientLayer>) => boolean;
  updateSession: (id: string, patch: SessionPatch) => void;
  prepareLayerStudioForActiveSession: () => void;
  updateLayerDraftName: (name: string) => void; updateLayerDraftBuiltIn: (id: string, patch: Partial<AmbientLayer>) => void;
  updateLayerDraftImported: (id: string, patch: Partial<ImportedMixSource>) => void; updateLayerDraftBinaural: (patch: Partial<BinauralSettings>) => void;
  setLayerDraftBinauralEnabled: (enabled: boolean) => void; importUserSound: (asset: DocumentPickerAsset) => Promise<ManagedAudioAsset | null>; importLayerAudio: (asset: DocumentPickerAsset) => Promise<void>;
  removeLayerDraftImported: (id: string) => void; startLayerPreview: () => Promise<void>; pauseLayerPreview: () => Promise<void>;
  stopLayerPreview: () => Promise<void>; saveLayerMix: (name?: string) => SomniSession | null;
  saveJourneyBlockTemplate: (stage: SessionStage) => JourneyBlockTemplate | null; deleteJourneyBlockTemplate: (id: string) => void;
  createStageFromJourneyBlockTemplate: (id: string, createdAt?: number) => SessionStage | null;
  updateSettings: (patch: Partial<SomniSettings>) => void; setTheme: (themeId: SomniThemeId) => void; clearHistory: () => void; addJournalEntry: (entry: JournalEntry) => void;
  addCustomTrigger: (trigger: CustomTrigger) => void;
}

const defaultSettings: SomniSettings = { defaultMinutes: 30, fadeMinutes: 8, headphoneReminder: true, backgroundPlayback: true, comfortFilters: ['no-sudden-sounds'], themeId: 'night-observatory' };
const createInitialLayerDraft = () => createDefaultLayerDraft(layerCatalog, allBuiltInPresets[0].binaural, { enabled: true, durationMinutes: 8 }, 30);
const emptyAudioMessage = 'Add or enable a sound to begin.';
const temporaryImportedAudioMessage = 'Remove temporary imported sounds before saving. Browser imported audio can preview now, but cannot be saved after reload.';
const builtInIds = new Set(allBuiltInPresets.map((session) => session.id));
const temporarySessionIds = new Set(['binaural-live', 'journey-live']);

function isTemporarySessionId(id: string): boolean {
  return temporarySessionIds.has(id) || id.startsWith('sound-preview-');
}

function mergeBuiltInSessions(sessions: SomniSession[]): SomniSession[] {
  const durableSessions = sessions.filter((session) => !isTemporarySessionId(session.id));
  const existingById = new Map(durableSessions.map((session) => [session.id, session]));
  const refreshedBuiltIns = allBuiltInPresets.map((session) => migrateSessionBinauralFlag({
    ...session,
    favorite: existingById.get(session.id)?.favorite ?? session.favorite,
  }));
  const customSessions = durableSessions.filter((session) => !builtInIds.has(session.id)).map((session) => normalizeSessionAudio(migrateSessionBinauralFlag(session)));
  return [...refreshedBuiltIns, ...customSessions];
}

function clampVolume(volume: number) {
  return Math.max(0, Math.min(1, volume));
}

function resolveSessionAudioSources(session: SomniSession, assets: ManagedAudioAsset[], playbackVolume = 1): SomniSession {
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  const resolveImportedLayer = (layer: ImportedMixSource) => {
    const asset = byId.get(layer.assetId);
    return asset ? { ...layer, assetId: asset.uri } : layer;
  };
  return {
    ...session,
    playbackVolume: clampVolume(playbackVolume),
    importedLayers: (session.importedLayers ?? []).map(resolveImportedLayer),
    stages: session.stages.map((stage) => ({
      ...stage,
      importedLayers: stage.importedLayers?.map(resolveImportedLayer),
    })),
  };
}

function isDurableManagedAudioAsset(asset: ManagedAudioAsset): boolean {
  return asset.temporary !== true && !asset.uri.startsWith('blob:');
}

function durableManagedAudioAssets(assets: ManagedAudioAsset[]): ManagedAudioAsset[] {
  return assets.filter(isDurableManagedAudioAsset);
}

function sanitizeImportedLayers(layers: ImportedMixSource[] | undefined, durableAssetIds: Set<string>): ImportedMixSource[] {
  return (layers ?? []).filter((layer) => durableAssetIds.has(layer.assetId) && !layer.assetId.startsWith('blob:'));
}

function sanitizeSessionImportedAudio(session: SomniSession, durableAssetIds: Set<string>): SomniSession {
  return {
    ...session,
    importedLayers: sanitizeImportedLayers(session.importedLayers, durableAssetIds),
    stages: session.stages.map((stage) => ({
      ...stage,
      importedLayers: stage.importedLayers ? sanitizeImportedLayers(stage.importedLayers, durableAssetIds) : stage.importedLayers,
    })),
  };
}

function sanitizeLayerDraftImportedAudio(draft: LayerMixDraft, durableAssetIds: Set<string>): LayerMixDraft {
  return { ...draft, importedLayers: sanitizeImportedLayers(draft.importedLayers, durableAssetIds) };
}

function sanitizeJourneyBlockTemplates(templates: JourneyBlockTemplate[], durableAssetIds: Set<string>): JourneyBlockTemplate[] {
  return templates.map((template) => ({ ...template, importedLayers: sanitizeImportedLayers(template.importedLayers, durableAssetIds) }));
}

function layerUsesTemporaryImportedAudio(layer: ImportedMixSource, assetsById: Map<string, ManagedAudioAsset>): boolean {
  const asset = assetsById.get(layer.assetId);
  return layer.assetId.startsWith('blob:') || (asset ? !isDurableManagedAudioAsset(asset) : false);
}

function sessionUsesTemporaryImportedAudio(session: SomniSession, assets: ManagedAudioAsset[]): boolean {
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
  return [
    ...(session.importedLayers ?? []),
    ...session.stages.flatMap((stage) => stage.importedLayers ?? []),
  ].some((layer) => layerUsesTemporaryImportedAudio(layer, assetsById));
}

function draftUsesTemporaryImportedAudio(draft: LayerMixDraft, assets: ManagedAudioAsset[]): boolean {
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
  return draft.importedLayers.some((layer) => layerUsesTemporaryImportedAudio(layer, assetsById));
}

function normalizeAmbientLayers(layers: AmbientLayer[] | undefined): AmbientLayer[] {
  const existingById = new Map((layers ?? []).map((layer) => [layer.id, layer]));
  return layerCatalog.map((catalogLayer) => ({ ...catalogLayer, ...existingById.get(catalogLayer.id) }));
}

function normalizeSessionAudio(session: SomniSession): SomniSession {
  return {
    ...session,
    ambientLayers: normalizeAmbientLayers(session.ambientLayers),
    stages: session.stages.map((stage) => ({
      ...stage,
      ambientLayers: stage.ambientLayers ? normalizeAmbientLayers(stage.ambientLayers) : stage.ambientLayers,
    })),
  };
}

function createLayerDraftFromSession(session: SomniSession): LayerMixDraft {
  return {
    id: 'layer-draft',
    name: session.title,
    builtInLayers: cloneAmbientLayers(session.ambientLayers),
    importedLayers: cloneImportedLayers(session.importedLayers ?? []),
    binauralEnabled: session.binauralEnabled ?? true,
    binaural: { ...session.binaural },
    durationMinutes: session.durationMinutes,
    fade: { ...session.fade },
    updatedAt: Date.now(),
  };
}

function normalizeLayerDraft(draft: LayerMixDraft | undefined): LayerMixDraft {
  const base = createInitialLayerDraft();
  if (!draft) return base;
  return {
    ...base,
    ...draft,
    builtInLayers: normalizeAmbientLayers(draft.builtInLayers),
    importedLayers: draft.importedLayers ?? [],
    binaural: { ...base.binaural, ...draft.binaural },
    fade: { ...base.fade, ...draft.fade },
  };
}

function applyLayerDraftToSession(session: SomniSession, draft: LayerMixDraft): SomniSession {
  return {
    ...session,
    durationMinutes: draft.durationMinutes,
    binauralEnabled: draft.binauralEnabled,
    binaural: { ...draft.binaural },
    ambientLayers: cloneAmbientLayers(draft.builtInLayers),
    importedLayers: cloneImportedLayers(draft.importedLayers),
    fade: { ...draft.fade },
  };
}

function replayActiveSessionIfNeeded(state: SomniState, active: SomniSession | undefined, shouldStart: boolean) {
  if (!active || (!state.isPlaying && !shouldStart)) return;
  if (!state.isPlaying) useSomniStore.setState({ isPlaying: true, audioError: null });
  void somniAudioEngine.play(resolveSessionAudioSources(active, state.managedAudioAssets, state.playbackVolume));
}

function getActiveSessionSnapshot(state: SomniState): SomniSession | undefined {
  if (state.activePlaybackContext?.type === 'temporarySession') {
    return state.activeTemporarySession?.id === state.activePlaybackContext.id ? state.activeTemporarySession : undefined;
  }
  if (state.activePlaybackContext?.type === 'session') {
    return state.sessions.find((session) => session.id === state.activePlaybackContext?.id);
  }
  return undefined;
}

function clearPlaybackState() {
  return {
    activePlaybackContext: null,
    activeSessionId: null,
    activeTemporarySession: null,
    activeLayerPreviewSession: null,
    isPlaying: false,
    layerPreviewStatus: 'ready' as LayerStudioStatus,
  };
}

export const useSomniStore = create<SomniState>()(persist((set, get) => ({
  sessions: mergeBuiltInSessions(allBuiltInPresets), layers: layerCatalog, activeSessionId: null, isPlaying: false, audioError: null, playbackVolume: 0.82, savedSessionIds: [], history: [], journal: [], customTriggers: [],
  activePlaybackContext: null, activeTemporarySession: null, activeLayerPreviewSession: null,
  settings: defaultSettings, layerDraft: createInitialLayerDraft(), layerPreviewStatus: 'ready', managedAudioAssets: [], journeyBlockTemplates: [],
  startSession: async (id) => {
    const state = get();
    const session = state.sessions.find((item) => item.id === id);
    if (!session) return;
    set({ activePlaybackContext: { type: 'session', id }, activeSessionId: id, activeTemporarySession: null, activeLayerPreviewSession: null, isPlaying: true, layerPreviewStatus: 'ready', audioError: null });
    try {
      await somniAudioEngine.play(resolveSessionAudioSources(session, state.managedAudioAssets, state.playbackVolume));
    } catch (error) {
      set({ isPlaying: false, audioError: error instanceof Error ? error.message : 'Audio could not start.' });
    }
  },
  startTemporarySession: async (session) => {
    const playable = migrateSessionBinauralFlag({ ...session, favorite: false, builtIn: false });
    const state = get();
    set({
      activePlaybackContext: { type: 'temporarySession', id: playable.id },
      activeSessionId: playable.id,
      activeTemporarySession: playable,
      activeLayerPreviewSession: null,
      isPlaying: true,
      layerPreviewStatus: 'ready',
      audioError: null,
    });
    try {
      await somniAudioEngine.play(resolveSessionAudioSources(playable, state.managedAudioAssets, state.playbackVolume));
    } catch (error) {
      set({ isPlaying: false, audioError: error instanceof Error ? error.message : 'Audio could not start.' });
    }
  },
  togglePlayback: async () => {
    const state = get();
    if (state.isPlaying) {
      set({ isPlaying: false });
      void somniAudioEngine.pause();
      return;
    }
    if (!state.activePlaybackContext) {
      set(clearPlaybackState());
      void somniAudioEngine.stop();
      return;
    }
    if (state.activePlaybackContext.type === 'layerPreview') {
      const preview = state.activeLayerPreviewSession;
      if (!preview || preview.id !== state.activePlaybackContext.id) {
        set(clearPlaybackState());
        void somniAudioEngine.stop();
        return;
      }
      set({ activeSessionId: null, isPlaying: true, layerPreviewStatus: 'playing', audioError: null });
      try {
        await somniAudioEngine.play(resolveSessionAudioSources(preview, state.managedAudioAssets, state.playbackVolume));
      } catch (error) {
        set({ isPlaying: false, layerPreviewStatus: 'error', audioError: error instanceof Error ? error.message : 'Audio could not resume.' });
      }
      return;
    }
    const session = getActiveSessionSnapshot(state);
    if (!session) {
      set(clearPlaybackState());
      void somniAudioEngine.stop();
      return;
    }
    set({ activeSessionId: session.id, isPlaying: true, layerPreviewStatus: 'ready', audioError: null });
    try {
      await somniAudioEngine.play(resolveSessionAudioSources(session, state.managedAudioAssets, state.playbackVolume));
    } catch (error) {
      set({ isPlaying: false, audioError: error instanceof Error ? error.message : 'Audio could not resume.' });
    }
  },
  stop: () => { set(clearPlaybackState()); void somniAudioEngine.stop(); },
  fadeOut: async () => {
    const state = get();
    if (!state.activePlaybackContext) return;
    const fadeMs = Math.max(1, state.settings.fadeMinutes) * 60 * 1000;
    set(clearPlaybackState());
    await somniAudioEngine.fadeOut(fadeMs);
  },
  toggleFavorite: (id) => set((state) => ({ sessions: state.sessions.map((session) => session.id === id ? { ...session, favorite: !session.favorite } : session) })),
  deleteSavedSession: (id) => {
    const context = get().activePlaybackContext;
    const wasActive = context?.type === 'session' && context.id === id;
    set((state) => ({
      sessions: state.sessions.flatMap((session) => {
        if (session.id !== id) return [session];
        return session.builtIn || builtInIds.has(session.id) ? [{ ...session, favorite: false }] : [];
      }),
      savedSessionIds: state.savedSessionIds.filter((savedId) => savedId !== id),
      activePlaybackContext: wasActive ? null : state.activePlaybackContext,
      activeSessionId: wasActive ? null : state.activeSessionId,
      activeTemporarySession: wasActive ? null : state.activeTemporarySession,
      activeLayerPreviewSession: wasActive ? null : state.activeLayerPreviewSession,
      isPlaying: wasActive ? false : state.isPlaying,
      layerPreviewStatus: wasActive ? 'ready' : state.layerPreviewStatus,
    }));
    if (wasActive) void somniAudioEngine.stop();
  },
  deleteSavedSessions: (ids) => {
    const idsToDelete = new Set(ids);
    if (idsToDelete.size === 0) return;
    const context = get().activePlaybackContext;
    const wasActive = context?.type === 'session' ? idsToDelete.has(context.id) : false;
    set((state) => ({
      sessions: state.sessions.flatMap((session) => {
        if (!idsToDelete.has(session.id)) return [session];
        return session.builtIn || builtInIds.has(session.id) ? [{ ...session, favorite: false }] : [];
      }),
      savedSessionIds: state.savedSessionIds.filter((savedId) => !idsToDelete.has(savedId)),
      activePlaybackContext: wasActive ? null : state.activePlaybackContext,
      activeSessionId: wasActive ? null : state.activeSessionId,
      activeTemporarySession: wasActive ? null : state.activeTemporarySession,
      activeLayerPreviewSession: wasActive ? null : state.activeLayerPreviewSession,
      isPlaying: wasActive ? false : state.isPlaying,
      layerPreviewStatus: wasActive ? 'ready' : state.layerPreviewStatus,
    }));
    if (wasActive) void somniAudioEngine.stop();
  },
  saveSession: (session) => {
    const state = get();
    if (sessionUsesTemporaryImportedAudio(session, state.managedAudioAssets)) {
      set({ audioError: temporaryImportedAudioMessage });
      return false;
    }
    set((current) => ({ sessions: [...current.sessions.filter((item) => item.id !== session.id), migrateSessionBinauralFlag(session)], savedSessionIds: [...new Set([...current.savedSessionIds, session.id])], audioError: null }));
    return true;
  },
  updateSession: (id, patch) => {
    const before = get();
    if (before.activePlaybackContext?.type === 'temporarySession' && before.activeTemporarySession?.id === id) {
      const nextTemporarySession = patchSession(before.activeTemporarySession, patch);
      set({ activeTemporarySession: nextTemporarySession, audioError: null });
      const current = get();
      if (current.isPlaying) void somniAudioEngine.play(resolveSessionAudioSources(nextTemporarySession, current.managedAudioAssets, current.playbackVolume));
      return;
    }
    set((state) => ({ sessions: state.sessions.map((session) => session.id === id ? patchSession(session, patch) : session) }));
    const state = get();
    if (state.activePlaybackContext?.type !== 'session') return;
    const active = state.sessions.find((session) => session.id === state.activePlaybackContext?.id);
    if (state.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, state.managedAudioAssets, state.playbackVolume));
  },
  updatePlaybackVolume: (volume) => {
    const nextVolume = clampVolume(volume);
    set({ playbackVolume: nextVolume });
    const state = get();
    if (!state.isPlaying) return;
    if (state.activePlaybackContext?.type === 'session' || state.activePlaybackContext?.type === 'temporarySession') {
      const active = getActiveSessionSnapshot(state);
      if (!active) {
        set(clearPlaybackState());
        void somniAudioEngine.stop();
        return;
      }
      void somniAudioEngine.play(resolveSessionAudioSources(active, state.managedAudioAssets, nextVolume));
      return;
    }
    if (state.activePlaybackContext?.type === 'layerPreview' && state.activeLayerPreviewSession) {
      const preview = state.activeLayerPreviewSession;
      void somniAudioEngine.play(resolveSessionAudioSources(preview, state.managedAudioAssets, nextVolume));
    }
  },
  prepareLayerStudioForActiveSession: () => {
    const state = get();
    if (state.activePlaybackContext?.type !== 'session') return;
    const active = state.sessions.find((session) => session.id === state.activePlaybackContext?.id);
    if (!active) return;
    set({ layerDraft: createLayerDraftFromSession(active), layerPreviewStatus: 'ready', audioError: null });
  },
  updateLayer: (id, patch) => {
    set((state) => ({ layers: state.layers.map((layer) => layer.id === id ? { ...layer, ...patch } : layer) }));
    const state = get();
    if (state.activePlaybackContext?.type !== 'session') return;
    const session = state.sessions.find((item) => item.id === state.activePlaybackContext?.id);
    if (state.isPlaying && session) void somniAudioEngine.play(resolveSessionAudioSources(session, state.managedAudioAssets, state.playbackVolume));
  },
  updateActiveSessionAmbientLayer: (id, patch) => {
    const state = get();
    if (state.activePlaybackContext?.type !== 'session') return false;
    const sessionId = state.activePlaybackContext.id;
    const session = state.sessions.find((item) => item.id === sessionId);
    if (!session || !session.ambientLayers.some((layer) => layer.id === id)) return false;
    set((current) => ({
      sessions: current.sessions.map((item) => item.id === sessionId
        ? { ...item, ambientLayers: item.ambientLayers.map((layer) => layer.id === id ? { ...layer, ...patch } : layer) }
        : item),
    }));
    const current = get();
    const active = current.sessions.find((item) => item.id === sessionId);
    if (current.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, current.managedAudioAssets, current.playbackVolume));
    return true;
  },
  updateLayerDraftName: (name) => set((state) => ({ layerDraft: { ...state.layerDraft, name, updatedAt: Date.now() } })),
  updateLayerDraftBuiltIn: (id, patch) => {
    set((state) => ({ layerDraft: updateBuiltInLayer(state.layerDraft, id, patch) }));
    const state = get();
    if (state.activePlaybackContext?.type === 'session' && state.sessions.some((session) => session.id === state.activePlaybackContext?.id)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activePlaybackContext?.id ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activePlaybackContext?.id);
      replayActiveSessionIfNeeded(current, active, patch.enabled === true);
      return;
    }
    if (state.activePlaybackContext?.type === 'layerPreview' && state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  updateLayerDraftImported: (id, patch) => {
    set((state) => ({ layerDraft: updateImportedLayer(state.layerDraft, id, patch) }));
    const state = get();
    if (state.activePlaybackContext?.type === 'session' && state.sessions.some((session) => session.id === state.activePlaybackContext?.id)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activePlaybackContext?.id ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activePlaybackContext?.id);
      replayActiveSessionIfNeeded(current, active, patch.enabled === true);
      return;
    }
    if (state.activePlaybackContext?.type === 'layerPreview' && state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  updateLayerDraftBinaural: (patch) => {
    set((state) => ({ layerDraft: { ...state.layerDraft, binaural: { ...state.layerDraft.binaural, ...patch }, updatedAt: Date.now() } }));
    const state = get();
    if (state.activePlaybackContext?.type === 'session' && state.sessions.some((session) => session.id === state.activePlaybackContext?.id)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activePlaybackContext?.id ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activePlaybackContext?.id);
      replayActiveSessionIfNeeded(current, active, false);
      return;
    }
    if (state.activePlaybackContext?.type === 'layerPreview' && state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  setLayerDraftBinauralEnabled: (enabled) => {
    set((state) => ({ layerDraft: { ...state.layerDraft, binauralEnabled: enabled, updatedAt: Date.now() } }));
    const state = get();
    if (state.activePlaybackContext?.type === 'session' && state.sessions.some((session) => session.id === state.activePlaybackContext?.id)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activePlaybackContext?.id ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activePlaybackContext?.id);
      replayActiveSessionIfNeeded(current, active, enabled);
      return;
    }
    if (state.activePlaybackContext?.type === 'layerPreview' && state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  importUserSound: async (asset) => {
    try {
      const managed = await importedAudioLibrary.importAudio(asset);
      set((state) => ({
        managedAudioAssets: [...state.managedAudioAssets.filter((item) => item.id !== managed.id), managed],
        audioError: managed.temporary ? 'This imported sound can preview now, but this browser may not keep it after reload.' : null,
      }));
      return managed;
    } catch (error) {
      set({ audioError: error instanceof Error ? error.message : 'Sound could not be imported.' });
      return null;
    }
  },
  importLayerAudio: async (asset) => {
    const managed = await get().importUserSound(asset);
    if (!managed) return;
    const importedLayer = createImportedMixSourceFromAsset(managed);
    set((state) => ({
      layerDraft: { ...state.layerDraft, importedLayers: [...state.layerDraft.importedLayers, importedLayer], updatedAt: Date.now() },
    }));
    try {
      const state = get();
      if (state.activePlaybackContext?.type === 'session' && state.sessions.some((session) => session.id === state.activePlaybackContext?.id)) {
        set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activePlaybackContext?.id ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
        const current = get();
        const active = current.sessions.find((session) => session.id === current.activePlaybackContext?.id);
        replayActiveSessionIfNeeded(current, active, true);
      } else if (state.activePlaybackContext?.type === 'layerPreview' && state.layerPreviewStatus === 'playing') {
        void state.startLayerPreview();
      }
    } catch (error) {
      set({ audioError: error instanceof Error ? error.message : 'Sound could not be imported.' });
    }
  },
  removeLayerDraftImported: (id) => {
    set((state) => ({ layerDraft: { ...state.layerDraft, importedLayers: state.layerDraft.importedLayers.filter((layer) => layer.id !== id), updatedAt: Date.now() } }));
    const state = get();
    if (state.activePlaybackContext?.type === 'session' && state.sessions.some((session) => session.id === state.activePlaybackContext?.id)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activePlaybackContext?.id ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activePlaybackContext?.id);
      replayActiveSessionIfNeeded(current, active, false);
      return;
    }
    if (state.activePlaybackContext?.type === 'layerPreview' && state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  startLayerPreview: async () => {
    const state = get();
    if (!isLayerDraftAudible(state.layerDraft)) {
      set({ audioError: emptyAudioMessage, layerPreviewStatus: 'error', isPlaying: false });
      return;
    }
    const preview = createLayerMixSession(state.layerDraft, Date.now());
    set({ activePlaybackContext: { type: 'layerPreview', id: preview.id }, activeSessionId: null, activeTemporarySession: null, activeLayerPreviewSession: preview, isPlaying: true, audioError: null, layerPreviewStatus: 'playing' });
    try {
      await somniAudioEngine.play(resolveSessionAudioSources(preview, state.managedAudioAssets, state.playbackVolume));
    } catch (error) {
      set({ isPlaying: false, layerPreviewStatus: 'error', audioError: error instanceof Error ? error.message : 'Audio could not start.' });
    }
  },
  pauseLayerPreview: async () => {
    set({ isPlaying: false, layerPreviewStatus: 'paused' });
    await somniAudioEngine.pause();
  },
  stopLayerPreview: async () => {
    set(clearPlaybackState());
    await somniAudioEngine.stop();
  },
  saveLayerMix: (name) => {
    const state = get();
    const draft = name === undefined ? state.layerDraft : { ...state.layerDraft, name: name.trim() || 'Untitled mix', updatedAt: Date.now() };
    if (!isLayerDraftAudible(draft)) {
      set({ audioError: emptyAudioMessage });
      return null;
    }
    if (draftUsesTemporaryImportedAudio(draft, state.managedAudioAssets)) {
      set({ audioError: temporaryImportedAudioMessage });
      return null;
    }
    const saved = createLayerMixSession(draft, Date.now());
    set((current) => ({ layerDraft: draft, sessions: [...current.sessions.filter((session) => session.id !== saved.id), saved], savedSessionIds: [...new Set([...current.savedSessionIds, saved.id])], audioError: null }));
    return saved;
  },
  saveJourneyBlockTemplate: (stage) => {
    const assetsById = new Map(get().managedAudioAssets.map((asset) => [asset.id, asset]));
    if ((stage.importedLayers ?? []).some((layer) => layerUsesTemporaryImportedAudio(layer, assetsById))) {
      set({ audioError: temporaryImportedAudioMessage });
      return null;
    }
    const template = stageToBlockTemplate(stage, Date.now());
    set((state) => ({ journeyBlockTemplates: [template, ...state.journeyBlockTemplates.filter((item) => item.name !== template.name)] }));
    return template;
  },
  deleteJourneyBlockTemplate: (id) => set((state) => ({ journeyBlockTemplates: state.journeyBlockTemplates.filter((template) => template.id !== id) })),
  createStageFromJourneyBlockTemplate: (id, createdAt = Date.now()) => {
    const template = get().journeyBlockTemplates.find((item) => item.id === id);
    return template ? blockTemplateToStage(template, createdAt) : null;
  },
  updateSettings: (patch) => set((state) => ({ settings: { ...state.settings, ...patch } })),
  setTheme: (themeId) => set((state) => ({ settings: { ...state.settings, themeId } })),
  clearHistory: () => set({ history: [] }),
  addJournalEntry: (entry) => set((state) => ({ journal: [entry, ...state.journal] })),
  addCustomTrigger: (trigger) => set((state) => ({ customTriggers: [trigger, ...state.customTriggers] })),
}), {
  name: 'somni-state-v2',
  version: 7,
  storage: createJSONStorage(() => AsyncStorage),
  migrate: (persisted) => {
    const state = persisted as Partial<SomniState>;
    const managedAudioAssets = durableManagedAudioAssets(state.managedAudioAssets ?? []);
    const durableAssetIds = new Set(managedAudioAssets.map((asset) => asset.id));
    const layerDraft = sanitizeLayerDraftImportedAudio(normalizeLayerDraft(state.layerDraft), durableAssetIds);
    return {
      ...state,
      sessions: mergeBuiltInSessions(state.sessions ?? allBuiltInPresets).map((session) => sanitizeSessionImportedAudio(session, durableAssetIds)),
      savedSessionIds: (state.savedSessionIds ?? []).filter((id) => !isTemporarySessionId(id)),
      activePlaybackContext: null,
      activeSessionId: null,
      activeTemporarySession: null,
      activeLayerPreviewSession: null,
      isPlaying: false,
      layerDraft,
      layerPreviewStatus: 'ready',
      managedAudioAssets,
      playbackVolume: state.playbackVolume ?? 0.82,
      journeyBlockTemplates: sanitizeJourneyBlockTemplates((state.journeyBlockTemplates ?? []).map((template) => ({ ...template, ambientLayers: normalizeAmbientLayers(template.ambientLayers) })), durableAssetIds),
      settings: { ...defaultSettings, ...state.settings, themeId: state.settings?.themeId ?? 'night-observatory' },
    } as SomniState;
  },
  partialize: ({ sessions, layers, savedSessionIds, history, journal, customTriggers, settings, layerDraft, managedAudioAssets, playbackVolume, journeyBlockTemplates }) => {
    const durableAssets = durableManagedAudioAssets(managedAudioAssets);
    const durableAssetIds = new Set(durableAssets.map((asset) => asset.id));
    const durableSessions = sessions.filter((session) => !isTemporarySessionId(session.id));
    return {
      sessions: durableSessions.map((session) => sanitizeSessionImportedAudio(session, durableAssetIds)),
      layers,
      savedSessionIds: savedSessionIds.filter((id) => !isTemporarySessionId(id)),
      history,
      journal,
      customTriggers,
      settings,
      layerDraft: sanitizeLayerDraftImportedAudio(layerDraft, durableAssetIds),
      managedAudioAssets: durableAssets,
      playbackVolume,
      journeyBlockTemplates: sanitizeJourneyBlockTemplates(journeyBlockTemplates, durableAssetIds),
    };
  },
}));
