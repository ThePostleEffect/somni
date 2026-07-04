export type SessionMode = 'simple' | 'journey' | 'layers' | 'breathing' | 'asmr';
export type OrganicMode = 'static' | 'gentle' | 'natural' | 'dream';
export type BinauralWaveType = 'sine' | 'triangle' | 'soft-square' | 'square';
export type BinauralPulseShape = 'steady' | 'breathing' | 'waves' | 'flutter';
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

export interface AmbientLayer {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
  volume: number;
  stereo: StereoPosition;
  movement: boolean;
  fade: boolean;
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

export interface BinauralSettings {
  baseHz: number;
  beatHz: number;
  stereoSeparation: number;
  leftVolume: number;
  rightVolume: number;
  masterVolume: number;
  organicMode: OrganicMode;
  driftAmount: number;
  driftSpeed: number;
  randomization: number;
  waveType?: BinauralWaveType;
  pulseShape?: BinauralPulseShape;
  blend?: number;
  warmth?: number;
}

export interface BreathingSettings {
  inhale: number;
  holdIn: number;
  exhale: number;
  holdOut: number;
  guidance: 'visual' | 'audio' | 'both';
}

export interface FadeSettings {
  enabled: boolean;
  durationMinutes: number;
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

export interface SomniSession {
  id: string;
  title: string;
  subtitle: string;
  mode: SessionMode;
  durationMinutes: number;
  playbackVolume?: number;
  stages: SessionStage[];
  binauralEnabled?: boolean;
  binaural: BinauralSettings;
  ambientLayers: AmbientLayer[];
  importedLayers?: ImportedMixSource[];
  asmrTriggers: string[];
  breathing?: BreathingSettings;
  fade: FadeSettings;
  favorite: boolean;
  color: string;
  icon: string;
  builtIn?: boolean;
}

export interface ListeningRecord {
  id: string;
  sessionId: string;
  mode: SessionMode;
  completedMinutes: number;
  layerIds: string[];
  completedAt: number;
}

export interface JournalEntry {
  id: string;
  createdAt: number;
  sleepQuality: number;
  mood: number;
  energy: number;
  dreamNotes: string;
}

export interface CustomTrigger {
  id: string;
  name: string;
  category: string;
  uri: string;
  volume: number;
  stereo: StereoPosition;
  loopable: boolean;
}
