import * as SecureStore from 'expo-secure-store';

import {
  hashPassword,
  simulatePasswordCheck,
  validatePassword,
  validateUsername,
  verifyPassword,
  type PasswordHash,
} from './password';

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const ACCOUNT_KEY_PREFIX = 'swifty.account.';
const BIOMETRIC_USER_KEY = 'swifty.biometric-user';

interface StoredAccount {
  username: string;
  password: PasswordHash;
  createdAt: string;
}

export type AccountErrorCode =
  | 'username-taken'
  | 'invalid-input'
  | 'storage-unavailable'
  | 'save-failed'
  | 'biometric-save-failed';

export class AccountError extends Error {
  readonly code: AccountErrorCode;
  constructor(code: AccountErrorCode) {
    super(code);
    this.name = 'AccountError';
    this.code = code;
  }
}

function accountKey(username: string): string {
  return `${ACCOUNT_KEY_PREFIX}${username.toLowerCase()}`;
}

function isStoredAccount(value: unknown): value is StoredAccount {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<StoredAccount>;
  return (
    typeof record.username === 'string' &&
    typeof record.password === 'object' &&
    record.password !== null &&
    typeof record.password.salt === 'string' &&
    typeof record.password.hash === 'string' &&
    typeof record.password.iterations === 'number'
  );
}

async function readAccount(username: string): Promise<StoredAccount | null> {
  let raw: string | null;
  try {
    raw = await SecureStore.getItemAsync(accountKey(username), STORE_OPTIONS);
  } catch {
    throw new AccountError('storage-unavailable');
  }
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isStoredAccount(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function accountExists(username: string): Promise<boolean> {
  if (validateUsername(username)) return false;
  return (await readAccount(username)) !== null;
}

export async function createAccount(username: string, password: string): Promise<string> {
  if (validateUsername(username) || validatePassword(password)) throw new AccountError('invalid-input');
  if (await readAccount(username)) throw new AccountError('username-taken');

  const record: StoredAccount = {
    username,
    password: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  try {
    await SecureStore.setItemAsync(accountKey(username), JSON.stringify(record), STORE_OPTIONS);
  } catch {
    throw new AccountError('save-failed');
  }
  return username;
}

export async function verifyCredentials(username: string, password: string): Promise<string | null> {
  const account = validateUsername(username) ? null : await readAccount(username);
  if (!account) {
    await simulatePasswordCheck(password);
    return null;
  }
  return (await verifyPassword(password, account.password)) ? account.username : null;
}

export async function getBiometricUsername(): Promise<string | null> {
  try {
    const username = await SecureStore.getItemAsync(BIOMETRIC_USER_KEY, STORE_OPTIONS);
    if (!username) return null;
    const account = await readAccount(username);
    return account ? account.username : null;
  } catch {
    return null;
  }
}

export async function setBiometricUsername(username: string | null): Promise<void> {
  try {
    if (username) await SecureStore.setItemAsync(BIOMETRIC_USER_KEY, username, STORE_OPTIONS);
    else await SecureStore.deleteItemAsync(BIOMETRIC_USER_KEY, STORE_OPTIONS);
  } catch {
    throw new AccountError('biometric-save-failed');
  }
}
