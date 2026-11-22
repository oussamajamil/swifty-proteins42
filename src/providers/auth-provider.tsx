import * as Haptics from 'expo-haptics';
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';

import { useI18n } from '@/hooks/use-i18n';
import {
  AccountError,
  createAccount,
  getBiometricUsername,
  setBiometricUsername,
  verifyCredentials,
} from '@/lib/auth/account-store';
import {
  authenticateWithBiometrics,
  getBiometricSupport,
  isBiometricPromptOpen,
  NO_BIOMETRICS,
  type BiometricSupport,
} from '@/lib/auth/biometrics';

import { useToast } from './toast-provider';

export interface Session {
  username: string;
  method: 'password' | 'biometric';
}

export type AuthResult = { ok: true } | { ok: false; title: string; message: string; code?: string };

interface AuthContextValue {
  session: Session | null;
  isReady: boolean;
  biometrics: BiometricSupport;
  biometricUsername: string | null;
  signIn: (username: string, password: string) => Promise<AuthResult>;
  signInWithBiometrics: () => Promise<AuthResult>;
  signUp: (username: string, password: string) => Promise<AuthResult>;
  signOut: () => void;
  /** After a password sign-in: asks whether to turn on biometric sign-in for `username`. */
  offerBiometricSignIn: (username: string) => void;
  /** Confirms with the biometric prompt, then links biometric sign-in to `username`. */
  enableBiometricSignIn: (username: string) => Promise<AuthResult>;
  /** Unlinks biometric sign-in on this device. */
  disableBiometricSignIn: () => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const MAX_ATTEMPTS_BEFORE_LOCK = 5;
const BASE_LOCK_MS = 30_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [biometrics, setBiometrics] = useState<BiometricSupport>(NO_BIOMETRICS);
  const [biometricUsername, setBiometricUsernameState] = useState<string | null>(null);
  const { t } = useI18n();
  const method = t.biometricMethods[biometrics.method];

  const failures = useRef({ count: 0, lockedUntil: 0, lockLevel: 0 });

  useEffect(() => {
    let mounted = true;
    const refreshBiometrics = () =>
      Promise.all([getBiometricSupport(), getBiometricUsername()]).then(([support, username]) => {
        if (!mounted) return;
        setBiometrics(support);
        setBiometricUsernameState(username);
        setIsReady(true);
      });

    refreshBiometrics();

    // Hiding the app while it is inactive is handled by the /privacy overlay (usePrivacyOverlay).
    const subscription = AppState.addEventListener('change', (state) => {
      if (isBiometricPromptOpen()) return;
      if (state === 'background') {
        setSession(null);
      } else if (state === 'active') {
        refreshBiometrics();
      }
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const runBiometricPrompt = useCallback(
    (promptMessage: string) => authenticateWithBiometrics({ promptMessage, cancelLabel: t.common.cancel }),
    [t],
  );

  const signIn = useCallback(
    async (username: string, password: string): Promise<AuthResult> => {
      const trimmed = username.trim();
      if (!trimmed || !password) {
        return { ok: false, title: t.auth.missingInfoTitle, message: t.auth.missingInfo };
      }

      const lock = failures.current;
      const remainingMs = lock.lockedUntil - Date.now();
      if (remainingMs > 0) {
        return {
          ok: false,
          title: t.auth.tooManyAttemptsTitle,
          message: t.auth.retryIn(Math.ceil(remainingMs / 1000)),
        };
      }

      let verifiedUsername: string | null;
      try {
        verifiedUsername = await verifyCredentials(trimmed, password);
      } catch (error) {
        const message = error instanceof AccountError ? t.accountErrors[error.code] : t.auth.signInFailed;
        return { ok: false, title: t.auth.signInFailedTitle, message };
      }

      if (!verifiedUsername) {
        lock.count++;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        if (lock.count >= MAX_ATTEMPTS_BEFORE_LOCK) {
          lock.count = 0;
          lock.lockLevel++;
          const duration = BASE_LOCK_MS * 2 ** (lock.lockLevel - 1);
          lock.lockedUntil = Date.now() + duration;
          return {
            ok: false,
            title: t.auth.tooManyAttemptsTitle,
            message: t.auth.lockedFor(Math.round(duration / 1000)),
          };
        }
        return { ok: false, title: t.auth.signInFailedTitle, message: t.auth.wrongCredentials };
      }

      failures.current = { count: 0, lockedUntil: 0, lockLevel: 0 };
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSession({ username: verifiedUsername, method: 'password' });
      return { ok: true };
    },
    [t],
  );

  const signInWithBiometrics = useCallback(async (): Promise<AuthResult> => {
    const username = biometricUsername;
    if (!biometrics.isAvailable || !username) {
      return { ok: false, title: t.auth.methodUnavailableTitle(method), message: t.auth.usePassword };
    }

    const result = await runBiometricPrompt(t.auth.biometricPrompt(username));
    if (!result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return { ok: false, ...t.biometricErrors[result.code](method) };
    }

    const linked = await getBiometricUsername();
    if (linked !== username) {
      setBiometricUsernameState(linked);
      return { ok: false, title: t.auth.signInFailedTitle, message: t.auth.usePassword };
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setSession({ username, method: 'biometric' });
    return { ok: true };
  }, [biometricUsername, biometrics.isAvailable, method, runBiometricPrompt, t]);

  const signUp = useCallback(
    async (username: string, password: string): Promise<AuthResult> => {
      try {
        const created = await createAccount(username.trim(), password);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setSession({ username: created, method: 'password' });
        toast(t.auth.welcome(created));
        return { ok: true };
      } catch (error) {
        if (error instanceof AccountError) {
          const title = error.code === 'username-taken' ? t.auth.usernameTakenTitle : t.auth.createFailedTitle;
          return { ok: false, title, message: t.accountErrors[error.code], code: error.code };
        }
        return { ok: false, title: t.auth.createFailedTitle, message: t.auth.somethingWentWrong };
      }
    },
    [t, toast],
  );

  const signOut = useCallback(() => setSession(null), []);

  const enableBiometricSignIn = useCallback(
    async (username: string): Promise<AuthResult> => {
      if (!biometrics.isAvailable) {
        return { ok: false, title: t.auth.methodUnavailableTitle(method), message: t.auth.usePassword };
      }

      // The user proves it is them before their account is linked.
      const result = await runBiometricPrompt(t.auth.confirmEnablePrompt(method, username));
      if (!result.success) {
        return { ok: false, code: result.code, ...t.biometricErrors[result.code](method) };
      }

      try {
        await setBiometricUsername(username);
        setBiometricUsernameState(username);
        toast(t.auth.enabled(method));
        return { ok: true };
      } catch (error) {
        const message = error instanceof AccountError ? t.accountErrors[error.code] : t.common.pleaseTryAgain;
        return { ok: false, title: t.auth.enableFailedTitle, message };
      }
    },
    [biometrics.isAvailable, method, runBiometricPrompt, t, toast],
  );

  const disableBiometricSignIn = useCallback(async (): Promise<AuthResult> => {
    try {
      await setBiometricUsername(null);
      setBiometricUsernameState(null);
      toast(t.auth.disabled(method));
      return { ok: true };
    } catch (error) {
      const message = error instanceof AccountError ? t.accountErrors[error.code] : t.common.pleaseTryAgain;
      return { ok: false, title: t.auth.disableFailedTitle, message };
    }
  }, [method, t, toast]);

  const offerBiometricSignIn = useCallback(
    (username: string) => {
      if (!biometrics.isAvailable || biometricUsername?.toLowerCase() === username.toLowerCase()) return;

      const replacing = biometricUsername ? ` ${t.auth.replacesLink(method, biometricUsername)}` : '';
      Alert.alert(t.auth.enableTitle(method), `${t.auth.enableMessage(method)}${replacing}`, [
        { text: t.auth.notNow, style: 'cancel' },
        {
          text: t.auth.enable,
          onPress: async () => {
            const result = await enableBiometricSignIn(username);
            if (!result.ok) Alert.alert(result.title, result.message);
          },
        },
      ]);
    },
    [biometricUsername, biometrics.isAvailable, enableBiometricSignIn, method, t],
  );

  return (
    <AuthContext
      value={{
        session,
        isReady,
        biometrics,
        biometricUsername,
        signIn,
        signInWithBiometrics,
        signUp,
        signOut,
        offerBiometricSignIn,
        enableBiometricSignIn,
        disableBiometricSignIn,
      }}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): AuthContextValue {
  const context = use(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
