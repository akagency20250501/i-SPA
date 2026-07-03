// @ts-check
import { defineConfig } from 'astro/config';

const ALL_LOCALES = ['ja', 'en', 'zh', 'es', 'ko'];

// R1: ENABLED_LOCALES='' → ja only. e.g. ENABLED_LOCALES=en,zh to add more.
const enabledRaw = process.env.ENABLED_LOCALES ?? '';
const extraLocales = enabledRaw
  ? enabledRaw.split(',').map(s => s.trim()).filter(s => ALL_LOCALES.includes(s))
  : [];
const locales = ['ja', ...extraLocales];

// https://astro.build/config
export default defineConfig({
  i18n: {
    defaultLocale: 'ja',
    locales,
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
