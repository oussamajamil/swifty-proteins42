import type { IconName } from '@/components/ui/icon';
import type { BiometricKind } from '@/lib/auth/biometrics';

/** Icon for each kind of biometric sign-in (Face ID, fingerprint…). */
export const BIOMETRIC_ICONS: Record<BiometricKind, IconName> = {
  face: 'face',
  fingerprint: 'fingerprint',
  iris: 'iris',
  generic: 'biometric',
};
