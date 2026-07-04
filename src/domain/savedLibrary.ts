import type { SomniSession } from './types';

export interface SavedSessionGroups {
  all: SomniSession[];
  journeys: SomniSession[];
}

export function groupSavedSessions(sessions: SomniSession[]): SavedSessionGroups {
  const all = sessions.filter((session) => session.favorite);
  return {
    all,
    journeys: all.filter((session) => session.mode === 'journey'),
  };
}

export function buildFavoriteDeletedMessage(sessions: SomniSession[]): string {
  if (sessions.length === 0) return '';
  const names = sessions.map((session) => session.title.trim() || 'Untitled favorite');
  if (names.length === 1) return `Deleted ${names[0]}.`;
  if (names.length === 2) return `Deleted ${names[0]} and ${names[1]}.`;
  const visibleNames = names.slice(0, 3).join(', ');
  const remaining = names.length - 3;
  return remaining > 0 ? `Deleted ${visibleNames}, and ${remaining} more.` : `Deleted ${visibleNames}.`;
}

export function buildFavoriteDeleteConfirmation(sessions: SomniSession[]) {
  const count = sessions.length;
  const names = sessions.map((session) => session.title.trim() || 'Untitled favorite');
  const title = `Delete ${count} selected ${count === 1 ? 'item' : 'items'}?`;
  const namedItems = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names.slice(0, 3).join(', ')}${names.length > 3 ? `, and ${names.length - 3} more` : ''}`;
  return {
    title,
    detail: `This will remove ${namedItems || 'the selected items'} from your saved library.`,
    action: 'Delete selected',
  };
}

export function getSelectedSavedSessions(sessions: SomniSession[], selectedIds: Set<string>): SomniSession[] {
  return sessions.filter((session) => selectedIds.has(session.id));
}
