import { buildFavoriteDeleteConfirmation, buildFavoriteDeletedMessage, getSelectedSavedSessions, groupSavedSessions } from '../savedLibrary';
import type { SomniSession } from '../types';
import { simplePresets } from '../../data/presets';

const session = (id: string, mode: SomniSession['mode'], favorite = true): SomniSession => ({
  ...simplePresets[0],
  id,
  title: id,
  mode,
  favorite,
  builtIn: false,
});

describe('groupSavedSessions', () => {
  it('keeps legacy layer mixes in all saved without exposing a separate Layers group', () => {
    const groups = groupSavedSessions([
      session('layer-one', 'layers'),
      session('journey-one', 'journey'),
      session('simple-one', 'simple'),
      session('hidden-layer', 'layers', false),
    ]);

    expect(groups.journeys.map((item) => item.id)).toEqual(['journey-one']);
    expect(groups.all.map((item) => item.id)).toEqual(['layer-one', 'journey-one', 'simple-one']);
    expect('layers' in groups).toBe(false);
  });
});

describe('buildFavoriteDeletedMessage', () => {
  it('names the favorite that was deleted', () => {
    expect(buildFavoriteDeletedMessage([session('Rain Mix', 'layers')])).toBe('Deleted Rain Mix.');
  });

  it('summarizes multiple deleted favorites with their names', () => {
    expect(buildFavoriteDeletedMessage([session('Rain Mix', 'layers'), session('Sleep Journey', 'journey')])).toBe('Deleted Rain Mix and Sleep Journey.');
  });
});

describe('buildFavoriteDeleteConfirmation', () => {
  it('creates confirmation copy for deleting selected favorites', () => {
    expect(buildFavoriteDeleteConfirmation([session('Sleep Journey', 'journey')])).toEqual({
      title: 'Delete 1 selected item?',
      detail: 'This will remove Sleep Journey from your saved library.',
      action: 'Delete selected',
    });
  });

  it('summarizes multiple selected favorites', () => {
    expect(buildFavoriteDeleteConfirmation([session('Rain Mix', 'layers'), session('Sleep Journey', 'journey')])).toEqual({
      title: 'Delete 2 selected items?',
      detail: 'This will remove Rain Mix and Sleep Journey from your saved library.',
      action: 'Delete selected',
    });
  });
});

describe('getSelectedSavedSessions', () => {
  it('returns selected saved sessions in visible list order', () => {
    const first = session('Rain Mix', 'layers');
    const second = session('Sleep Journey', 'journey');
    const third = session('Ocean Mix', 'layers');

    expect(getSelectedSavedSessions([first, second, third], new Set([third.id, first.id]))).toEqual([first, third]);
  });
});
