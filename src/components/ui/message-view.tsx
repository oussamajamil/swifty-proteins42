import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName } from './icon';

interface MessageViewProps {
  icon: IconName;
  tone?: 'neutral' | 'danger';
  title: string;
  message: string;
  /** Optional buttons shown under the message. */
  children?: ReactNode;
}

/** Centered icon + title + message, for empty and error states. */
export function MessageView({ icon, tone = 'neutral', title, message, children }: MessageViewProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <Icon name={icon} size={36} color={tone === 'danger' ? colors.danger : colors.textTertiary} />
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    textAlign: 'center',
    maxWidth: 360,
  },
  actions: {
    alignSelf: 'stretch',
    width: '100%',
    maxWidth: 360,
    marginTop: Spacing.md,
    marginHorizontal: 'auto',
    gap: Spacing.sm,
  },
});
