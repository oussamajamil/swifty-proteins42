import { useEffect, useState } from 'react';

import { getLoadedLigandIds, loadLigandIds } from '@/lib/ligands/ligand-catalog';

type LigandIdsState = { status: 'loading' } | { status: 'ready'; ids: string[] } | { status: 'error' };

function initialState(): LigandIdsState {
  const ids = getLoadedLigandIds();
  return ids ? { status: 'ready', ids } : { status: 'loading' };
}

/** The ligand ids from `ligands.txt`, with loading / error states and a retry. */
export function useLigandIds(): { state: LigandIdsState; retry: () => void } {
  const [state, setState] = useState<LigandIdsState>(initialState);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadLigandIds().then(
      (ids) => active && setState({ status: 'ready', ids }),
      () => active && setState({ status: 'error' }),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  };

  return { state, retry };
}
