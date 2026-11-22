import { router, useNavigation } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { PrivacyShield } from '@/components/launch-overlay';

/**
 * Covers the app while it is not active. Opened by `usePrivacyOverlay`, closes itself as soon
 * as the app is active again.
 */
export default function PrivacyOverlayScreen() {
  const navigation = useNavigation();

  useEffect(() => {
    const close = () => {
      // This screen's own `goBack` removes this screen even if another one was pushed above it
      // while the app was inactive (e.g. a ligand finished loading); `router.back()` would
      // close that one instead.
      if (navigation.canGoBack()) navigation.goBack();
      else router.replace('/');
    };

    // The app may already be active again before this screen mounted (a quick glance at
    // Control Center), or the screen was opened by a link: close right away.
    if (AppState.currentState === 'active') {
      close();
      return;
    }

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') close();
    });
    return () => subscription.remove();
  }, [navigation]);

  return <PrivacyShield />;
}
