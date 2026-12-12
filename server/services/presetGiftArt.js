/**
 * Pre-generated 古風水彩 farewell-item catalog (100).
 * Reads the same manifest served under /legacy/assets/preset-gifts/.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PRESET_GIFT_ART_BASE = '/legacy/assets/preset-gifts/';
export const PRESET_GIFT_ART_DIR = path.join(
  __dirname,
  '../../client/public/legacy/assets/preset-gifts',
);

const manifest = JSON.parse(
  readFileSync(path.join(PRESET_GIFT_ART_DIR, 'manifest.json'), 'utf8'),
);

/** @type {{ index: number, name: string, filename: string, slug: string }[]} */
export const PRESET_GIFT_ART_ITEMS = manifest.items;

const BY_NAME = Object.create(null);
for (const item of PRESET_GIFT_ART_ITEMS) {
  BY_NAME[item.name] = item;
}

export function toPresetArtUrl(item) {
  return PRESET_GIFT_ART_BASE + item.filename;
}

function presetArtResult(item, extra = {}) {
  return {
    index: item.index,
    name: item.name,
    filename: item.filename,
    slug: item.slug,
    url: toPresetArtUrl(item),
    ...extra,
  };
}

/** @type {[RegExp, string][]} */
const PRESET_ART_ALIAS_RULES = [
  [/一封.{0,6}手寫信|手寫的信|手寫信|寫給.{0,4}信/, '手寫信'],
  [/明信片/, '明信片'],
  [/照片|相片|拍立得/, '拍立得照片'],
  [/合照|畢業照/, '好友合照'],
  [/火車票|高鐵票|車票/, '車票'],
  [/登機牌|飛機票|機票/, '機票'],
  [/行李箱|行李|箱子|行囊/, '行李箱'],
  [/圍巾|脖圍/, '圍巾'],
  [/玩偶|娃娃|絨毛/, '絨毛娃娃'],
  [/風箏/, '風箏'],
  [/紙飛機/, '紙飛機'],
  [/漂流瓶/, '漂流瓶'],
  [/書包|書袋/, '書包'],
  [/鉛筆|HB筆/, '用過的鉛筆'],
  [/筆記|日記/, '日記本'],
  [/餅乾|cookie/i, '手工餅乾'],
  [/糖葫蘆/, '糖葫蘆'],
  [/雨傘/, '雨傘'],
  [/風鈴/, '風鈴'],
  [/獎牌|獎章/, '獎牌'],
  [/獎盃/, '獎盃'],
  [/畢業證|證書/, '畢業證書'],
  [/郵票/, '郵票'],
  [/信封/, '信封'],
  [/紙鶴|摺紙鶴/, '紙鶴'],
  [/中國結/, '中國結'],
  [/月餅/, '月餅'],
  [/便當/, '便當盒'],
  [/cd|CD|唱片|光碟|專輯/, '直笛'],
];

export function normalizeGiftArtQuery(raw) {
  return String(raw || '').trim().replace(/\s+/g, '');
}

export function scorePresetArtMatch(query, item) {
  const t = normalizeGiftArtQuery(query);
  const name = item.name;
  if (!t || !name) return 0;
  if (t === name) return 100;
  if (name === t || name.includes(t) || t.includes(name)) {
    const shorter = Math.min(t.length, name.length);
    const longer = Math.max(t.length, name.length);
    return 72 + Math.round((shorter / longer) * 22);
  }
  let hit = 0;
  for (const ch of t) {
    if (name.includes(ch)) hit += 1;
  }
  const overlap = hit / Math.max(t.length, 1);
  const nameOverlap = hit / Math.max(name.length, 1);
  const combined = overlap * 0.65 + nameOverlap * 0.35;
  if (combined >= 0.55) return Math.round(48 + combined * 40);
  return 0;
}

/**
 * Exact Chinese-name match (trim whitespace). Used before classroom six-preset aliases.
 * @param {string} raw
 * @returns {{ index: number, name: string, filename: string, slug: string, url: string } | null}
 */
export function findPresetArt100(raw) {
  const t = String(raw || '').trim();
  if (!t) return null;
  const hit = BY_NAME[t];
  if (!hit) return null;
  return presetArtResult(hit);
}

/**
 * Fuzzy / alias search in the 100 pre-generated arts.
 * @param {string} raw
 * @param {{ minScore?: number }} [opts]
 */
export function searchPresetArt100(raw, opts = {}) {
  const minScore = typeof opts.minScore === 'number' ? opts.minScore : 58;
  const exact = findPresetArt100(raw);
  if (exact) return { ...exact, score: 100, source: 'exact' };

  const q = String(raw || '').trim();
  for (const [re, targetName] of PRESET_ART_ALIAS_RULES) {
    if (re.test(q)) {
      const aliasHit = findPresetArt100(targetName);
      if (aliasHit) return { ...aliasHit, score: 90, source: 'alias' };
    }
  }

  let best = null;
  let bestScore = 0;
  for (const item of PRESET_GIFT_ART_ITEMS) {
    const s = scorePresetArtMatch(q, item);
    if (s > bestScore) {
      bestScore = s;
      best = item;
    }
  }
  if (best && bestScore >= minScore) {
    return { ...presetArtResult(best), score: bestScore, source: 'search' };
  }
  return null;
}
