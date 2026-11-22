import { Switch } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

import type { IconName } from './icon';
import { SettingsRow } from './settings-section';

interface SwitchRowProps {
  label: string;
  /** Second line under the label. */
  description?: string;
  icon?: IconName;
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** Greys out the row and blocks changes (e.g. while a confirmation is in progress). */
  disabled?: boolean;
  /** Draws a hairline above the row; pass `true` for every row but the first. */
  separator?: boolean;
}

/** On/off setting for a `SettingsSection`. The whole row toggles, not only the switch. */
export function SwitchRow({
  label,
  description,
  icon,
  value,
  onValueChange,
  disabled = false,
  separator,
}: SwitchRowProps) {
  const { colors } = useTheme();

  return (
    <SettingsRow
      label={label}
      description={description}
      icon={icon}
      separator={separator}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      // The row is the accessible element, so screen readers announce one switch with its label.
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={description ? `${label}, ${description}` : label}
      accessory={
        <Switch
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          trackColor={{ true: colors.primary }}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      }
    />
  );
}
