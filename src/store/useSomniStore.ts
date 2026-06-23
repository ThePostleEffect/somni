import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { allBuiltInPresets, layerCatalog } from '../data/presets';
import { cloneAmbientLayers, cloneImportedLayers, createDefaultLayerDraft, createLayerMixSession, isLayerDraftAudible, migrateSessionBinauralFlag, updateBuiltInLayer, updateImportedLayer } from '../domain/layerStudio';
import type { AmbientLayer, BinauralSettings, CustomTrigger, ImportedMixSource, JournalEntry, LayerMixDraft, LayerStudioStatus, ListeningRecord, ManagedAudioAsset, SomniSession } from '../domain/types';
import { importedAudioLibrary } from '../audio/importedAudioLibrary';
import { somniAudioEngine } from '../audio/nativeAudioEngine';
import { patchSession, type SessionPatch } from './sessionUpdates';
import type { SomniThemeId } from '../theme/themes';

export interface SomniSettings { defaultMinutes: number; fadeMinutes: number; headphoneReminder: boolean; backgroundPlayback: boolean; comfortFilters: string[]; themeId: SomniThemeId }
interface SomniState {
  sessions: SomniSession[]; layers: AmbientLayer[]; activeSessionId: string | null; isPlaying: boolean;
  audioError: string | null;
  savedSessionIds: string[]; history: ListeningRecord[]; journal: JournalEntry[]; customTriggers: CustomTrigger[]; settings: SomniSettings;
  layerDraft: LayerMixDraft; layerPreviewStatus: LayerStudioStatus; managedAudioAssets: ManagedAudioAsset[];
  startSession: (id: string) => Promise<void>; togglePlayback: () => Promise<void>; stop: () => void; fadeOut: () => Promise<void>; toggleFavorite: (id: string) => void;
  saveSession: (session: SomniSession) => void; updateLayer: (id: string, patch: Partial<AmbientLayer>) => void;
  updateSession: (id: string, patch: SessionPatch) => void;
  prepareLayerStudioForActiveSession: () => void;
  updateLayerDraftName: (name: string) => void; updateLayerDraftBuiltIn: (id: string, patch: Partial<AmbientLayer>) => void;
  updateLayerDraftImported: (id: string, patch: Partial<ImportedMixSource>) => void; updateLayerDraftBinaural: (patch: Partial<BinauralSettings>) => void;
  setLayerDraftBinauralEnabled: (enabled: boolean) => void; importLayerAudio: (asset: DocumentPickerAsset) => Promise<void>;
  removeLayerDraftImported: (id: string) => void; startLayerPreview: () => Promise<void>; pauseLayerPreview: () => Promise<void>;
  stopLayerPreview: () => Promise<void>; saveLayerMix: (name?: string) => SomniSession | null;
  updateSettings: (patch: Partial<SomniSettings>) => void; setTheme: (themeId: SomniThemeId) => void; clearHistory: () => void; addJournalEntry: (entry: JournalEntry) => void;
  addCustomTrigger: (trigger: CustomTrigger) => void;
}

const defaultSettings: SomniSettings = { defaultMinutes: 30, fadeMinutes: 8, headphoneReminder: true, backgroundPlayback: true, comfortFilters: ['no-sudden-sounds'], themeId: 'night-observatory' };
const createInitialLayerDraft = () => createDefaultLayerDraft(layerCatalog, allBuiltInPresets[0].binaural, { enabled: true, durationMinutes: 8 }, 30);
const emptyAudioMessage = 'Add or enable a sound to begin.';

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

export const useSomniStore = create<SomniState>()(persist((set, get) => ({
  sessions: allBuiltInPresets.map(migrateSessionBinauralFlag), layers: layerCatalog, activeSessionId: null, isPlaying: false, audioError: null, savedSessionIds: [], history: [], journal: [], customTriggers: [],
  settings: defaultSettings, layerDraft: createInitialLayerDraft(), layerPreviewStatus: 'ready', managedAudioAssets: [],
  startSession: async (id) => {
    const state = get();
    const session = state.sessions.find((item) => item.id === id);
    if (!session) return;
    set({ activeSessionId: id, isPlaying: true, layerPreviewStatus: 'ready', audioError: null });
    try {
      await somniAudioEngine.play(resolveSessionAudioSources(session, state.managedAudioAssets));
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
    const session = state.sessions.find((item) => item.id === state.activeSessionId);
    if (!session) return;
    set({ isPlaying: true, audioError: null });
    try {
      await somniAudioEngine.play(resolveSessionAudioSources(session, state.managedAudioAssets));
    } catch (error) {
      set({ isPlaying: false, audioError: error instanceof Error ? error.message : 'Audio could not resume.' });
    }
  },
  stop: () => { set({ isPlaying: false, activeSessionId: null, layerPreviewStatus: 'ready' }); void somniAudioEngine.stop(); },
  fadeOut: async () => {
    if (!get().activeSessionId) return;
    set({ isPlaying: false, activeSessionId: null, layerPreviewStatus: 'ready' });
    await somniAudioEngine.fadeOut(4000);
  },
  toggleFavorite: (id) => set((state) => ({ sessions: state.sessions.map((session) => session.id === id ? { ...session, favorite: !session.favorite } : session) })),
  saveSession: (session) => set((state) => ({ sessions: [...state.sessions.filter((item) => item.id !== session.id), migrateSessionBinauralFlag(session)], savedSessionIds: [...new Set([...state.savedSessionIds, session.id])] })),
  updateSession: (id, patch) => {
    set((state) => ({ sessions: state.sessions.map((session) => session.id === id ? patchSession(session, patch) : session) }));
    const state = get();
    const active = state.sessions.find((session) => session.id === state.activeSessionId);
    if (state.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, state.managedAudioAssets));
  },
  prepareLayerStudioForActiveSession: () => {
    const state = get();
    const active = state.sessions.find((session) => session.id === state.activeSessionId);
    if (!active) return;
    set({ layerDraft: createLayerDraftFromSession(active), layerPreviewStatus: 'ready', audioError: null });
  },
  updateLayer: (id, patch) => {
    set((state) => ({ layers: state.layers.map((layer) => layer.id === id ? { ...layer, ...patch } : layer) }));
    const state = get();
    const session = state.sessions.find((item) => item.id === state.activeSessionId);
    if (state.isPlaying && session) void somniAudioEngine.play(resolveSessionAudioSources(session, state.managedAudioAssets));
  },
  updateLayerDraftName: (name) => set((state) => ({ layerDraft: { ...state.layerDraft, name, updatedAt: Date.now() } })),
  updateLayerDraftBuiltIn: (id, patch) => {
    set((state) => ({ layerDraft: updateBuiltInLayer(state.layerDraft, id, patch) }));
    const state = get();
    if (state.activeSessionId && state.sessions.some((session) => session.id === state.activeSessionId)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activeSessionId ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activeSessionId);
      if (current.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, current.managedAudioAssets));
      return;
    }
    if (state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  updateLayerDraftImported: (id, patch) => {
    set((state) => ({ layerDraft: updateImportedLayer(state.layerDraft, id, patch) }));
    const state = get();
    if (state.activeSessionId && state.sessions.some((session) => session.id === state.activeSessionId)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activeSessionId ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activeSessionId);
      if (current.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, current.managedAudioAssets));
      return;
    }
    if (state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  updateLayerDraftBinaural: (patch) => {
    set((state) => ({ layerDraft: { ...state.layerDraft, binaural: { ...state.layerDraft.binaural, ...patch }, updatedAt: Date.now() } }));
    const state = get();
    if (state.activeSessionId && state.sessions.some((session) => session.id === state.activeSessionId)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activeSessionId ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activeSessionId);
      if (current.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, current.managedAudioAssets));
      return;
    }
    if (state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  setLayerDraftBinauralEnabled: (enabled) => {
    set((state) => ({ layerDraft: { ...state.layerDraft, binauralEnabled: enabled, updatedAt: Date.now() } }));
    const state = get();
    if (state.activeSessionId && state.sessions.some((session) => session.id === state.activeSessionId)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activeSessionId ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activeSessionId);
      if (current.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, current.managedAudioAssets));
      return;
    }
    if (state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  importLayerAudio: async (asset) => {
    try {
      const managed = await importedAudioLibrary.importAudio(asset);
      const importedLayer: ImportedMixSource = {
        id: `imported-${managed.id}`,
        assetId: managed.id,
        name: managed.name,
        enabled: true,
        volume: 0.45,
        stereo: 'center',
        movement: false,
        fade: false,
        loop: true,
        sourceType: 'imported',
      };
      set((state) => ({
        managedAudioAssets: [...state.managedAudioAssets.filter((item) => item.id !== managed.id), managed],
        layerDraft: { ...state.layerDraft, importedLayers: [...state.layerDraft.importedLayers, importedLayer], updatedAt: Date.now() },
        audioError: managed.temporary ? 'This imported sound can preview now, but this browser may not keep it after reload.' : null,
      }));
      const state = get();
      if (state.activeSessionId && state.sessions.some((session) => session.id === state.activeSessionId)) {
        set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activeSessionId ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
        const current = get();
        const active = current.sessions.find((session) => session.id === current.activeSessionId);
        if (current.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, current.managedAudioAssets));
      }
    } catch (error) {
      set({ audioError: error instanceof Error ? error.message : 'Sound could not be imported.' });
    }
  },
  removeLayerDraftImported: (id) => {
    set((state) => ({ layerDraft: { ...state.layerDraft, importedLayers: state.layerDraft.importedLayers.filter((layer) => layer.id !== id), updatedAt: Date.now() } }));
    const state = get();
    if (state.activeSessionId && state.sessions.some((session) => session.id === state.activeSessionId)) {
      set((current) => ({ sessions: current.sessions.map((session) => session.id === current.activeSessionId ? applyLayerDraftToSession(session, current.layerDraft) : session) }));
      const current = get();
      const active = current.sessions.find((session) => session.id === current.activeSessionId);
      if (current.isPlaying && active) void somniAudioEngine.play(resolveSessionAudioSources(active, current.managedAudioAssets));
      return;
    }
    if (state.layerPreviewStatus === 'playing') void state.startLayerPreview();
  },
  startLayerPreview: async () => {
    const state = get();
    if (!isLayerDraftAudible(state.layerDraft)) {
      set({ audioError: emptyAudioMessage, layerPreviewStatus: 'error', isPlaying: false });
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
  pauseLayerPreview: async () => {
    set({ isPlaying: false, layerPreviewStatus: 'paused' });
    await somniAudioEngine.pause();
  },
  stopLayerPreview: async () => {
    set({ isPlaying: false, activeSessionId: null, layerPreviewStatus: 'ready' });
    await somniAudioEngine.stop();
  },
  saveLayerMix: (name) => {
    const state = get();
    const draft = name === undefined ? state.layerDraft : { ...state.layerDraft, name: name.trim() || 'Untitled mix', updatedAt: Date.now() };
    if (!isLayerDraftAudible(draft)) {
      set({ audioError: emptyAudioMessage });
      return null;
    }
    const saved = createLayerMixSession(draft, Date.now());
    set((current) => ({ layerDraft: draft, sessions: [...current.sessions.filter((session) => session.id !== saved.id), saved], savedSessionIds: [...new Set([...current.savedSessionIds, saved.id])], audioError: null }));
    return saved;
  },
  updateSettings: (patch) => set((state) => ({ settings: { ...state.settings, ...patch } })),
  setTheme: (themeId) => set((state) => ({ settings: { ...state.settings, themeId } })),
  clearHistory: () => set({ history: [] }),
  addJournalEntry: (entry) => set((state) => ({ journal: [entry, ...state.journal] })),
  addCustomTrigger: (trigger) => set((state) => ({ customTriggers: [trigger, ...state.customTriggers] })),
}), {
  name: 'somni-state-v2',
  version: 4,
  storage: createJSONStorage(() => AsyncStorage),
  migrate: (persisted) => {
    const state = persisted as Partial<SomniState>;
    return {
      ...state,
      sessions: (state.sessions ?? allBuiltInPresets).map(migrateSessionBinauralFlag),
      layerDraft: state.layerDraft ?? createInitialLayerDraft(),
      layerPreviewStatus: 'ready',
      managedAudioAssets: state.managedAudioAssets ?? [],
      settings: { ...defaultSettings, ...state.settings, themeId: state.settings?.themeId ?? 'night-observatory' },
    } as SomniState;
  },
  partialize: ({ sessions, layers, savedSessionIds, history, journal, customTriggers, settings, layerDraft, managedAudioAssets }) => ({ sessions, layers, savedSessionIds, history, journal, customTriggers, settings, layerDraft, managedAudioAssets }),
}));
