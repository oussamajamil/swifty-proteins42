import { useColorScheme } from 'react-native';

import { Colors, type ThemeColors } from '@/constants/theme';

import { useSettings } from './use-settings';

export function useTheme(): { colors: ThemeColors; isDark: boolean } {
  const systemScheme = useColorScheme();
  const { theme } = useSettings();
  // The saved preference wins, so the switch is instant on every platform (including web,
  // which has no native override); "system" follows the device.
  const isDark = theme === 'system' ? systemScheme === 'dark' : theme === 'dark';
  return { colors: isDark ? Colors.dark : Colors.light, isDark };
}
