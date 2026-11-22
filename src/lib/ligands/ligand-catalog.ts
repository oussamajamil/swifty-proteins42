import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

import LIGANDS_FILE from '@/assets/data/ligands.txt';

import { normalizeLigandId } from './ligand-id';

export function parseLigandList(text: string): string[] {
  const ids = text
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('#'))
    .map(normalizeLigandId)
    .filter((id): id is string => id !== null);
  return [...new Set(ids)];
}

export function searchLigands(ids: string[], query: string): string[] {
  const needle = query.trim().toUpperCase();
  if (!needle) return ids;
  const matches = ids.filter((id) => id.includes(needle));
  return [...matches.filter((id) => id.startsWith(needle)), ...matches.filter((id) => !id.startsWith(needle))];
}

async function readLigandsFile(): Promise<string[]> {
  const asset = await Asset.fromModule(LIGANDS_FILE).downloadAsync();
  if (!asset.localUri) throw new Error('ligands.txt could not be opened');
  const ids = parseLigandList(await new File(asset.localUri).text());
  if (ids.length === 0) throw new Error('ligands.txt contains no valid ligand id');
  return ids;
}

let loadedIds: string[] | null = null;
let pending: Promise<string[]> | null = null;

export function getLoadedLigandIds(): string[] | null {
  return loadedIds;
}

export function loadLigandIds(): Promise<string[]> {
  pending ??= readLigandsFile().then(
    (ids) => (loadedIds = ids),
    (error) => {
      pending = null;
      throw error;
    },
  );
  return pending;
}
