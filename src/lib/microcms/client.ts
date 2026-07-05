import { createClient } from 'microcms-js-sdk';

// Read from build-time env (.env — gitignored). Values never appear in code.
const serviceDomain = import.meta.env.MICROCMS_SERVICE_DOMAIN;
const apiKey = import.meta.env.MICROCMS_API_KEY;

/** True only when both env vars are present. Gates every real fetch. */
export function isMicroCMSEnabled(): boolean {
  return Boolean(serviceDomain && apiKey);
}

// null when disabled, so a missing key can never trigger a network call.
export const client = isMicroCMSEnabled()
  ? createClient({ serviceDomain: serviceDomain as string, apiKey: apiKey as string })
  : null;
