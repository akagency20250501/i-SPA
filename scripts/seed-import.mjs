#!/usr/bin/env node
// i-SPA microCMS seed importer — dry-run by default.
//
// Maps the UI-keyed translation manuscripts (06_開発/i18n/*.json) to the 4 microCMS
// APIs (menus / news / faq / site_settings) and shows what WOULD be sent.
//
//   node scripts/seed-import.mjs --dry-run            # default: print plan only, no network
//   node scripts/seed-import.mjs --dry-run --verbose  # extended: full locale display + field checks
//   node scripts/seed-import.mjs --apply              # Kenta only: idempotent PUT (needs write key)
//   node scripts/seed-import.mjs --dry-run --i18n-dir "C:\\path\\to\\i18n"
//
// --apply reads .env: MICROCMS_SERVICE_DOMAIN, MICROCMS_MANAGEMENT_API_KEY (a content
// API key WITH POST/PUT permission). Values are never printed. See 06_開発/seed-plan.md.
// NOTE: several field mappings are pending decisions (§3 of seed-plan.md) — review before --apply.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// ---- args ----------------------------------------------------------------
const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const DRY = !APPLY; // dry-run is the default
const VERBOSE = args.includes('--verbose');
const i18nArg = args.find((a) => a.startsWith('--i18n-dir='))?.split('=')[1]
  || (args.includes('--i18n-dir') ? args[args.indexOf('--i18n-dir') + 1] : null);
const I18N_DIR = i18nArg
  || 'C:\\Users\\user\\OneDrive\\仕事OS\\事業_Web制作\\01_clients\\i-SPA代官山\\06_開発\\i18n';

const LOCALES = ['ja', 'en', 'zh', 'es', 'ko'];

// ---- minimal .env loader (apply only) ------------------------------------
function loadEnv() {
  const p = join(process.cwd(), '.env');
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, 'utf-8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

// ---- load manuscripts ----------------------------------------------------
function loadManuscripts() {
  const file = (l) => join(I18N_DIR, l === 'ja' ? 'i18n_source_ja.json' : `${l}.json`);
  const maps = {};
  for (const l of LOCALES) {
    const f = file(l);
    if (!existsSync(f)) throw new Error(`manuscript not found: ${f}`);
    maps[l] = JSON.parse(readFileSync(f, 'utf-8'));
  }
  return maps;
}

// ml('name', key, xf?) → { name_ja, name_en, ... } (same manuscript key across lang files)
// xf: optional per-value transform (e.g. stripBr for plain-text fields).
const ml = (maps, base, key, xf = (v) => v) =>
  Object.fromEntries(LOCALES.map((l) => [`${base}_${l}`, xf(maps[l][key] ?? '')]));
// <br> → \n for plain-text fields (name_*). richEditor fields (description/answer/concept_text) keep HTML.
const stripBr = (v) => String(v).replace(/<br\s*\/?>/gi, '\n');

// ---- static (language-neutral) values, from seed-source-ja.md ------------
const SCALARS = {
  business_hours: '10:00 - 21:00<br>定休日：不定休',
  address: '〒150-0021<br>東京都渋谷区恵比寿西2-20-8<br>パーフェクトルーム 611',
  map_embed_url:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3242.1715667846534!2d139.7045798!3d35.6481444!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x60188bbec0690ab5%3A0xf41019f8118a046d!2zaS1TUEHku6PlrpjlsbEg44Oq44Oz44OR44Oe44OD44K144O844K444OY44OD44OJ44K544ORL2ktU1BBIERhaWthbnlhbWEgfCBPaWwgTHltcGhhdGljIE1hc3NhZ2UgJiBIZWFkIE1hc3NhZ2U!5e0!3m2!1sja!2sjp!4v1780390757668!5m2!1sja!2sjp',
  reservation_url: 'https://sc.salonconnect.jp/salonrsv/9910227316091322_9331_menu',
  line_url: 'https://line.me/R/ti/p/@622taojd',
  instagram_url: 'https://www.instagram.com/i_spai_spa/',
};

// menu metadata (id / manuscript key / non-translated fields), from seed-source-ja.md
const MENUS = [
  { id: 'oil-90', key: 'oil90', category: 'oil', price: 14900, regular_price: 19800, duration: '90分', sort_order: 10 },
  { id: 'oil-120', key: 'oil120', category: 'oil', price: 19900, regular_price: 26400, duration: '120分', sort_order: 20 },
  { id: 'dry-60', key: 'dry60', category: 'dry', price: 9900, regular_price: 13200, duration: '60分', sort_order: 30 },
  { id: 'dry-90', key: 'dry90', category: 'dry', price: 14900, regular_price: 19800, duration: '90分', sort_order: 40 },
  { id: 'dry-120', key: 'dry120', category: 'dry', price: 19900, regular_price: 26400, duration: '120分', sort_order: 50 },
  { id: 'head-45', key: 'head45', category: 'head', price: 9900, regular_price: null, duration: '45分', sort_order: 60 },
];

// ---- build payloads ------------------------------------------------------
function buildRecords(maps) {
  // menus (list)
  const menus = MENUS.map((m) => {
    const content = {
      ...ml(maps, 'name', `B_menu.${m.key}.name`, stripBr),
      ...ml(maps, 'description', `B_menu.${m.key}.lead`),
      price: m.price,
      duration: m.duration,
      category: [m.category],
      sort_order: m.sort_order,
      is_visible: true,
      is_recommended: false,
    };
    if (m.regular_price != null) content.regular_price = m.regular_price; // was→now only when present
    return { endpoint: 'menus', contentId: m.id, content };
  });

  // faq (list)
  const faq = [1, 2, 3, 4, 5].map((n) => ({
    endpoint: 'faq',
    contentId: `faq-${n}`,
    content: {
      ...ml(maps, 'question', `A_faq.q${n}.q`),
      ...ml(maps, 'answer', `A_faq.q${n}.a`),
      sort_order: n * 10,
    },
  }));

  // news (list) — body_* has no source (empty); publishedAt is a system field (set on publish).
  const news = [
    {
      endpoint: 'news',
      contentId: 'news-1',
      content: {
        ...ml(maps, 'title', 'B_news.item1.title'),
        is_visible: true,
        sort_order: 10,
      },
    },
  ];

  // site_settings (object) — concept_text = <p> join of body1-4; features 01-03; scalars neutral.
  const conceptText = Object.fromEntries(
    LOCALES.map((l) => [
      `concept_text_${l}`,
      [1, 2, 3, 4].map((n) => `<p>${maps[l][`A_concept.body${n}`] ?? ''}</p>`).join(''),
    ]),
  );
  const features = {};
  for (const [idx, card] of [[ '01', 1 ], [ '02', 2 ], [ '03', 3 ]]) {
    Object.assign(features, ml(maps, `feature${idx}_title`, `A_features.card${card}.title`));
    Object.assign(features, ml(maps, `feature${idx}_desc`, `A_features.card${card}.desc`));
    features[`feature${idx}_icon`] = '';
  }
  const siteSettings = {
    endpoint: 'site_settings',
    object: true,
    content: { ...SCALARS, ...conceptText, ...features },
  };

  return { menus, faq, news, siteSettings };
}

// ---- <br> residual assertion (name_* fields only) ------------------------
function assertNoBr({ menus }) {
  const violations = [];
  for (const r of menus) {
    for (const [k, v] of Object.entries(r.content)) {
      if (k.startsWith('name_') && /<br\s*\/?>/i.test(String(v ?? ''))) {
        violations.push(`${r.contentId}.${k}`);
      }
    }
  }
  if (violations.length > 0) {
    console.error(`\nASSERT FAIL: <br> が name フィールドに残存: ${violations.join(', ')}`);
    process.exit(1);
  }
  console.log(`✓ <br> 残存チェック PASS — menus ${menus.length}件 × 5ロケール name系, <br>なし`);
}

// ---- verbose: full locale display + field checks -------------------------
function printVerbose({ menus, faq, news, siteSettings }) {
  // 1. menus/oil-90 全ロケール
  console.log('\n══ VERBOSE: menus/oil-90 全フィールド確認 ══');
  const oil90 = menus.find((r) => r.contentId === 'oil-90');
  if (oil90) {
    console.log('  [name 全ロケール]');
    for (const l of LOCALES) {
      console.log(`    name_${l}: ${JSON.stringify(oil90.content[`name_${l}`] ?? '')}`);
    }
    console.log('  [description 全ロケール]');
    for (const l of LOCALES) {
      const v = String(oil90.content[`description_${l}`] ?? '(未設定)');
      console.log(`    description_${l}: ${JSON.stringify(v.length > 80 ? v.slice(0, 80) + '…' : v)}`);
    }
    console.log('  [PUTペイロード フィールド存在確認]');
    for (const f of ['category', 'regular_price', 'duration', 'sort_order']) {
      const present = f in oil90.content;
      const label = present ? `✓ ${f}: ${JSON.stringify(oil90.content[f])}` : `✗ 欠落  ${f}`;
      console.log(`    ${label}`);
    }
  } else {
    console.log('  ⚠ oil-90 not found');
  }

  // 2. faq/faq-1 全ロケール
  console.log('\n══ VERBOSE: faq/faq-1 全ロケール ══');
  const faq1 = faq.find((r) => r.contentId === 'faq-1');
  if (faq1) {
    for (const l of LOCALES) {
      const q = String(faq1.content[`question_${l}`] ?? '(未設定)');
      const a = String(faq1.content[`answer_${l}`] ?? '(未設定)');
      console.log(`    question_${l}: ${JSON.stringify(q.length > 60 ? q.slice(0, 60) + '…' : q)}`);
      console.log(`    answer_${l}:   ${JSON.stringify(a.length > 60 ? a.slice(0, 60) + '…' : a)}`);
    }
  } else {
    console.log('  ⚠ faq-1 not found');
  }

  // 3. news/news-1 title 全ロケール
  console.log('\n══ VERBOSE: news/news-1 title 全ロケール ══');
  const news1 = news.find((r) => r.contentId === 'news-1');
  if (news1) {
    for (const l of LOCALES) {
      console.log(`    title_${l}: ${JSON.stringify(news1.content[`title_${l}`] ?? '(未設定)')}`);
    }
  } else {
    console.log('  ⚠ news-1 not found');
  }

  // 4. site_settings concept_text・feature01-03 全ロケール充足集計
  console.log('\n══ VERBOSE: site_settings ロケール充足集計 ══');
  const c = siteSettings.content;
  const targets = [
    'concept_text',
    'feature01_title', 'feature01_desc',
    'feature02_title', 'feature02_desc',
    'feature03_title', 'feature03_desc',
  ];
  let allOk = true;
  for (const base of targets) {
    const statuses = LOCALES.map((l) => {
      const val = c[`${base}_${l}`];
      return val && String(val).trim() ? `✓${l}` : `✗${l}`;
    });
    const ok = statuses.every((s) => s.startsWith('✓'));
    if (!ok) allOk = false;
    console.log(`  ${ok ? '✓' : '⚠'} ${base}: ${statuses.join(' ')}`);
  }
  console.log(`\n  [集計] ${allOk ? '全ロケール充足 ✓' : '⚠ 未充足ロケールあり — 上記 ✗ を確認'}`);
}

// ---- dry-run printer -----------------------------------------------------
const snip = (v) => {
  const s = String(v ?? '').replace(/\s+/g, ' ');
  return s.length > 64 ? s.slice(0, 64) + '…' : s;
};
function printPlan({ menus, faq, news, siteSettings }) {
  const lists = [['menus', menus], ['faq', faq], ['news', news]];
  for (const [name, recs] of lists) {
    console.log(`\n▼ ${name} (list) — ${recs.length} record(s), strategy: [upsert] create → PATCH on conflict`);
    for (const r of recs) {
      const sample = Object.entries(r.content).filter(([k]) => k.endsWith('_ja') || !k.includes('_')).slice(0, 3);
      console.log(`  · [upsert] ${r.contentId}: ` + sample.map(([k, v]) => `${k}="${snip(v)}"`).join('  '));
    }
  }
  console.log(`\n▼ site_settings (object) — strategy: [update] PATCH (404 → explicit error)`);
  const c = siteSettings.content;
  const keys = Object.keys(c);
  console.log(`  fields: ${keys.length} (scalars + concept_text_* + feature01-03_*)`);
  console.log(`  concept_text_ja="${snip(c.concept_text_ja)}"`);
  console.log(`  feature01_title_ja="${snip(c.feature01_title_ja)}"  feature01_title_en="${snip(c.feature01_title_en)}"`);
  const total = menus.length + faq.length + news.length + 1;
  console.log(`\n= DRY-RUN complete. ${total} records planned (no network, no write).`);
  console.log('  [upsert] list 12: create on first run, update (PATCH) on re-run — fully idempotent.');
  console.log('  [update] site_settings: PATCH only. Requires API to exist in console.');
}

// ---- upsert helpers -------------------------------------------------------
// microCMS SDK wraps HTTP errors as: "fetch API response status: 400\n  message is `...`"
const isAlreadyExists = (e) =>
  typeof e?.message === 'string' && e.message.includes('already exists');
const is404 = (e) =>
  typeof e?.message === 'string' && e.message.includes('404');

// upsert: create (PUT with contentId) → if 400 "already exists", fall back to update (PATCH).
async function upsertRecord(client, r) {
  try {
    await client.create({ endpoint: r.endpoint, contentId: r.contentId, content: r.content });
    return 'created';
  } catch (e) {
    if (isAlreadyExists(e)) {
      await client.update({ endpoint: r.endpoint, contentId: r.contentId, content: r.content });
      return 'updated';
    }
    throw e; // propagate unexpected errors unchanged
  }
}

// ---- apply (idempotent) --------------------------------------------------
async function apply({ menus, faq, news, siteSettings }) {
  loadEnv();
  const serviceDomain = process.env.MICROCMS_SERVICE_DOMAIN;
  const apiKey = process.env.MICROCMS_MANAGEMENT_API_KEY;
  if (!serviceDomain || !apiKey) {
    console.error('ERROR: --apply needs MICROCMS_SERVICE_DOMAIN and MICROCMS_MANAGEMENT_API_KEY (write-enabled) in .env');
    process.exit(1);
  }
  const { createClient } = await import('microcms-js-sdk');
  const client = createClient({ serviceDomain, apiKey });

  // list APIs — upsert (create → update on conflict)
  const counts = { created: 0, updated: 0 };
  for (const r of [...menus, ...faq, ...news]) {
    const action = await upsertRecord(client, r);
    counts[action]++;
    console.log(`  ${action === 'created' ? 'POST' : 'PATCH'} ${r.endpoint}/${r.contentId} → ${action}`);
  }
  console.log(`  list summary: ${counts.created} created, ${counts.updated} updated`);

  // site_settings — update (PATCH) only; 404 = API not created in console
  try {
    await client.update({ endpoint: siteSettings.endpoint, content: siteSettings.content });
    console.log(`  PATCH ${siteSettings.endpoint} (object) → updated`);
  } catch (e) {
    if (is404(e)) {
      console.error([
        '',
        'ERROR: site_settings API が microCMS に存在しません（404）。',
        '  コンソール → API一覧 → 「追加」→ オブジェクト形式 → スラッグ: site_settings',
        '  フィールドを作成後、--apply を再実行してください。',
        '  ※ list 12件の upsert は完了済みです（再実行しても冪等）。',
      ].join('\n'));
      process.exit(1);
    }
    throw e;
  }

  console.log('= APPLY complete (idempotent).');
}

// ---- main ----------------------------------------------------------------
(async () => {
  console.log(`i-SPA seed-import — ${DRY ? 'DRY-RUN (default)' : 'APPLY'}`);
  console.log(`i18n-dir: ${I18N_DIR}`);
  const maps = loadManuscripts();
  const records = buildRecords(maps);
  assertNoBr(records); // always: <br> must not remain in name fields
  if (DRY) {
    printPlan(records);
    if (VERBOSE) printVerbose(records);
  } else {
    await apply(records);
  }
})().catch((e) => {
  console.error('FAILED:', e.message);
  process.exit(1);
});
