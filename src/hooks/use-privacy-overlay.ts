import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { isBiometricPromptOpen } from '@/lib/auth/biometrics';

/**
 * Opens the `/privacy` overlay as soon as the app stops being active, so the app switcher
 * snapshot shows no data:
 * - iOS reports `inactive` (app switcher, Control Center, incoming call), then `background`.
 * - Android has no `inactive` state and goes straight to `background`.
 *
 * The overlay screen closes itself when the app is active again (see `app/privacy.tsx`).
 */
export function usePrivacyOverlay(enabled: boolean) {
  // Opened during the current inactive period, so `inactive` → `background` opens it only once.
  const openedRef = useRef(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        openedRef.current = false;
        return;
      }
      // The Face ID prompt also makes iOS report `inactive`: keep the app visible behind it.
      if (!enabled || openedRef.current || isBiometricPromptOpen()) return;
      openedRef.current = true;
      router.push('/privacy');
    });
    return () => subscription.remove();
  }, [enabled]);
}
