import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateCurrentUser,
} from 'firebase/auth';

import { auth, biometricAuth, savedBiometricEmail } from '@/lib/firebase';

import { isValidEmail, validatePassword } from './password';

export type AccountErrorCode =
  | 'email-taken'
  | 'invalid-input'
  | 'offline'
  | 'too-many-requests'
  | 'account-disabled'
  | 'not-configured'
  | 'biometric-save-failed';

export class AccountError extends Error {
  readonly code: AccountErrorCode;
  constructor(code: AccountErrorCode) {
    super(code);
    this.name = 'AccountError';
    this.code = code;
  }
}

const ERROR_CODES: Partial<Record<string, AccountErrorCode>> = {
  'auth/email-already-in-use': 'email-taken',
  'auth/invalid-email': 'invalid-input',
  'auth/weak-password': 'invalid-input',
  'auth/password-does-not-meet-requirements': 'invalid-input',
  'auth/network-request-failed': 'offline',
  'auth/too-many-requests': 'too-many-requests',
  'auth/user-disabled': 'account-disabled',
  // Authentication, or its Email/Password provider, is off in the Firebase console.
  'auth/configuration-not-found': 'not-configured',
  'auth/operation-not-allowed': 'not-configured',
};

const WRONG_CREDENTIALS = ['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password'];

/** How long biometric sign-in waits for Firebase before going on as if offline. */
const CHECK_TIMEOUT_MS = 3_000;

/** True while the app is open but Firebase has not checked the linked account yet. */
let openedUnchecked = false;

function firebaseCode(error: unknown): string {
  return error instanceof FirebaseError ? error.code : '';
}

function toAccountError(error: unknown): unknown {
  const code = ERROR_CODES[firebaseCode(error)];
  return code ? new AccountError(code) : error;
}

export async function createAccount(email: string, password: string): Promise<string> {
  if (!isValidEmail(email) || validatePassword(password)) throw new AccountError('invalid-input');
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    return user.email ?? email;
  } catch (error) {
    throw toAccountError(error);
  }
}

/** Returns the account's email, or null when the email or password is wrong. */
export async function signInWithPassword(email: string, password: string): Promise<string | null> {
  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    return user.email ?? email;
  } catch (error) {
    if (WRONG_CREDENTIALS.includes(firebaseCode(error))) return null;
    throw toAccountError(error);
  }
}

export async function requestPasswordReset(email: string, language: string): Promise<void> {
  auth.languageCode = language;
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    // Reported as sent, so nobody can find out which emails have an account.
    if (firebaseCode(error) === 'auth/user-not-found') return;
    throw toAccountError(error);
  }
}

export async function endSession(): Promise<void> {
  openedUnchecked = false;
  await signOut(auth);
}

/** Calls `listener` with the email linked to biometric sign-in, now and whenever it changes. */
export function watchBiometricAccount(listener: (email: string | null) => void): () => void {
  // Firebase first checks the saved account online, which takes a minute when the network hangs.
  let skipSaved = false;
  savedBiometricEmail().then((email) => {
    if (!skipSaved) listener(email);
  });
  const unsubscribe = onAuthStateChanged(biometricAuth, (user) => {
    skipSaved = true;
    listener(user?.email ?? null);
  });
  return () => {
    skipSaved = true;
    unsubscribe();
  };
}

/** Saves the signed-in account on this device, replacing the one linked before. */
export async function linkBiometricAccount(): Promise<void> {
  if (!auth.currentUser) throw new AccountError('biometric-save-failed');
  try {
    await updateCurrentUser(biometricAuth, auth.currentUser);
  } catch {
    throw new AccountError('biometric-save-failed');
  }
}

export async function unlinkBiometricAccount(): Promise<void> {
  try {
    await signOut(biometricAuth);
  } catch {
    throw new AccountError('biometric-save-failed');
  }
}

/** Signs in the linked account, even offline. Returns null when it is no longer valid. */
export async function signInLinkedAccount(): Promise<string | null> {
  const checked = biometricAuth.authStateReady().then(() => true);
  const tooSlow = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), CHECK_TIMEOUT_MS));
  if (await Promise.race([checked, tooSlow])) return openLinkedAccount();

  openedUnchecked = true;
  checked.then(() => (openedUnchecked ? openLinkedAccount() : null)).catch(() => {});
  return savedBiometricEmail();
}

async function openLinkedAccount(): Promise<string | null> {
  const user = biometricAuth.currentUser;
  if (!user) return null;
  await updateCurrentUser(auth, user);
  return user.email;
}
