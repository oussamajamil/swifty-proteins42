import type { LigandLoadError } from '@/lib/ligands/ligand-error';

import type { Translations } from './translations/en';

/** Title and message shown to the user for a ligand loading error. */
export function describeLigandError(t: Translations, error: LigandLoadError): { title: string; message: string } {
  const copy = t.ligandErrors[error.kind];
  if (error.kind === 'server' && error.status) return { title: copy.title, message: t.serverErrorWithStatus(error.status) };
  return copy;
}
