// microCMS content types — derived strictly from microcms-schema-design-v1.1.md
// with the client's confirmed R2-1 decisions applied:
//   - staff: NOT adopted (staff API dropped)
//   - news / infos: merged into news (infos API dropped)
//   - menu discount: two-tier kept → menus gains regular_price
// Active APIs: menus / news / siteSettings / faq.
// fieldId convention: lowercase snake_case, <=20 chars (multilingual base <=17),
//   numbered expansions zero-padded to 2 digits (feature01..feature05).
//   System fields (id/createdAt/updatedAt/publishedAt/revisedAt) come from the SDK types.
// Multilingual text fields use the 5-language suffix scheme (_ja/_en/_zh/_es/_ko).
// Do NOT add fields that are not in the schema.

import type { MicroCMSListContent, MicroCMSObjectContent } from 'microcms-js-sdk';

export type Locale = 'ja' | 'en' | 'zh' | 'es' | 'ko';

/** Expands `base` into the 5 language-suffixed string fields (name_ja, name_en, ...). */
type ML<Base extends string> = { [K in `${Base}_${Locale}`]: string };

// --- menus (list) ---------------------------------------------------------
export type MenuCategory = 'oil' | 'dry' | 'head' | 'option';
export type Menu = MicroCMSListContent &
  ML<'name'> &
  ML<'description'> & {
    // microCMS single-select is returned as an array of the chosen value(s).
    category: MenuCategory[];
    duration: string;
    price: number; // 表示価格（割引後 / now）
    regular_price?: number; // 元値（任意 / was）— 言語非依存ゆえ多言語サフィックス無し
    sort_order: number;
    is_visible: boolean;
    is_recommended: boolean;
  };

// --- news (list) ----------------------------------------------------------
// publishedAt is the microCMS SYSTEM field (provided by MicroCMSListContent).
export type News = MicroCMSListContent &
  ML<'title'> &
  ML<'body'> & {
    is_visible: boolean;
    sort_order: number;
  };

// --- siteSettings (object) ------------------------------------------------
// FEATURES枠 (feature01..feature05) — each has icon + title/desc ML.
type FeatureBlock<N extends string> = { [K in `feature${N}_icon`]: string } &
  ML<`feature${N}_title`> &
  ML<`feature${N}_desc`>;

// faq (list) — moved out of siteSettings into its own list API (endpoint: faq).
// Each entry is a list content with question/answer ML + sort_order.
export type QaItem = MicroCMSListContent &
  ML<'question'> &
  ML<'answer'> & {
    sort_order: number;
  };

export type SiteSettings = MicroCMSObjectContent & {
  business_hours: string;
  address: string;
  map_embed_url: string;
  reservation_url: string;
  line_url: string;
  instagram_url: string;
} & ML<'concept_text'> &
  ML<'access_text'> &
  FeatureBlock<'01'> &
  FeatureBlock<'02'> &
  FeatureBlock<'03'> &
  FeatureBlock<'04'> &
  FeatureBlock<'05'>;

/** Bundle returned by the gated content loader (null when microCMS is disabled). */
export type SiteContent = {
  menus: Menu[];
  news: News[];
  siteSettings: SiteSettings;
  faq: QaItem[];
};
