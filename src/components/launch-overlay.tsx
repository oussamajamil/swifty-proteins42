import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { BRAND_BACKGROUND, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';

/** JS start time, close enough to app launch for the minimum display duration. */
const LAUNCHED_AT = Date.now();
/** The subject requires the launch screen to stay visible for at least 1–2 seconds. */
const MIN_VISIBLE_MS = 1800;
/** Never block the app if something during start-up hangs. */
const MAX_WAIT_MS = 6000;

/**
 * Continues the native splash screen (same colour and logo) and adds the app name with a
 * short entrance animation, then fades out once the app is ready and the minimum time passed.
 */
export function LaunchOverlay({ ready }: { ready: boolean }) {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(true);
  const overlayOpacity = useSharedValue(1);
  const logoScale = useSharedValue(0.9);
  const textOpacity = useSharedValue(0);

  useEffect(() => {
    logoScale.set(withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
    textOpacity.set(withDelay(200, withTiming(1, { duration: 500 })));
  }, [logoScale, textOpacity]);

  useEffect(() => {
    const elapsed = Date.now() - LAUNCHED_AT;
    const delay = ready ? Math.max(0, MIN_VISIBLE_MS - elapsed) : Math.max(0, MAX_WAIT_MS - elapsed);
    const timer = setTimeout(() => {
      overlayOpacity.set(
        withTiming(0, { duration: 350 }, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        }),
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [ready, overlayOpacity]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.get() }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ scale: logoScale.get() }] }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.get(),
    transform: [{ translateY: (1 - textOpacity.get()) * 8 }],
  }));

  if (!mounted) return null;

  return (
    <Animated.View
      style={[styles.container, overlayStyle]}
      // The native splash is hidden only once this identical-looking view is on screen.
      onLayout={() => SplashScreen.hide()}
      accessible
      accessibilityLabel={t.launch.starting}>
      <Animated.View style={logoStyle}>
        <Image source={require('@/assets/images/splash-icon.png')} style={styles.logo} resizeMode="contain" />
      </Animated.View>
      <Animated.View style={[styles.texts, textStyle]}>
        <Text style={styles.title}>Swifty Protein</Text>
        <Text style={styles.subtitle}>{t.launch.tagline}</Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Covers the app while it is inactive so the app switcher snapshot shows no data. */
export function PrivacyShield() {
  return (
    <View style={styles.container} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={require('@/assets/images/splash-icon.png')} style={styles.logo} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: BRAND_BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 140,
    height: 140,
  },
  texts: {
    position: 'absolute',
    top: '50%',
    marginTop: 92,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  subtitle: {
    color: '#A9B3C4',
    fontSize: 15,
    fontWeight: '500',
  },
});
