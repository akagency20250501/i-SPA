// SSOT for locale gating.
// Imported by astro.config.mjs (i18n.locales), page getStaticPaths, and i18n/utils.ts.
// Single source prevents the gate from drifting between config and pages.

export const DEFAULT_LOCALE = 'ja';
export const ALL_LOCALES = ['ja', 'en', 'zh', 'es', 'ko'];

// R1: ENABLED_LOCALES='' → ja only. e.g. ENABLED_LOCALES=en,zh to add more.
export function getEnabledLocales() {
  const raw = process.env.ENABLED_LOCALES ?? '';
  const extra = raw
    ? raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s !== DEFAULT_LOCALE && ALL_LOCALES.includes(s))
    : [];
  return [DEFAULT_LOCALE, ...extra];
}
