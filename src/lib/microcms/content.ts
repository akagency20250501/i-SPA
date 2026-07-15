import { client, hasCredentials, MICROCMS_SKIP } from './client';
import type { SiteContent, Menu, News, SiteSettings, QaItem } from './types';

// Module-level cache: the frontmatter of all locale pages runs in one Vite module
// graph per build, so the APIs are fetched once total, not once per page.
let cache: SiteContent | null | undefined;

// --- fail-loud helpers -----------------------------------------------------
const str = (v: unknown): boolean => typeof v === 'string' && v.trim() !== '';
const num = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
const bool = (v: unknown): boolean => typeof v === 'boolean';
const arr = (v: unknown): boolean => Array.isArray(v) && v.length > 0;

/**
 * Assert the required content fields (see 06_開発 fail-loud spec / schema v1.1).
 * Optional fields (translations, description, regular_price, scalars with code
 * defaults, feature04-05, access_text, news body) are NOT checked — empty is allowed
 * and renders as empty / ja-fallback. Collects ALL issues, then throws once.
 */
function assertRequired(c: SiteContent): void {
  const issues: string[] = [];
  const rec = (o: object) => o as Record<string, unknown>;

  // menus (list) — is_visible must be boolean on every record; required content on visible ones.
  for (const m of c.menus) {
    const r = rec(m);
    if (!bool(r.is_visible)) issues.push(`menus/${m.id}: is_visible が boolean でない`);
    if (r.is_visible !== true) continue;
    if (!str(r.name_ja)) issues.push(`menus/${m.id}: name_ja が空`);
    if (!num(r.price)) issues.push(`menus/${m.id}: price が数値でない`);
    if (!arr(r.category)) issues.push(`menus/${m.id}: category が空`);
    if (!num(r.sort_order)) issues.push(`menus/${m.id}: sort_order が数値でない`);
  }

  // news (list)
  for (const n of c.news) {
    const r = rec(n);
    if (!bool(r.is_visible)) issues.push(`news/${n.id}: is_visible が boolean でない`);
    if (r.is_visible !== true) continue;
    if (!str(r.title_ja)) issues.push(`news/${n.id}: title_ja が空`);
    if (!num(r.sort_order)) issues.push(`news/${n.id}: sort_order が数値でない`);
  }

  // faq (list) — all records (QaItem has no is_visible field)
  for (const q of c.faq) {
    const r = rec(q);
    if (!str(r.question_ja)) issues.push(`faq/${q.id}: question_ja が空`);
    if (!str(r.answer_ja)) issues.push(`faq/${q.id}: answer_ja が空`);
    if (!num(r.sort_order)) issues.push(`faq/${q.id}: sort_order が数値でない`);
  }

  // site_settings (object) — concept_text_ja + feature01-03 の ja base
  const s = rec(c.siteSettings);
  if (!str(s.concept_text_ja)) issues.push('site_settings: concept_text_ja が空');
  for (const n of ['01', '02', '03']) {
    if (!str(s[`feature${n}_title_ja`])) issues.push(`site_settings: feature${n}_title_ja が空`);
    if (!str(s[`feature${n}_desc_ja`])) issues.push(`site_settings: feature${n}_desc_ja が空`);
  }

  if (issues.length > 0) {
    throw new Error(
      `[microCMS fail-loud] 必須フィールドの欠落を検知しました（${issues.length}件）:\n` +
        issues.map((i) => `  - ${i}`).join('\n') +
        '\n該当コンテンツを microCMS で修正して再ビルドしてください。',
    );
  }
}

/**
 * Fail-loud content loader (R2-2b改).
 * - MICROCMS_SKIP=1（ローカル検証の明示オプトイン）→ null を返し、各セクションは静的 ja を描画。
 * - 認証情報なし（SKIP でもない）→ どの env が無いかを明示して throw（ビルド停止）。
 * - 認証情報あり → 4API を fetch（fetch 失敗は SDK が throw = ビルド停止）→ 必須 assert → 返す。
 */
export async function getSiteContent(): Promise<SiteContent | null> {
  if (MICROCMS_SKIP) return null;

  if (!hasCredentials() || !client) {
    const missing = [
      !import.meta.env.MICROCMS_SERVICE_DOMAIN && 'MICROCMS_SERVICE_DOMAIN',
      !import.meta.env.MICROCMS_API_KEY && 'MICROCMS_API_KEY',
    ].filter(Boolean);
    throw new Error(
      `[microCMS fail-loud] 必須の環境変数が未設定です: ${missing.join(', ')}。` +
        '.env に GET 専用キーとサービスドメインを設定してください' +
        '（ローカル検証で静的描画したい場合のみ MICROCMS_SKIP=1 を明示）。',
    );
  }

  if (cache !== undefined) return cache;

  const [menus, news, siteSettings, faq] = await Promise.all([
    client.getList<Menu>({ endpoint: 'menus', queries: { limit: 100 } }),
    client.getList<News>({ endpoint: 'news', queries: { limit: 100 } }),
    client.get<SiteSettings>({ endpoint: 'site_settings' }),
    client.getList<QaItem>({ endpoint: 'faq', queries: { limit: 100 } }),
  ]);

  const content: SiteContent = {
    menus: menus.contents,
    news: news.contents,
    siteSettings,
    faq: faq.contents,
  };

  assertRequired(content);
  cache = content;
  return cache;
}
