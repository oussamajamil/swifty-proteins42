import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';
import type { Atom } from '@/lib/chem/molecule';

export interface TooltipAnchor {
  x: SharedValue<number>;
  y: SharedValue<number>;
  radius: SharedValue<number>;
  visible: SharedValue<boolean>;
  viewWidth: SharedValue<number>;
  viewHeight: SharedValue<number>;
}

interface AtomTooltipProps {
  atom: Atom;
  bondCount: number;
  anchor: TooltipAnchor;
}

const MARGIN = 8;
const GAP = 10;

function formatCoordinate(value: number): string {
  return value.toFixed(2);
}

/** Black or white, whichever is more readable on the given CPK colour (WCAG luminance). */
function readableTextColor(hex: string): string {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return luminance > 0.179 ? '#0B1220' : '#FFFFFF';
}

/**
 * Floating card next to the selected atom. Its position is driven by shared values that the
 * renderer updates after each frame, so it follows the atom while the molecule rotates
 * without re-rendering React.
 */
export function AtomTooltip({ atom, bondCount, anchor }: AtomTooltipProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const width = useSharedValue(0);
  const height = useSharedValue(0);

  const onLayout = (event: LayoutChangeEvent) => {
    width.set(event.nativeEvent.layout.width);
    height.set(event.nativeEvent.layout.height);
  };

  const animatedStyle = useAnimatedStyle(() => {
    const w = width.get();
    const h = height.get();
    const maxX = Math.max(MARGIN, anchor.viewWidth.get() - w - MARGIN);
    const maxY = Math.max(MARGIN, anchor.viewHeight.get() - h - MARGIN);
    const x = Math.min(Math.max(anchor.x.get() - w / 2, MARGIN), maxX);
    // Prefer above the atom; flip below when there is no room.
    let y = anchor.y.get() - anchor.radius.get() - GAP - h;
    if (y < MARGIN) y = anchor.y.get() + anchor.radius.get() + GAP;
    y = Math.min(Math.max(y, MARGIN), maxY);
    return {
      opacity: anchor.visible.get() && w > 0 ? 1 : 0,
      transform: [{ translateX: x }, { translateY: y }],
    };
  });

  const { element } = atom;
  const elementName = t.elementNames[element.symbol] ?? element.name;
  const charge = atom.charge === 0 ? null : atom.charge > 0 ? `+${atom.charge}` : `${atom.charge}`;
  const details = [
    t.viewer.bonds(bondCount),
    charge && t.atom.charge(charge),
    atom.aromatic && t.atom.aromatic,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Animated.View
      pointerEvents="none"
      onLayout={onLayout}
      accessibilityLiveRegion="polite"
      accessibilityLabel={t.atom.label(elementName, atom.id, details)}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, animatedStyle]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: element.color, borderColor: colors.border }]}>
          <Text style={[styles.symbol, { color: readableTextColor(element.color) }]}>{element.symbol}</Text>
        </View>
        <View style={styles.titles}>
          <Text style={[styles.name, { color: colors.text }]}>{elementName}</Text>
          <Text style={[styles.atomId, { color: colors.textSecondary }]}>{t.atom.title(atom.id)}</Text>
        </View>
      </View>
      <Text style={[styles.detail, { color: colors.textSecondary }]}>{details}</Text>
      <Text style={[styles.coordinates, { color: colors.textSecondary }]}>
        x {formatCoordinate(atom.x)} y {formatCoordinate(atom.y)} z {formatCoordinate(atom.z)} Å
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 0,
    top: 0,
    maxWidth: 260,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.xs,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: {
    fontSize: 16,
    fontWeight: '800',
  },
  titles: {
    flexShrink: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
  },
  atomId: {
    fontSize: 13,
    fontFamily: Fonts.mono,
  },
  detail: {
    fontSize: 13,
  },
  coordinates: {
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
});
