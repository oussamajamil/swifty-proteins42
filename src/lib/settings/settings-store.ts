import { File, Paths } from 'expo-file-system';
import { Appearance, Platform } from 'react-native';

import { isLanguage, type LanguagePreference } from '@/i18n/languages';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Settings {
  theme: ThemePreference;
  language: LanguagePreference;
  /** Cover the app with the privacy overlay when it stops being active (app switcher). */
  privacyOverlay: boolean;
}

const DEFAULT_SETTINGS: Settings = { theme: 'system', language: 'system', privacyOverlay: true };
const THEMES: readonly ThemePreference[] = ['system', 'light', 'dark'];

function settingsFile(): File {
  return new File(Paths.document, 'settings.json');
}

function sanitize(value: unknown): Settings {
  const record = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  const theme = THEMES.find((option) => option === record.theme) ?? DEFAULT_SETTINGS.theme;
  const language =
    record.language === 'system' || isLanguage(record.language) ? record.language : DEFAULT_SETTINGS.language;
  const privacyOverlay =
    typeof record.privacyOverlay === 'boolean' ? record.privacyOverlay : DEFAULT_SETTINGS.privacyOverlay;
  return { theme, language, privacyOverlay };
}

function readSettings(): Settings {
  try {
    const file = settingsFile();
    return file.exists ? sanitize(JSON.parse(file.textSync())) : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function writeSettings(settings: Settings): void {
  try {
    const file = settingsFile();
    if (!file.exists) file.create();
    file.writeSync(JSON.stringify(settings));
  } catch (error) {
    if (__DEV__) console.warn('[settings] could not be saved', error);
  }
}

function applyColorScheme(theme: ThemePreference): void {
  if (Platform.OS === 'web') return; // react-native-web has no override; `useTheme` handles web.
  Appearance.setColorScheme(theme === 'system' ? 'auto' : theme);
}

let current = readSettings();
const listeners = new Set<() => void>();

if (current.theme !== 'system') applyColorScheme(current.theme);

export function getSettings(): Settings {
  return current;
}

export function subscribeToSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateSettings(changes: Partial<Settings>): void {
  const next = { ...current, ...changes };
  const changed = (Object.keys(next) as (keyof Settings)[]).some((key) => next[key] !== current[key]);
  if (!changed) return;
  if (next.theme !== current.theme) applyColorScheme(next.theme);
  current = next;
  writeSettings(next);
  listeners.forEach((listener) => listener());
}
