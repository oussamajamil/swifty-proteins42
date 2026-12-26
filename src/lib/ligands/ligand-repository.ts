import { Directory, File, Paths } from 'expo-file-system';
import * as Network from 'expo-network';

import type { Ligand } from '@/lib/chem/molecule';

import { LigandLoadError, toLigandLoadError } from './ligand-error';
import { normalizeLigandId } from './ligand-id';
import { parseLigand } from './parse-ligand';

const RCSB_LIGAND_URL = 'https://files.rcsb.org/ligands/view/';
const REQUEST_TIMEOUT_MS = 15_000;
/** Ligand files are a few KB; anything this large is not a ligand file. */
const MAX_RESPONSE_LENGTH = 5 * 1024 * 1024;
const MEMORY_CACHE_SIZE = 16;
const CACHE_DIRECTORY_NAME = 'ligand-cache';

export type LigandSource = 'network' | 'offline-cache' | 'memory';

export interface LoadedLigand {
  ligand: Ligand;
  source: LigandSource;
}

const memoryCache = new Map<string, Ligand>();

function remember(ligand: Ligand): void {
  memoryCache.delete(ligand.id);
  memoryCache.set(ligand.id, ligand);
  while (memoryCache.size > MEMORY_CACHE_SIZE) {
    const oldest = memoryCache.keys().next().value;
    if (oldest === undefined) break;
    memoryCache.delete(oldest);
  }
}

export function peekLigand(id: string): Ligand | undefined {
  return memoryCache.get(id);
}

let cachedIds: Set<string> | null = null;
const cacheListeners = new Set<() => void>();

function cacheDirectory(): Directory {
  const directory = new Directory(Paths.document, CACHE_DIRECTORY_NAME);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

function cacheFile(id: string): File {
  return new File(cacheDirectory(), `${id}.cif`);
}

function notifyCacheListeners(): void {
  cacheListeners.forEach((listener) => listener());
}

export function getOfflineLigandIds(): ReadonlySet<string> {
  if (!cachedIds) {
    cachedIds = new Set();
    try {
      for (const entry of cacheDirectory().list()) {
        if (entry instanceof File && entry.name.endsWith('.cif')) {
          const id = normalizeLigandId(entry.name.slice(0, -4));
          if (id) cachedIds.add(id);
        }
      }
    } catch {}
  }
  return cachedIds;
}

export function subscribeToOfflineLigands(listener: () => void): () => void {
  cacheListeners.add(listener);
  return () => cacheListeners.delete(listener);
}

function updateCachedIds(id: string, present: boolean): void {
  const next = new Set(getOfflineLigandIds());
  if (present) next.add(id);
  else next.delete(id);
  cachedIds = next;
  notifyCacheListeners();
}

async function readFromDisk(id: string): Promise<Ligand | null> {
  const file = cacheFile(id);
  if (!file.exists) return null;
  try {
    return parseLigand(await file.text(), id);
  } catch {
    try {
      file.delete();
    } catch {}
    updateCachedIds(id, false);
    return null;
  }
}

async function writeToDisk(id: string, text: string): Promise<void> {
  try {
    const file = cacheFile(id);
    file.create({ overwrite: true });
    await file.write(text);
    updateCachedIds(id, true);
  } catch {}
}

async function isDeviceOffline(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === false;
  } catch {
    return false;
  }
}

async function download(id: string, signal?: AbortSignal): Promise<string> {
  if (await isDeviceOffline()) throw new LigandLoadError('offline');
  if (signal?.aborted) throw new LigandLoadError('cancelled');

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  const toNetworkError = async (error: unknown): Promise<LigandLoadError> => {
    const detail = error instanceof Error ? error.message : String(error);
    if (signal?.aborted) return new LigandLoadError('cancelled');
    if (timedOut) return new LigandLoadError('timeout', { detail });
    if (await isDeviceOffline()) return new LigandLoadError('offline', { detail });
    return new LigandLoadError('unreachable', { detail });
  };

  try {
    let response: Response;
    try {

      console.log("heelo",id)
      console.log("=========================================")
      response = await fetch(`${RCSB_LIGAND_URL}${encodeURIComponent(id)}.cif`, {
        signal: controller.signal,
        headers: { Accept: 'chemical/x-mmcif, text/plain;q=0.9, */*;q=0.1' },
      });
      console.log(response)
       console.log("=========================================")
    } catch (error) {
      throw await toNetworkError(error);
    }

    if (response.status === 404) throw new LigandLoadError('not-found');
    if (!response.ok) {
      throw new LigandLoadError('server', { status: response.status, detail: `HTTP ${response.status}` });
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('html')) {
      throw new LigandLoadError('parse', { detail: `Unexpected content type ${contentType}` });
    }
    const declaredLength = Number(response.headers.get('content-length'));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_RESPONSE_LENGTH) {
      throw new LigandLoadError('too-large', { detail: `${declaredLength} bytes` });
    }

    let text: string;
    try {
      text = await response.text();
    } catch (error) {
      throw await toNetworkError(error);
    }
    if (text.length > MAX_RESPONSE_LENGTH) {
      throw new LigandLoadError('too-large', { detail: `${text.length} characters` });
    }
    return text;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

export async function loadLigand(rawId: string, options: { signal?: AbortSignal } = {}): Promise<LoadedLigand> {
  const { signal } = options;
  try {
    const id = normalizeLigandId(rawId);
    if (!id) throw new LigandLoadError('invalid-id', { detail: rawId });

    const inMemory = memoryCache.get(id);
    if (inMemory) {
      remember(inMemory);
      return { ligand: inMemory, source: 'memory' };
    }

    const fromDisk = await readFromDisk(id);
    if (signal?.aborted) throw new LigandLoadError('cancelled');
    if (fromDisk) {
      remember(fromDisk);
      return { ligand: fromDisk, source: 'offline-cache' };
    }

    const text = await download(id, signal);
    if (signal?.aborted) throw new LigandLoadError('cancelled');

    const ligand = parseLigand(text, id);
    remember(ligand);
    await writeToDisk(id, text);
    return { ligand, source: 'network' };
  } catch (error) {
    const loadError = toLigandLoadError(error);
    if (__DEV__ && loadError.kind !== 'cancelled') {
      console.warn(`[ligand] ${rawId}: ${loadError.kind}${loadError.detail ? ` (${loadError.detail})` : ''}`);
    }
    throw loadError;
  }
}
