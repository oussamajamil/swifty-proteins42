import { useState } from 'react';

import { useDebounce } from '@/hooks/use-debounce';
import { searchLigands } from '@/lib/ligands/ligand-catalog';

export type LigandFilter = 'all' | 'offline';

/** Typing waits this long before the list updates. */
const SEARCH_DEBOUNCE_MS = 250;

/**
 * Search state for the ligand list: the live text for the input, a debounced
 * query for filtering, and an "all / offline" option.
 *
 * Clearing the field and switching options apply at once; only typing is debounced.
 */
export function useLigandSearch(ids: string[], offlineIds: ReadonlySet<string>) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LigandFilter>('all');

  // Debounce the trimmed text so a trailing space does not trigger a new search.
  const trimmed = query.trim();
  const debouncedQuery = useDebounce(trimmed, SEARCH_DEBOUNCE_MS);
  const activeQuery = trimmed ? debouncedQuery : '';

  const matches = searchLigands(ids, activeQuery);
  const offlineMatches = matches.filter((id) => offlineIds.has(id));

  return {
    /** Live input text — bind it to the search field. */
    query,
    setQuery,
    /** The query the results are based on. */
    activeQuery,
    filter,
    setFilter,
    results: filter === 'offline' ? offlineMatches : matches,
    /** Result count for each option, given the current query. */
    counts: { all: matches.length, offline: offlineMatches.length } satisfies Record<LigandFilter, number>,
  };
}
