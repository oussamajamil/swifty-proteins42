const LIGAND_ID_PATTERN = /^[A-Z0-9]{1,5}$/;

export function normalizeLigandId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const id = raw.trim().toUpperCase();
  return LIGAND_ID_PATTERN.test(id) ? id : null;
}
