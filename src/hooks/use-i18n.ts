import { useLocales } from 'expo-localization';

import { getDeviceLanguage, LANGUAGES, type Language } from '@/i18n/languages';
import type { Translations } from '@/i18n/translations/en';

import { useSettings } from './use-settings';

interface I18n {
  /** Texts in the current language, e.g. `t.login.signIn` or `t.viewer.atoms(12)`. */
  t: Translations;
  language: Language;
  /** The language "System" resolves to. */
  deviceLanguage: Language;
}

/**
 * Current language and its texts. Re-renders when the user picks another language
 * in Settings, or when the device language changes while "System" is selected.
 */
export function useI18n(): I18n {
  const { language: preference } = useSettings();
  const locales = useLocales();
  const deviceLanguage = getDeviceLanguage(locales);
  const language = preference === 'system' ? deviceLanguage : preference;
  return { t: LANGUAGES[language].translations, language, deviceLanguage };
}
