import { StyleSheet, View } from 'react-native';

import { OptionChips, type ChipOption } from '@/components/ui/option-chips';
import { SearchField } from '@/components/ui/search-field';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import type { LigandFilter } from '@/hooks/use-ligand-search';

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  filter: LigandFilter;
  onFilterChange: (filter: LigandFilter) => void;
  counts: Record<LigandFilter, number>;
}

/** Ligand search: the id search field plus the "All / Offline" options. */
export function SearchBar({ query, onQueryChange, filter, onFilterChange, counts }: SearchBarProps) {
  const { t } = useI18n();
  const options: ChipOption<LigandFilter>[] = [
    { value: 'all', label: t.ligands.filterAll, count: counts.all },
    { value: 'offline', label: t.ligands.filterOffline, icon: 'offline', count: counts.offline },
  ];

  return (
    <View style={styles.container}>
      <SearchField
        value={query}
        onChangeText={onQueryChange}
        placeholder={t.ligands.searchPlaceholder}
        autoCapitalize="characters"
        maxLength={10}
        accessibilityLabel={t.ligands.searchLabel}
        accessibilityHint={t.ligands.searchHint}
      />
      <OptionChips options={options} value={filter} onChange={onFilterChange} accessibilityLabel={t.ligands.filterLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
});
