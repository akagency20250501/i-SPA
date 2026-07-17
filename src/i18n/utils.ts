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
 * (en/zh/es/ko dictionaries have been fully populated since 192b8b7 "complete
 *  5-locale support" (2026-07-05). The only keys intentionally absent from
 *  them are nav.* / label.* (15 keys): those brand labels are English literals
 *  even in ja.json, so the fallback to ja resolves them correctly for every locale.)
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
