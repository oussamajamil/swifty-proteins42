import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoundButton } from '@/components/ui/round-button';
import { Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';

import type { RenderMode } from './molecule-renderer';

const MODES: RenderMode[] = ['ball-and-stick', 'space-filling', 'sticks', 'wireframe'];

interface DisplayControlsProps {
  mode: RenderMode;
  onModeChange: (mode: RenderMode) => void;
  /** `null` hides the hydrogen toggle (molecule without hydrogens). */
  showHydrogens: boolean | null;
  onToggleHydrogens: () => void;
  onResetView: () => void;
}

/** Bottom controls of the 3D screen: display mode, hydrogen toggle, reset view. */
export function DisplayControls({
  mode,
  onModeChange,
  showHydrogens,
  onToggleHydrogens,
  onResetView,
}: DisplayControlsProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  // Landscape phones and tablets: a single row keeps the 3D view as tall as possible.
  const singleRow = window.width > window.height || window.width >= 700;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        singleRow && styles.singleRow,
        {
          paddingBottom: Math.max(insets.bottom, Spacing.md),
          paddingLeft: insets.left + Spacing.md,
          paddingRight: insets.right + Spacing.md,
        },
      ]}>
      <View style={styles.tools} pointerEvents="box-none">
        {showHydrogens !== null && (
          <RoundButton
            icon="atom"
            label={showHydrogens ? 'H' : t.viewer.hydrogensOff}
            active={showHydrogens}
            onPress={onToggleHydrogens}
            accessibilityLabel={showHydrogens ? t.viewer.hideHydrogens : t.viewer.showHydrogens}
          />
        )}
        <RoundButton icon="recenter" onPress={onResetView} accessibilityLabel={t.viewer.resetView} />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroller}
        contentContainerStyle={[styles.segments, { backgroundColor: colors.surface, borderColor: colors.border }]}
        accessibilityRole="tablist">
        {MODES.map((option) => {
          const active = option === mode;
          return (
            <Pressable
              key={option}
              onPress={() => onModeChange(option)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.segment, active && { backgroundColor: colors.primary }]}>
              <Text style={[styles.segmentText, { color: active ? colors.onPrimary : colors.text }]} numberOfLines={1}>
                {t.viewer.modes[option]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: Spacing.sm,
  },
  singleRow: {
    // Tools come first in the tree, so row-reverse puts them on the right.
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tools: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  scroller: {
    flexGrow: 0,
    flexShrink: 1,
    alignSelf: 'center',
    maxWidth: '100%',
  },
  segments: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  segment: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
