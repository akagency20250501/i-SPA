import { DEFAULT_LOCALE, ALL_LOCALES, getEnabledLocales } from './locales.mjs';
import ja from './ja.json';
import en from './en.json';
import zh from './zh.json';
import es from './es.json';
import ko from './ko.json';

type Dict = Record<string, string>;

const dictionaries: Record<string, Dict> = { ja, en, zh, es, ko };

/**
 * Returns a translator for `locale`.
 * Fallback chain: locale dictionary → ja dictionary → the raw key.
 * (en/zh/es/ko dictionaries are intentionally empty until translations land in R2-2b,
 *  so every non-ja page currently renders the ja framing text.)
 */
export function useTranslations(locale: string) {
  const dict = dictionaries[locale] ?? {};
  return function t(key: string): string {
    return dict[key] ?? (ja as Dict)[key] ?? key;
  };
}

/** URL path for a locale: ja → "/", others → "/{locale}/". */
export function localePath(locale: string): string {
  return locale === DEFAULT_LOCALE ? '/' : `/${locale}/`;
}

/** Flag-icon class suffix used by the header language dropdown. */
export const FLAG_BY_LOCALE: Record<string, string> = {
  ja: 'fi-jp',
  en: 'fi-us',
  zh: 'fi-cn',
  es: 'fi-es',
  ko: 'fi-kr',
};

export { DEFAULT_LOCALE, ALL_LOCALES, getEnabledLocales };
