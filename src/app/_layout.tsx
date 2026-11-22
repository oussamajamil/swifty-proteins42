import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LaunchOverlay } from '@/components/launch-overlay';
import { useI18n } from '@/hooks/use-i18n';
import { usePrivacyOverlay } from '@/hooks/use-privacy-overlay';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { ToastProvider } from '@/providers/toast-provider';

// Keep the native splash screen up until <LaunchOverlay> (which looks identical) is rendered.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 250, fade: true });

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const base = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.link,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemeProvider value={navigationTheme}>
        <ToastProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </ToastProvider>
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { session, isReady } = useAuth();
  const { privacyOverlay } = useSettings();
  const { t } = useI18n();

  // Signed-out screens show nothing private, and /privacy is only reachable while signed in.
  usePrivacyOverlay(privacyOverlay && !!session);

  return (
    <>
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        {/* Reachable only while signed out. */}
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="register" options={{ title: t.navigation.createAccount }} />
        </Stack.Protected>

        {/* Reachable only while signed in. When the session is dropped (sign-out or app sent
            to the background) these screens are removed and the user lands on /login. */}
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="index" options={{ title: t.navigation.ligands }} />
          {/* The 3D screen draws its own top bar over a full-screen view. */}
          <Stack.Screen name="ligand/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ title: t.navigation.settings }} />
          {/* Covers the app while it is inactive. No animation, so it is in place before the
              app switcher snapshot; transparentModal keeps the screen below (and its 3D view) mounted. */}
          <Stack.Screen
            name="privacy"
            options={{
              presentation: 'transparentModal',
              animation: 'none',
              headerShown: false,
              gestureEnabled: false,
            }}
          />
        </Stack.Protected>
      </Stack>

      <LaunchOverlay ready={isReady} />
    </>
  );
}
