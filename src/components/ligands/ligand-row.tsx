import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';

/** Fixed row height (including spacing) lets the list skip measuring rows. */
export const LIGAND_ROW_HEIGHT = 68;

interface LigandRowProps {
  id: string;
  offline: boolean;
  disabled: boolean;
  onPress: (id: string) => void;
}

export function LigandRow({ id, offline, disabled, onPress }: LigandRowProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  // Spell the id letter by letter ("A T P") instead of reading it as a word.
  const label = t.ligands.rowLabel(id.split('').join(' '));
  return (
    <Pressable
      onPress={() => onPress(id)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={offline ? `${label}, ${t.ligands.availableOffline}` : label}
      accessibilityHint={t.ligands.rowHint}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.surfaceMuted : colors.surface, borderColor: colors.border },
      ]}>
      <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
        <Icon name="atom" size={22} color={colors.link} />
      </View>
      <View style={styles.texts}>
        <Text style={[styles.title, { color: colors.text }]}>{id}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {offline ? t.ligands.availableOffline : t.ligands.view3d}
        </Text>
      </View>
      {offline && <Icon name="offline" size={18} color={colors.success} />}
      <Icon name="chevron" size={16} color={colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    height: LIGAND_ROW_HEIGHT - Spacing.sm,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: Fonts.mono,
  },
  subtitle: {
    fontSize: 13,
  },
});
