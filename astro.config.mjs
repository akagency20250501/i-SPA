// @ts-check
import { defineConfig } from 'astro/config';
import { DEFAULT_LOCALE, getEnabledLocales } from './src/i18n/locales.mjs';

// Locale generation is gated by ENABLED_LOCALES (see src/i18n/locales.mjs).
// R1: ENABLED_LOCALES='' → ja only. e.g. ENABLED_LOCALES=en,zh to add more.
const locales = getEnabledLocales();

// https://astro.build/config
export default defineConfig({
  i18n: {
    defaultLocale: DEFAULT_LOCALE,
    locales,
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
