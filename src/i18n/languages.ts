import { getLocales, type Locale } from 'expo-localization';

import { LANGUAGE_CODES, type Language } from './language-codes';
import { en, type Translations } from './translations/en';
import { fr } from './translations/fr';

export { LANGUAGE_CODES, type Language };

/** `system` follows the device language. */
export type LanguagePreference = Language | 'system';

/**
 * Each language with its name written in that language, and its texts.
 * To add a language: add its code to `language-codes.ts`, create `translations/<code>.ts`
 * typed as `Translations`, list it here, and add it to `supportedLocales` in app.json.
 */
export const LANGUAGES: Record<Language, { nativeName: string; translations: Translations }> = {
  en: { nativeName: 'English', translations: en },
  fr: { nativeName: 'Français', translations: fr },
};

const FALLBACK_LANGUAGE: Language = 'en';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGE_CODES as readonly string[]).includes(value);
}

/** The first of the device's preferred languages that the app supports, otherwise English. */
export function getDeviceLanguage(locales: readonly Locale[] = getLocales()): Language {
  for (const { languageCode } of locales) {
    if (isLanguage(languageCode)) return languageCode;
  }
  return FALLBACK_LANGUAGE;
}
