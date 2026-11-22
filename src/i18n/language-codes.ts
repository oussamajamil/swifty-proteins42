/** Languages the app is translated into (ISO 639-1). Each needs a file in `translations/`. */
export const LANGUAGE_CODES = ['en', 'fr'] as const;

export type Language = (typeof LANGUAGE_CODES)[number];
