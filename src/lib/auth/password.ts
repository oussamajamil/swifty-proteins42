import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { getRandomBytes } from 'expo-crypto';

export const PBKDF2_ITERATIONS = 20_000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

export interface PasswordHash {
  algorithm: 'pbkdf2-sha256';
  iterations: number;
  salt: string;
  hash: string;
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  return pbkdf2Async(sha256, password.normalize('NFKC'), salt, { c: iterations, dkLen: KEY_BYTES, asyncTick: 16 });
}

export async function hashPassword(password: string): Promise<PasswordHash> {
  const salt = getRandomBytes(SALT_BYTES);
  const key = await derive(password, salt, PBKDF2_ITERATIONS);
  return { algorithm: 'pbkdf2-sha256', iterations: PBKDF2_ITERATIONS, salt: bytesToHex(salt), hash: bytesToHex(key) };
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

export async function verifyPassword(password: string, stored: PasswordHash): Promise<boolean> {
  if (stored.algorithm !== 'pbkdf2-sha256') return false;
  const key = await derive(password, hexToBytes(stored.salt), stored.iterations);
  return constantTimeEqual(key, hexToBytes(stored.hash));
}

export async function simulatePasswordCheck(password: string): Promise<void> {
  await derive(password, getRandomBytes(SALT_BYTES), PBKDF2_ITERATIONS);
}

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 24;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export type PasswordRuleId = 'length' | 'uppercase' | 'lowercase' | 'digit';

export interface PasswordRule {
  id: PasswordRuleId;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  { id: 'length', test: (p) => p.length >= PASSWORD_MIN },
  { id: 'uppercase', test: (p) => /[A-Z]/.test(p) },
  { id: 'lowercase', test: (p) => /[a-z]/.test(p) },
  { id: 'digit', test: (p) => /\d/.test(p) },
];

export type PasswordError = PasswordRuleId | 'too-long';

export function validatePassword(password: string): PasswordError | null {
  if (password.length > PASSWORD_MAX) return 'too-long';
  return PASSWORD_RULES.find((rule) => !rule.test(password))?.id ?? null;
}

export type UsernameError = 'length' | 'characters';

/** Usernames double as storage keys, so they are restricted to a safe character set. */
export function validateUsername(username: string): UsernameError | null {
  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) return 'length';
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(username)) return 'characters';
  return null;
}
