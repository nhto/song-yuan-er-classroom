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
  return {
    index: hit.index,
    name: hit.name,
    filename: hit.filename,
    slug: hit.slug,
    url: PRESET_GIFT_ART_BASE + hit.filename,
  };
}
