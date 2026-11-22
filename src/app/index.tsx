import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LIGAND_ROW_HEIGHT, LigandRow } from '@/components/ligands/ligand-row';
import { LoadingOverlay } from '@/components/ligands/loading-overlay';
import { SearchBar } from '@/components/ligands/search-bar';
import { Button } from '@/components/ui/button';
import { HeaderButton } from '@/components/ui/header-button';
import { MessageView } from '@/components/ui/message-view';
import { MAX_CONTENT_WIDTH, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useLigandIds } from '@/hooks/use-ligand-ids';
import { useLigandSearch, type LigandFilter } from '@/hooks/use-ligand-search';
import { useOfflineLigandIds } from '@/hooks/use-offline-ligand-ids';
import { useOpenLigand } from '@/hooks/use-open-ligand';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';

export default function LigandListScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { session, signOut } = useAuth();
  const { state, retry } = useLigandIds();
  const offlineIds = useOfflineLigandIds();
  const { loadingId, open, cancel } = useOpenLigand();

  const confirmSignOut = () =>
    Alert.alert(t.auth.signOutTitle, t.auth.signedInAs(session?.username ?? ''), [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.auth.signOut, style: 'destructive', onPress: signOut },
    ]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerActions}>
              <HeaderButton
                icon="settings"
                accessibilityLabel={t.navigation.settings}
                onPress={() => router.push('/settings')}
              />
              <HeaderButton icon="logout" accessibilityLabel={t.auth.signOut} onPress={confirmSignOut} />
            </View>
          ),
        }}
      />

      <SafeAreaView edges={['left', 'right']} style={styles.content}>
        {state.status === 'loading' && <ActivityIndicator size="large" style={styles.spinner} />}

        {state.status === 'error' && (
          <MessageView icon="warning" tone="danger" title={t.ligands.loadFailedTitle} message={t.ligands.loadFailed}>
            <Button title={t.common.tryAgain} icon="refresh" onPress={retry} />
          </MessageView>
        )}

        {state.status === 'ready' && (
          <LigandList ids={state.ids} offlineIds={offlineIds} disabled={loadingId !== null} onOpen={open} />
        )}
      </SafeAreaView>

      {loadingId && <LoadingOverlay ligandId={loadingId} fromCache={offlineIds.has(loadingId)} onCancel={cancel} />}
    </View>
  );
}

interface LigandListProps {
  ids: string[];
  offlineIds: ReadonlySet<string>;
  disabled: boolean;
  onOpen: (id: string) => void;
}

function LigandList({ ids, offlineIds, disabled, onOpen }: LigandListProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { query, setQuery, activeQuery, filter, setFilter, results, counts } = useLigandSearch(ids, offlineIds);
  // Rows start below the list header, so its height is part of every row offset.
  const [headerHeight, setHeaderHeight] = useState(0);

  const narrowed = activeQuery !== '' || filter !== 'all';
  const summary = narrowed
    ? t.ligands.filteredSummary(results.length, ids.length)
    : t.ligands.summary(ids.length, counts.offline);

  return (
    <FlatList
      data={results}
      keyExtractor={(id) => id}
      renderItem={({ item }) => (
        <LigandRow id={item} offline={offlineIds.has(item)} disabled={disabled} onPress={onOpen} />
      )}
      // The search bar is part of the list (not pinned above it) so the scroll view below handles
      // the header inset. Passed as an element, not a component, so the field keeps focus while typing.
      ListHeaderComponent={
        <View style={styles.header} onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>
          <SearchBar
            query={query}
            onQueryChange={setQuery}
            filter={filter}
            onFilterChange={setFilter}
            counts={counts}
          />
          <Text style={[styles.summary, { color: colors.textSecondary }]} accessibilityLiveRegion="polite">
            {summary}
          </Text>
        </View>
      }
      // Rows have a fixed height, so the list can jump anywhere without measuring.
      getItemLayout={(_, index) => ({
        length: LIGAND_ROW_HEIGHT,
        offset: headerHeight + LIGAND_ROW_HEIGHT * index,
        index,
      })}
      // On iOS 26 the screen extends under the glass navigation bar: UIKit insets the list below
      // the bar and rows scroll underneath it. Where the bar does not overlap the list, the
      // top inset is 0, so it can never be applied twice. iOS only; no effect on Android.
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.listContent}
      ListEmptyComponent={<EmptyResults query={activeQuery} filter={filter} />}
    />
  );
}

function EmptyResults({ query, filter }: { query: string; filter: LigandFilter }) {
  const { t } = useI18n();
  if (filter === 'offline' && !query) {
    return <MessageView icon="offline" title={t.ligands.noOfflineTitle} message={t.ligands.noOffline} />;
  }
  return (
    <MessageView
      icon="search"
      title={t.ligands.noMatchTitle}
      message={filter === 'offline' ? t.ligands.noOfflineMatch(query) : t.ligands.noMatch(query)}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  spinner: {
    flex: 1,
  },
  header: {
    paddingTop: Spacing.md,
    gap: Spacing.sm,
  },
  summary: {
    fontSize: 13,
    marginBottom: Spacing.xs,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
});
