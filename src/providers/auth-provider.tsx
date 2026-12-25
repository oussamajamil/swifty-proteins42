import * as Haptics from 'expo-haptics';
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, AppState } from 'react-native';

import { useI18n } from '@/hooks/use-i18n';
import {
  AccountError,
  createAccount,
  endSession,
  linkBiometricAccount,
  requestPasswordReset,
  signInLinkedAccount,
  signInWithPassword,
  unlinkBiometricAccount,
  watchBiometricAccount,
} from '@/lib/auth/account-store';
import {
  authenticateWithBiometrics,
  getBiometricSupport,
  isBiometricPromptOpen,
  NO_BIOMETRICS,
  type BiometricSupport,
} from '@/lib/auth/biometrics';
import { savedBiometricEmail } from '@/lib/firebase';

import { useToast } from './toast-provider';

export interface Session {
  email: string;
  method: 'password' | 'biometric';
}

export type AuthResult = { ok: true } | { ok: false; title: string; message: string; code?: string };

interface AuthContextValue {
  session: Session | null;
  isReady: boolean;
  biometrics: BiometricSupport;
  biometricEmail: string | null;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInWithBiometrics: () => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => void;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  /** After a password sign-in: asks whether to turn on biometric sign-in for `email`. */
  offerBiometricSignIn: (email: string) => void;
  /** Confirms with the biometric prompt, then links biometric sign-in to the signed-in account. */
  enableBiometricSignIn: (email: string) => Promise<AuthResult>;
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
  const [biometricEmail, setBiometricEmail] = useState<string | null>(null);
  const { t, language } = useI18n();
  const method = t.biometricMethods[biometrics.method];

  const failures = useRef({ count: 0, lockedUntil: 0, lockLevel: 0 });
  const signOutCount = useRef(0);

  const signOut = useCallback(() => {
    signOutCount.current++;
    endSession().catch(() => {});
    setSession(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    const refreshBiometrics = () =>
      getBiometricSupport().then((support) => {
        if (mounted) setBiometrics(support);
      });

    const unsubscribe = watchBiometricAccount(setBiometricEmail);
    Promise.all([refreshBiometrics(), savedBiometricEmail()]).then(() => {
      if (mounted) setIsReady(true);
    });

    // Hiding the app while it is inactive is handled by the /privacy overlay (usePrivacyOverlay).
    const subscription = AppState.addEventListener('change', (state) => {
      if (isBiometricPromptOpen()) return;
      if (state === 'background') {
        signOut();
      } else if (state === 'active') {
        refreshBiometrics();
      }
    });
    return () => {
      mounted = false;
      unsubscribe();
      subscription.remove();
    };
  }, [signOut]);

  const runBiometricPrompt = useCallback(
    (promptMessage: string) => authenticateWithBiometrics({ promptMessage, cancelLabel: t.common.cancel }),
    [t],
  );

  const openSession = useCallback(
    (newSession: Session, signOutsBefore: number): AuthResult => {
      // The user left the app while Firebase was answering: stay locked.
      if (signOutCount.current !== signOutsBefore) {
        signOut();
        return { ok: false, title: t.auth.signInFailedTitle, message: t.auth.usePassword };
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSession(newSession);
      return { ok: true };
    },
    [signOut, t],
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const trimmed = email.trim();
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

      const signOutsBefore = signOutCount.current;
      let verifiedEmail: string | null;
      try {
        verifiedEmail = await signInWithPassword(trimmed, password);
      } catch (error) {
        const message = error instanceof AccountError ? t.accountErrors[error.code] : t.auth.signInFailed;
        return { ok: false, title: t.auth.signInFailedTitle, message };
      }

      if (!verifiedEmail) {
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
      return openSession({ email: verifiedEmail, method: 'password' }, signOutsBefore);
    },
    [openSession, t],
  );

  const signInWithBiometrics = useCallback(async (): Promise<AuthResult> => {
    if (!biometrics.isAvailable || !biometricEmail) {
      return { ok: false, title: t.auth.methodUnavailableTitle(method), message: t.auth.usePassword };
    }

    const signOutsBefore = signOutCount.current;
    const result = await runBiometricPrompt(t.auth.biometricPrompt(biometricEmail));
    if (!result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return { ok: false, ...t.biometricErrors[result.code](method) };
    }

    const email = await signInLinkedAccount();
    if (!email) return { ok: false, title: t.auth.signInFailedTitle, message: t.auth.usePassword };
    return openSession({ email, method: 'biometric' }, signOutsBefore);
  }, [biometricEmail, biometrics.isAvailable, method, openSession, runBiometricPrompt, t]);

  const signUp = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const signOutsBefore = signOutCount.current;
      try {
        const created = await createAccount(email.trim(), password);
        const result = openSession({ email: created, method: 'password' }, signOutsBefore);
        if (result.ok) toast(t.auth.welcome(created));
        return result;
      } catch (error) {
        if (error instanceof AccountError) {
          const title = error.code === 'email-taken' ? t.auth.emailTakenTitle : t.auth.createFailedTitle;
          return { ok: false, title, message: t.accountErrors[error.code], code: error.code };
        }
        return { ok: false, title: t.auth.createFailedTitle, message: t.auth.somethingWentWrong };
      }
    },
    [openSession, t, toast],
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<AuthResult> => {
      try {
        await requestPasswordReset(email.trim(), language);
        return { ok: true };
      } catch (error) {
        const message = error instanceof AccountError ? t.accountErrors[error.code] : t.auth.somethingWentWrong;
        return { ok: false, title: t.auth.resetFailedTitle, message };
      }
    },
    [language, t],
  );

  const enableBiometricSignIn = useCallback(
    async (email: string): Promise<AuthResult> => {
      if (!biometrics.isAvailable) {
        return { ok: false, title: t.auth.methodUnavailableTitle(method), message: t.auth.usePassword };
      }

      // The user proves it is them before their account is linked.
      const result = await runBiometricPrompt(t.auth.confirmEnablePrompt(method, email));
      if (!result.success) {
        return { ok: false, code: result.code, ...t.biometricErrors[result.code](method) };
      }

      try {
        await linkBiometricAccount();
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
      await unlinkBiometricAccount();
      toast(t.auth.disabled(method));
      return { ok: true };
    } catch (error) {
      const message = error instanceof AccountError ? t.accountErrors[error.code] : t.common.pleaseTryAgain;
      return { ok: false, title: t.auth.disableFailedTitle, message };
    }
  }, [method, t, toast]);

  const offerBiometricSignIn = useCallback(
    (email: string) => {
      if (!biometrics.isAvailable || biometricEmail?.toLowerCase() === email.toLowerCase()) return;

      const replacing = biometricEmail ? ` ${t.auth.replacesLink(method, biometricEmail)}` : '';
      Alert.alert(t.auth.enableTitle(method), `${t.auth.enableMessage(method)}${replacing}`, [
        { text: t.auth.notNow, style: 'cancel' },
        {
          text: t.auth.enable,
          onPress: async () => {
            const result = await enableBiometricSignIn(email);
            if (!result.ok) Alert.alert(result.title, result.message);
          },
        },
      ]);
    },
    [biometricEmail, biometrics.isAvailable, enableBiometricSignIn, method, t],
  );

  return (
    <AuthContext
      value={{
        session,
        isReady,
        biometrics,
        biometricEmail,
        signIn,
        signInWithBiometrics,
        signUp,
        signOut,
        sendPasswordReset,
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
