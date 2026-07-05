import { client, isMicroCMSEnabled } from './client';
import type { SiteContent, Menu, News, SiteSettings, QaItem } from './types';

// Module-level cache: the frontmatter of all locale pages runs in one Vite module
// graph per build, so the APIs are fetched once total, not once per page.
let cache: SiteContent | null | undefined;

/**
 * Gated content loader.
 * - microCMS disabled (no key) → returns null immediately, no network call.
 *   Sections then render their static R2-2a fallback markup and the build stays green.
 * - enabled → fetches the 4 active APIs (menus / news / site_settings / faq) once and caches.
 */
export async function getSiteContent(): Promise<SiteContent | null> {
  if (!isMicroCMSEnabled() || !client) return null;
  if (cache !== undefined) return cache;

  const [menus, news, siteSettings, faq] = await Promise.all([
    client.getList<Menu>({ endpoint: 'menus', queries: { limit: 100 } }),
    client.getList<News>({ endpoint: 'news', queries: { limit: 100 } }),
    client.get<SiteSettings>({ endpoint: 'site_settings' }),
    client.getList<QaItem>({ endpoint: 'faq', queries: { limit: 100 } }),
  ]);

  cache = {
    menus: menus.contents,
    news: news.contents,
    siteSettings,
    faq: faq.contents,
  };
  return cache;
}
