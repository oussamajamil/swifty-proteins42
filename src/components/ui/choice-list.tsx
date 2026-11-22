import * as Haptics from 'expo-haptics';

import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName } from './icon';
import { SettingsRow, SettingsSection } from './settings-section';

export interface Choice<T extends string> {
  value: T;
  label: string;
  /** Second line under the label. */
  description?: string;
  icon?: IconName;
}

interface ChoiceListProps<T extends string> {
  title: string;
  /** Explanation shown under the list. */
  footer?: string;
  options: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Settings-style grouped list where exactly one row is checked. */
export function ChoiceList<T extends string>({ title, footer, options, value, onChange }: ChoiceListProps<T>) {
  const { colors } = useTheme();

  return (
    <SettingsSection title={title} footer={footer} accessibilityRole="radiogroup">
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <SettingsRow
            key={option.value}
            label={option.label}
            description={option.description}
            icon={option.icon}
            separator={index > 0}
            onPress={() => {
              if (selected) return;
              Haptics.selectionAsync().catch(() => {});
              onChange(option.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.description ? `${option.label}, ${option.description}` : option.label}
            accessory={selected && <Icon name="selected" size={20} color={colors.primary} />}
          />
        );
      })}
    </SettingsSection>
  );
}
