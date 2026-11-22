import { useSyncExternalStore } from 'react';

import { getSettings, subscribeToSettings, type Settings } from '@/lib/settings/settings-store';

/** The saved theme and language preferences. Change them with `updateSettings()`. */
export function useSettings(): Settings {
  return useSyncExternalStore(subscribeToSettings, getSettings);
}
