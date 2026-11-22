import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type AccessibilityRole, type PressableProps } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName } from './icon';

interface SettingsSectionProps {
  title: string;
  /** Explanation shown under the card. */
  footer?: string;
  /** Role of the card, e.g. `radiogroup` for a list of choices. */
  accessibilityRole?: AccessibilityRole;
  children: ReactNode;
}

/** Settings-style group: small uppercase title, a card of rows, and an optional footer. */
export function SettingsSection({ title, footer, accessibilityRole, children }: SettingsSectionProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: colors.textSecondary }]} accessibilityRole="header">
        {title}
      </Text>
      <View
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityRole ? title : undefined}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {children}
      </View>
      {footer ? <Text style={[styles.footer, { color: colors.textSecondary }]}>{footer}</Text> : null}
    </View>
  );
}

type RowAccessibilityProps = Pick<
  PressableProps,
  'accessibilityRole' | 'accessibilityState' | 'accessibilityLabel' | 'accessibilityHint'
>;

interface SettingsRowProps extends RowAccessibilityProps {
  label: string;
  /** Second line under the label. */
  description?: string;
  icon?: IconName;
  /** Shown at the end of the row: a checkmark, a switch… */
  accessory?: ReactNode;
  /** Draws a hairline above the row; pass `true` for every row but the first. */
  separator?: boolean;
  /** Greys out the label and ignores presses; the description stays readable to explain why. */
  disabled?: boolean;
  onPress?: () => void;
}

/** One row of a `SettingsSection`. */
export function SettingsRow({
  label,
  description,
  icon,
  accessory,
  separator,
  disabled = false,
  onPress,
  ...accessibility
}: SettingsRowProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      {...accessibility}
      style={({ pressed }) => [
        styles.row,
        separator && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
        pressed && onPress && { backgroundColor: colors.surfaceMuted },
      ]}>
      {icon && (
        <View style={[styles.iconBadge, { backgroundColor: colors.surfaceMuted }, disabled && styles.dimmed]}>
          <Icon name={icon} size={18} color={colors.link} />
        </View>
      )}
      <View style={styles.texts}>
        <Text style={[styles.label, { color: colors.text }, disabled && styles.dimmed]}>{label}</Text>
        {description ? <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text> : null}
      </View>
      {accessory}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.sm,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    paddingHorizontal: Spacing.md,
  },
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  footer: {
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 52,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontSize: 17,
  },
  description: {
    fontSize: 13,
  },
  dimmed: {
    opacity: 0.45,
  },
});
