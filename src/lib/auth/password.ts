export const EMAIL_MAX = 254;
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

export function isValidEmail(email: string): boolean {
  return email.length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
