import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

/**
 * Expo Go has no Face ID permission text (`NSFaceIDUsageDescription`), so iOS never shows the
 * Face ID prompt there. A development or release build gets it from `faceIDPermission` in app.json.
 */
const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
let warnedAboutExpoGo = false;

export type BiometricKind = 'face' | 'fingerprint' | 'iris' | 'generic';

export type BiometricMethod = 'faceId' | 'touchId' | 'fingerprint' | 'faceUnlock' | 'iris' | 'biometrics';

export interface BiometricSupport {
  hasHardware: boolean;
  isEnrolled: boolean;
  isAvailable: boolean;
  kind: BiometricKind;
  method: BiometricMethod;
}

export const NO_BIOMETRICS: BiometricSupport = {
  hasHardware: false,
  isEnrolled: false,
  isAvailable: false,
  kind: 'generic',
  method: 'biometrics',
};

function describe(types: LocalAuthentication.AuthenticationType[]): Pick<BiometricSupport, 'kind' | 'method'> {
  const { FACIAL_RECOGNITION, FINGERPRINT, IRIS } = LocalAuthentication.AuthenticationType;
  const hasFace = types.includes(FACIAL_RECOGNITION);
  const hasFinger = types.includes(FINGERPRINT);
  const hasIris = types.includes(IRIS);

  if (Platform.OS === 'ios') {
    if (hasFace) return { kind: 'face', method: 'faceId' };
    if (hasFinger) return { kind: 'fingerprint', method: 'touchId' };
  }
  if ([hasFace, hasFinger, hasIris].filter(Boolean).length > 1) return { kind: 'generic', method: 'biometrics' };
  if (hasFinger) return { kind: 'fingerprint', method: 'fingerprint' };
  if (hasFace) return { kind: 'face', method: 'faceUnlock' };
  if (hasIris) return { kind: 'iris', method: 'iris' };
  return { kind: 'generic', method: 'biometrics' };
}

export async function getBiometricSupport(): Promise<BiometricSupport> {
  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const { kind, method } = describe(types);

    // Don't offer Face ID where it can only fail (see IS_EXPO_GO).
    const faceIdBlocked = Platform.OS === 'ios' && method === 'faceId' && IS_EXPO_GO;
    if (faceIdBlocked && __DEV__ && !warnedAboutExpoGo) {
      warnedAboutExpoGo = true;
      console.warn(
        '[biometrics] Face ID is not supported in Expo Go, so it is hidden. ' +
          'Use a development build to test it: npx expo run:ios',
      );
    }

    return {
      hasHardware,
      isEnrolled,
      isAvailable: hasHardware && isEnrolled && !faceIdBlocked,
      kind,
      method,
    };
  } catch {
    return NO_BIOMETRICS;
  }
}

export type BiometricErrorCode =
  | 'failed'
  | 'lockout'
  | 'cancelled'
  | 'interrupted'
  | 'fallback'
  | 'timeout'
  | 'not-enrolled'
  | 'no-passcode'
  | 'not-available'
  | 'not-configured'
  | 'unknown';

/** On failure, the UI shows the translated text for `code` (see `biometricErrors`). */
export type BiometricResult = { success: true } | { success: false; code: BiometricErrorCode };

function toErrorCode(error: string): BiometricErrorCode {
  switch (error) {
    case 'authentication_failed':
    case 'unable_to_process':
      return 'failed';
    case 'lockout':
      return 'lockout';
    case 'user_cancel':
      return 'cancelled';
    case 'system_cancel':
    case 'app_cancel':
    case 'invalid_context':
      return 'interrupted';
    case 'user_fallback':
      return 'fallback';
    case 'timeout':
      return 'timeout';
    case 'not_enrolled':
      return 'not-enrolled';
    case 'passcode_not_set':
      return 'no-passcode';
    case 'not_available':
      return 'not-available';
    // iOS: the app has no Face ID permission text, so the prompt is never shown.
    case 'missing_usage_description':
      return 'not-configured';
    default:
      return 'unknown';
  }
}

let promptOpen = false;

/**
 * True while the system biometric prompt is on screen. iOS reports the app as `inactive`
 * during the prompt, which must not be mistaken for the user leaving the app.
 */
export function isBiometricPromptOpen(): boolean {
  return promptOpen;
}

/** Shows the system biometric prompt. Never throws. */
export async function authenticateWithBiometrics(options: {
  promptMessage: string;
  cancelLabel: string;
}): Promise<BiometricResult> {
  promptOpen = true;
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: options.promptMessage,
      cancelLabel: options.cancelLabel,
      disableDeviceFallback: true,
      fallbackLabel: '',
      requireConfirmation: false,
    });
    return result.success ? { success: true } : { success: false, code: toErrorCode(result.error) };
  } catch {
    return { success: false, code: 'unknown' };
  } finally {
    promptOpen = false;
  }
}
