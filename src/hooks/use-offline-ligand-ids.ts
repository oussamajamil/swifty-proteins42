import { useSyncExternalStore } from 'react';

import { getOfflineLigandIds, subscribeToOfflineLigands } from '@/lib/ligands/ligand-repository';

/** Ligands whose `.cif` file is cached on the device and can be opened offline. */
export function useOfflineLigandIds(): ReadonlySet<string> {
  return useSyncExternalStore(subscribeToOfflineLigands, getOfflineLigandIds);
}
