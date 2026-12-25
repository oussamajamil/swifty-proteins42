import { router, useNavigation } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { PrivacyShield } from '@/components/launch-overlay';
export default function PrivacyOverlayScreen() {
  const navigation = useNavigation();

  useEffect(() => {
    const close = () => {
      if (navigation.canGoBack()) navigation.goBack();
      else router.replace('/');
    };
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
