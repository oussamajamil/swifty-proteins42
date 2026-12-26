import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName } from './icon';

interface RoundButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  /** Optional short text next to the icon. */
  label?: string;
  /** Highlighted (toggle on). */
  active?: boolean;
  /** Shows a spinner and ignores taps. */
  loading?: boolean;
}

/** Floating circular button used over the 3D view. */
export function RoundButton({
  icon,
  accessibilityLabel,
  onPress,
  label,
  active = false,
  loading = false,
}: RoundButtonProps) {
  const { colors } = useTheme();
  const foreground = active ? colors.onPrimary : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: active ? colors.primary : colors.surface, borderColor: colors.border },
        pressed && styles.pressed,
      ]}>
      {loading ? <ActivityIndicator color={foreground} /> : <Icon name={icon} size={18} color={foreground} />}
      {label && <Text style={[styles.label, { color: foreground }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
});
