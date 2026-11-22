import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';

import { Icon } from './icon';

interface SearchFieldProps extends Omit<TextInputProps, 'style' | 'value' | 'onChangeText'> {
  value: string;
  onChangeText: (text: string) => void;
  ref?: Ref<TextInputInstance>;
}

/**
 * Controlled search input with a search icon and a clear button.
 * It renders every keystroke; debounce the value where it is consumed (see `useDebounce`).
 */
export function SearchField({ value, onChangeText, ref, accessibilityLabel, ...inputProps }: SearchFieldProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.field,
        { backgroundColor: colors.surfaceMuted, borderColor: focused ? colors.primary : 'transparent' },
      ]}>
      <Icon name="search" size={18} color={colors.textSecondary} />
      <TextInput
        ref={ref}
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        returnKeyType="search"
        {...inputProps}
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={accessibilityLabel ?? t.fields.search}
        placeholderTextColor={colors.textTertiary}
        selectionColor={colors.primary}
        onFocus={(event) => {
          setFocused(true);
          inputProps.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          inputProps.onBlur?.(event);
        }}
        style={[styles.input, { color: colors.text }]}
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t.fields.clearSearch}>
          <Icon name="clear" size={18} color={colors.textTertiary} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    fontSize: 17,
    paddingVertical: Spacing.sm,
  },
});
