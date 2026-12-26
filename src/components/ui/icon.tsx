import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

/** SF Symbols on iOS, Material Symbols on Android. */
const ICONS = {
  back: { ios: 'chevron.left', android: 'arrow_back' },
  share: { ios: 'square.and.arrow.up', android: 'share' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
  search: { ios: 'magnifyingglass', android: 'search' },
  clear: { ios: 'xmark.circle.fill', android: 'cancel' },
  close: { ios: 'xmark', android: 'close' },
  face: { ios: 'faceid', android: 'face' },
  fingerprint: { ios: 'touchid', android: 'fingerprint' },
  iris: { ios: 'eye', android: 'visibility' },
  biometric: { ios: 'lock.shield', android: 'fingerprint' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  offline: { ios: 'arrow.down.circle.fill', android: 'offline_pin' },
  recenter: { ios: 'scope', android: 'center_focus_strong' },
  show: { ios: 'eye', android: 'visibility' },
  hide: { ios: 'eye.slash', android: 'visibility_off' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  unchecked: { ios: 'circle', android: 'radio_button_unchecked' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'error' },
  atom: { ios: 'atom', android: 'science' },
  lock: { ios: 'lock.fill', android: 'lock' },
  user: { ios: 'person.fill', android: 'person' },
  mail: { ios: 'envelope', android: 'mail' },
  rotate: { ios: 'rotate.3d', android: '3d_rotation' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh' },
  settings: { ios: 'gearshape', android: 'settings' },
  selected: { ios: 'checkmark', android: 'check' },
  device: { ios: 'iphone', android: 'smartphone' },
  light: { ios: 'sun.max', android: 'light_mode' },
  dark: { ios: 'moon', android: 'dark_mode' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color: ColorValue;
}

export function Icon({ name, size = 20, color }: IconProps) {
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color}
      weight="medium"
      resizeMode="scaleAspectFit"
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
