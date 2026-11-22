import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Button } from '@/components/ui/button';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';

interface LoadingOverlayProps {
  ligandId: string;
  fromCache: boolean;
  onCancel: () => void;
}

/** Blocks the list while a ligand is downloaded and parsed. */
export function LoadingOverlay({ ligandId, fromCache, onCancel }: LoadingOverlayProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <Animated.View
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(150)}
      style={[styles.overlay, { backgroundColor: colors.scrim }]}
      accessibilityViewIsModal>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.title, { color: colors.text }]} accessibilityLiveRegion="polite">
          {t.ligands.loading(ligandId)}
        </Text>
        <Text style={[styles.detail, { color: colors.textSecondary }]}>
          {fromCache ? t.ligands.openingOffline : t.ligands.downloading}
        </Text>
        <Button title={t.common.cancel} variant="ghost" onPress={onCancel} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  card: {
    minWidth: 240,
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  detail: {
    fontSize: 14,
  },
});
