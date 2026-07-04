import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Body, Chip, H1, H2, Label, Screen, Surface } from '../../src/components/ui';
import { buildFavoriteDeleteConfirmation, buildFavoriteDeletedMessage, getSelectedSavedSessions, groupSavedSessions } from '../../src/domain/savedLibrary';
import type { SomniSession } from '../../src/domain/types';
import { useSomniStore } from '../../src/store/useSomniStore';
import { useSomniTheme } from '../../src/theme/ThemeProvider';
import { radii, spacing } from '../../src/theme/tokens';

type LibraryPage = 'all' | 'journeys';

const pageCopy: Record<LibraryPage, { label: string; title: string; emptyTitle: string; emptyDetail: string }> = {
  all: { label: 'All saved', title: 'Saved Library', emptyTitle: 'Your evening library is open', emptyDetail: 'Save a custom journey and it will wait for you here.' },
  journeys: { label: 'Journeys', title: 'Saved Journeys', emptyTitle: 'No saved Journeys yet', emptyDetail: 'Customize a Journey timeline and save it to keep it here.' },
};

export default function FavoritesScreen() {
  const theme = useSomniTheme();
  const [page, setPage] = useState<LibraryPage>('all');
  const [deletedMessage, setDeletedMessage] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [pendingDelete, setPendingDelete] = useState<SomniSession[]>([]);
  const sessions = useSomniStore((state) => state.sessions);
  const startSession = useSomniStore((state) => state.startSession);
  const deleteSavedSessions = useSomniStore((state) => state.deleteSavedSessions);
  const groups = useMemo(() => groupSavedSessions(sessions), [sessions]);
  const visible = groups[page];
  const copy = pageCopy[page];
  const selectedSessions = useMemo(() => getSelectedSavedSessions(visible, selectedIds), [visible, selectedIds]);
  const allVisibleSelected = visible.length > 0 && selectedSessions.length === visible.length;
  useEffect(() => {
    setSelectedIds((current) => new Set(visible.filter((session) => current.has(session.id)).map((session) => session.id)));
  }, [visible]);
  const deleteSessions = (items: SomniSession[]) => {
    if (items.length === 0) return;
    deleteSavedSessions(items.map((session) => session.id));
    setSelectedIds(new Set());
    setPendingDelete([]);
    setDeletedMessage(buildFavoriteDeletedMessage(items));
  };
  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleSelectAll = () => {
    setSelectedIds(allVisibleSelected ? new Set() : new Set(visible.map((session) => session.id)));
  };
  const confirmDeleteSelected = () => {
    if (selectedSessions.length === 0) return;
    setPendingDelete([...selectedSessions]);
  };
  const deleteCopy = pendingDelete.length > 0 ? buildFavoriteDeleteConfirmation(pendingDelete) : null;

  return (
    <Screen>
      <H1>Favorites</H1>
      <Body muted>Your saved sound library for custom journeys and favorites.</Body>
      {deletedMessage ? (
        <View accessibilityLiveRegion="polite" style={[styles.deletedBanner, { borderColor: theme.colors.green, backgroundColor: `${theme.colors.green}18` }]}>
          <Ionicons name="checkmark-circle-outline" size={18} color={theme.colors.green} />
          <Text style={[styles.deletedText, { color: theme.colors.text }]}>{deletedMessage}</Text>
        </View>
      ) : null}
      <View style={styles.pages}>
        {(Object.keys(pageCopy) as LibraryPage[]).map((key) => <Chip key={key} label={`${pageCopy[key].label} (${groups[key].length})`} selected={page === key} onPress={() => setPage(key)} />)}
      </View>

      <Surface style={styles.libraryHeader}>
        <View style={[styles.headerIcon, { backgroundColor: `${theme.colors.primary}1D` }]}>
          <Ionicons name={page === 'journeys' ? 'git-branch' : 'heart'} size={24} color={theme.colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <H2>{copy.title}</H2>
          <Text style={[styles.detail, { color: theme.colors.muted }]}>{visible.length} saved {page === 'all' ? 'items' : page}</Text>
        </View>
        {visible.length > 0 ? <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" accessibilityLabel={allVisibleSelected ? 'Clear selected favorites' : `Select all ${copy.title} items`} onPress={toggleSelectAll} style={[styles.selectAll, { borderColor: theme.colors.border }]}>
            <Text style={[styles.selectAllText, { color: theme.colors.text }]}>{allVisibleSelected ? 'Clear' : 'Select all'}</Text>
          </Pressable>
          {selectedSessions.length > 0 ? <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${selectedSessions.length} selected favorites`} onPress={confirmDeleteSelected} style={[styles.deleteSelected, { borderColor: theme.colors.danger }]}>
            <Ionicons name="trash-outline" size={17} color={theme.colors.danger} />
            <Text style={[styles.deleteSelectedText, { color: theme.colors.danger }]}>{selectedSessions.length}</Text>
          </Pressable> : null}
        </View> : null}
      </Surface>

      {visible.length === 0 ? (
        <Surface style={styles.empty}>
          <View style={[styles.heart, { backgroundColor: `${theme.colors.primary}1D` }]}><Ionicons name="bookmark-outline" size={30} color={theme.colors.primary} /></View>
          <Text style={[styles.title, { color: theme.colors.text }]}>{copy.emptyTitle}</Text>
          <Text style={[styles.emptyDetail, { color: theme.colors.muted }]}>{copy.emptyDetail}</Text>
        </Surface>
      ) : (
        <>
          <Label>{visible.length} saved</Label>
          <View style={[styles.list, { borderColor: theme.colors.divider }]}>
            {visible.map((session, index) => <SavedSessionRow key={session.id} session={session} index={index} selected={selectedIds.has(session.id)} onStart={() => startSession(session.id)} onToggleSelected={() => toggleSelected(session.id)} />)}
          </View>
        </>
      )}
      <Modal transparent animationType="fade" visible={pendingDelete.length > 0} onRequestClose={() => setPendingDelete([])}>
        <View style={styles.confirmOverlay}>
          <View style={[styles.confirmCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <View style={[styles.confirmIcon, { backgroundColor: `${theme.colors.danger}18` }]}>
              <Ionicons name="trash-outline" size={24} color={theme.colors.danger} />
            </View>
            <Text style={[styles.confirmTitle, { color: theme.colors.text }]}>{deleteCopy?.title}</Text>
            <Text style={[styles.confirmDetail, { color: theme.colors.muted }]}>{deleteCopy?.detail}</Text>
            <View style={styles.confirmActions}>
              <Pressable accessibilityRole="button" accessibilityLabel="Cancel delete favorites" onPress={() => setPendingDelete([])} style={[styles.cancelButton, { borderColor: theme.colors.border }]}>
                <Text style={[styles.cancelText, { color: theme.colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={deleteCopy?.action ?? 'Delete selected'} onPress={() => deleteSessions(pendingDelete)} style={[styles.confirmDeleteButton, { backgroundColor: theme.colors.danger }]}>
                <Text style={[styles.confirmDeleteText, { color: theme.colors.background }]}>{deleteCopy?.action}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function SavedSessionRow({ session, index, selected, onStart, onToggleSelected }: { session: SomniSession; index: number; selected: boolean; onStart: () => void; onToggleSelected: () => void }) {
  const theme = useSomniTheme();
  return (
    <View style={[styles.row, index > 0 && { borderTopColor: theme.colors.divider, borderTopWidth: StyleSheet.hairlineWidth }]}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} accessibilityLabel={`Select ${session.title}`} onPress={onToggleSelected} style={[styles.checkbox, { borderColor: selected ? theme.colors.primary : theme.colors.border, backgroundColor: selected ? theme.colors.primary : 'transparent' }]}>
        {selected ? <Ionicons name="checkmark" size={16} color={theme.colors.background} /> : null}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Start ${session.title}`} onPress={onStart} style={styles.favoriteLink}>
        <View style={[styles.icon, { backgroundColor: `${theme.colors.primary}1F` }]}><Ionicons name={session.icon as keyof typeof Ionicons.glyphMap} size={22} color={theme.colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.colors.text }]}>{session.title}</Text>
          <Text style={[styles.detail, { color: theme.colors.muted }]}>{session.mode} · {session.durationMinutes} min</Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pages: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  deletedBanner: { minHeight: 44, borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  deletedText: { flex: 1, fontSize: 13, fontWeight: '700' },
  libraryHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  headerActions: { alignItems: 'flex-end', gap: 8 },
  selectAll: { minHeight: 34, borderRadius: 17, borderWidth: 1, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center' },
  selectAllText: { fontSize: 11, fontWeight: '800' },
  deleteSelected: { minHeight: 38, borderRadius: 19, borderWidth: 1, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  deleteSelectedText: { fontSize: 11, fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: 50, gap: 10 },
  heart: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '700' },
  detail: { fontSize: 12, marginTop: 4, textTransform: 'capitalize' },
  emptyDetail: { fontSize: 12, marginTop: 4, textAlign: 'center', lineHeight: 18 },
  list: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 76 },
  checkbox: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  favoriteLink: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 48, height: 48, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  confirmOverlay: { flex: 1, backgroundColor: 'rgba(7, 10, 18, 0.62)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  confirmCard: { width: '100%', maxWidth: 360, borderRadius: radii.lg, borderWidth: 1, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
  confirmIcon: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  confirmTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  confirmDetail: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
  confirmActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, width: '100%' },
  cancelButton: { flex: 1, minHeight: 46, borderRadius: radii.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 13, fontWeight: '800' },
  confirmDeleteButton: { flex: 1, minHeight: 46, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  confirmDeleteText: { fontSize: 13, fontWeight: '800' },
});
