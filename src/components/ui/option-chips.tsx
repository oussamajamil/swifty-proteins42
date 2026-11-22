import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName } from './icon';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  /** Shown after the label, e.g. how many items the option matches. */
  count?: number;
}

interface OptionChipsProps<T extends string> {
  options: readonly ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Names the group for screen readers, e.g. "Show ligands". */
  accessibilityLabel: string;
}

/** Single-choice row of pill chips, for filters and search options. */
export function OptionChips<T extends string>({ options, value, onChange, accessibilityLabel }: OptionChipsProps<T>) {
  const { colors } = useTheme();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        const foreground = selected ? colors.onPrimary : colors.text;
        const secondary = selected ? colors.onPrimary : colors.textSecondary;

        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (selected) return;
              Haptics.selectionAsync().catch(() => {});
              onChange(option.value);
            }}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.count === undefined ? option.label : `${option.label}, ${option.count}`}
            style={({ pressed }) => [
              styles.chip,
              selected
                ? { backgroundColor: colors.primary, borderColor: colors.primary }
                : { backgroundColor: pressed ? colors.surfaceMuted : colors.surface, borderColor: colors.border },
            ]}>
            {option.icon && <Icon name={option.icon} size={14} color={secondary} />}
            <Text style={[styles.label, { color: foreground }]}>{option.label}</Text>
            {option.count !== undefined && <Text style={[styles.count, { color: secondary }]}>{option.count}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 32,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  count: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
});
