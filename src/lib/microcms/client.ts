import { createClient } from 'microcms-js-sdk';

// Read from build-time env (.env — gitignored). Values never appear in code.
// NOTE: only the GET-only key (MICROCMS_API_KEY) is read here. The seed/write key
// (MICROCMS_MANAGEMENT_API_KEY) is deliberately NOT referenced from build code.
const serviceDomain = import.meta.env.MICROCMS_SERVICE_DOMAIN;
const apiKey = import.meta.env.MICROCMS_API_KEY;

/**
 * Opt-in escape hatch for LOCAL verification only: `MICROCMS_SKIP=1 npm run build`
 * renders the static ja fallback markup without any network call. Absent/any other
 * value → normal fail-loud path (see content.ts). Never set this in production.
 */
export const MICROCMS_SKIP = import.meta.env.MICROCMS_SKIP === '1';

/** True only when both credentials are present. */
export function hasCredentials(): boolean {
  return Boolean(serviceDomain && apiKey);
}

// Created only when credentials exist; null otherwise. content.ts turns a null
// client into a fail-loud error (unless MICROCMS_SKIP is set).
export const client = hasCredentials()
  ? createClient({ serviceDomain: serviceDomain as string, apiKey: apiKey as string })
  : null;
