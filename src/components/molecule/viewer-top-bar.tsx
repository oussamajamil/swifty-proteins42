import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoundButton } from '@/components/ui/round-button';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';

interface ViewerTopBarProps {
  title: string;
  subtitle?: string;
  detail?: string;
  /** Button shown on the right (e.g. Share). */
  action?: ReactNode;
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Top bar of the 3D screen. It replaces the native header so the 3D view can use the whole
 * screen, and is placed from the safe-area insets, so it looks the same on every iOS/Android
 * version (the native header's layout differs, e.g. on iOS 26).
 */
export function ViewerTopBar({ title, subtitle, detail, action }: ViewerTopBarProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.bar,
        {
          paddingTop: insets.top + Spacing.sm,
          paddingLeft: insets.left + Spacing.md,
          paddingRight: insets.right + Spacing.md,
        },
      ]}>
      <RoundButton icon="back" accessibilityLabel={t.viewer.back} onPress={goBack} />

      <View
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        accessible
        accessibilityRole="header">
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {title}
          {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}> · {subtitle}</Text> : null}
        </Text>
        {detail ? (
          <Text style={[styles.detail, { color: colors.textSecondary }]} numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>

      {/* Keeps the title card the same width when there is no action. */}
      {action ?? <View style={styles.spacer} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  card: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    fontFamily: Fonts.mono,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  detail: {
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  spacer: {
    width: 44,
  },
});
