import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { describeLigandError } from '@/i18n/messages';
import type { Translations } from '@/i18n/translations/en';
import { toLigandLoadError, type LigandLoadError } from '@/lib/ligands/ligand-error';
import { loadLigand } from '@/lib/ligands/ligand-repository';

import { useI18n } from './use-i18n';

function showLoadError(t: Translations, error: LigandLoadError, retry: () => void) {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  const buttons = error.isRetryable
    ? [
        { text: t.common.cancel, style: 'cancel' as const },
        { text: t.common.retry, onPress: retry },
      ]
    : [{ text: t.common.ok }];
  const { title, message } = describeLigandError(t, error);
  Alert.alert(title, message, buttons);
}

/**
 * Downloads and parses a ligand, then opens the 3D screen.
 * While it runs, `loadingId` is set so the screen can show a loading indicator.
 */
export function useOpenLigand() {
  const { t } = useI18n();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  // Stop the download if the screen goes away (e.g. the app gets locked).
  useEffect(() => () => controllerRef.current?.abort(), []);

  const open = async (id: string) => {
    if (controllerRef.current) return; // one download at a time
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoadingId(id);

    try {
      await loadLigand(id, { signal: controller.signal });
      router.push({ pathname: '/ligand/[id]', params: { id } });
    } catch (caught) {
      const error = toLigandLoadError(caught);
      if (error.kind !== 'cancelled') showLoadError(t, error, () => open(id));
    } finally {
      controllerRef.current = null;
      setLoadingId(null);
    }
  };

  const cancel = () => controllerRef.current?.abort();

  return { loadingId, open, cancel };
}
