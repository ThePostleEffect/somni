import type { SomniSession, SessionStage } from '../domain/types';

type PlaybackContext = { type: 'session'; id: string } | { type: 'temporarySession'; id: string } | { type: 'layerPreview'; id: string } | null;

export interface NowPlayingStageDetail {
  id: string;
  name: string;
  durationMinutes: number;
  description?: string;
}

export type NowPlayingDetails =
  | { visible: false }
  | {
      visible: true;
      playbackTypeLabel: 'Sleep Session' | 'Layer Preview' | 'Journey' | 'Binaural';
      title: string;
      subtitle: string;
      soundSummary: string;
      stages: NowPlayingStageDetail[];
      currentStage: NowPlayingStageDetail | null;
      progressNote: string | null;
    };

export function getNowPlayingDetails(input: {
  activePlaybackContext: PlaybackContext;
  sessions: SomniSession[];
  activeTemporarySession: SomniSession | null;
  activeLayerPreviewSession: SomniSession | null;
}): NowPlayingDetails {
  const context = input.activePlaybackContext;
  if (!context) return { visible: false };

  if (context.type === 'layerPreview') {
    const preview = input.activeLayerPreviewSession;
    if (!preview || preview.id !== context.id) return { visible: false };
    return {
      visible: true,
      playbackTypeLabel: 'Layer Preview',
      title: preview.title || 'Layer preview',
      subtitle: `${preview.durationMinutes} min preview`,
      soundSummary: summarizeSessionAudio(preview),
      stages: [],
      currentStage: null,
      progressNote: null,
    };
  }

  const session = context.type === 'temporarySession'
    ? input.activeTemporarySession?.id === context.id ? input.activeTemporarySession : undefined
    : input.sessions.find((item) => item.id === context.id);
  if (!session) return { visible: false };
  const isJourney = session.mode === 'journey';
  const stages = isJourney ? session.stages.map(toStageDetail) : [];
  return {
    visible: true,
    playbackTypeLabel: isJourney ? 'Journey' : isBinauralOnly(session) ? 'Binaural' : 'Sleep Session',
    title: session.title,
    subtitle: isJourney ? `${session.durationMinutes} min journey · ${session.stages.length} stages` : `${session.durationMinutes} min`,
    soundSummary: summarizeSessionAudio(session),
    stages,
    currentStage: null,
    progressNote: isJourney ? 'Exact journey progress is not tracked yet. This shows the planned stage order.' : null,
  };
}

function toStageDetail(stage: SessionStage): NowPlayingStageDetail {
  return {
    id: stage.id,
    name: stage.name,
    durationMinutes: stage.durationMinutes,
    description: stage.description,
  };
}

function summarizeSessionAudio(session: SomniSession): string {
  const labels: string[] = [];
  const enabledLayers = session.ambientLayers.filter((layer) => layer.enabled).map((layer) => layer.name);
  labels.push(...enabledLayers.slice(0, 3));
  const remainingLayers = enabledLayers.length - 3;
  if (remainingLayers > 0) labels.push(`${remainingLayers} more layer${remainingLayers === 1 ? '' : 's'}`);
  const importedCount = (session.importedLayers ?? []).filter((layer) => layer.enabled).length
    + session.stages.flatMap((stage) => stage.importedLayers ?? []).filter((layer) => layer.enabled).length;
  if (importedCount > 0) labels.push(`${importedCount} custom sound${importedCount === 1 ? '' : 's'}`);
  if (session.binauralEnabled ?? true) labels.push(`${session.binaural.beatHz.toFixed(1)} Hz tone`);
  return labels.length > 0 ? labels.join(' · ') : 'No active sound layers listed.';
}

function isBinauralOnly(session: SomniSession): boolean {
  const hasAmbient = session.ambientLayers.some((layer) => layer.enabled);
  const hasImported = (session.importedLayers ?? []).some((layer) => layer.enabled);
  return (session.binauralEnabled ?? true) && !hasAmbient && !hasImported;
}
