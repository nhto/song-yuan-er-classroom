import { openRouterQuatrainEnabled } from './config.js';
import { openRouterChat } from './openRouter.js';
import {
  PRESET_GIFT_ART_ITEMS,
  findPresetArt100,
  searchPresetArt100,
  toPresetArtUrl,
} from './presetGiftArt.js';

function extractJsonObject(text) {
  const s = String(text || '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(s.slice(start, end + 1));
  } catch {
    return null;
  }
}

/**
 * LLM picks best catalog index for free-text student input.
 * @param {string} userLabel
 * @returns {Promise<{ index: number, name: string, url: string, source: 'agent' } | null>}
 */
export async function agentPickPresetArt100(userLabel) {
  const q = String(userLabel || '').trim();
  if (!q || !openRouterQuatrainEnabled()) return null;

  const catalog = PRESET_GIFT_ART_ITEMS.map((i) => `${i.index}. ${i.name}`).join('\n');
  const maxIndex = PRESET_GIFT_ART_ITEMS.reduce((m, i) => Math.max(m, i.index), 0);
  const raw = await openRouterChat({
    system:
      `你是離別贈言課堂的插圖配對助手。學生輸入一件離別信物名稱，請從預製古風水彩插圖清單（${PRESET_GIFT_ART_ITEMS.length} 項）中選最貼切的一項。\n` +
      '規則：只選清單內存在的項目；若輸入太抽象、與任何項都明顯無關，則 index 為 null。\n' +
      '只輸出 JSON：{"index": number|null, "fit": "good"|"none"}',
    user: `學生輸入：${q}\n\n清單：\n${catalog}`,
    maxTokens: 96,
    temperature: 0.15,
  });

  const parsed = extractJsonObject(raw);
  const index = parsed && parsed.fit === 'good' ? Number(parsed.index) : NaN;
  if (!Number.isFinite(index) || index < 1 || index > maxIndex) return null;

  const item = PRESET_GIFT_ART_ITEMS.find((i) => i.index === index);
  if (!item) return null;

  return {
    index: item.index,
    name: item.name,
    filename: item.filename,
    slug: item.slug,
    url: toPresetArtUrl(item),
    source: 'agent',
  };
}

/**
 * Exact → fuzzy search → optional LLM agent.
 * @param {string} userLabel
 * @returns {Promise<{ name: string, url: string, matched: string } | null>}
 */
export async function matchPresetGiftArt(userLabel) {
  const q = String(userLabel || '').trim();
  if (!q) return null;

  const exact = findPresetArt100(q);
  if (exact) {
    return { name: exact.name, url: exact.url, matched: 'preset100' };
  }

  const searched = searchPresetArt100(q);
  if (searched && searched.score >= 78) {
    return { name: searched.name, url: searched.url, matched: 'preset100_search' };
  }

  const agent = await agentPickPresetArt100(q);
  if (agent) {
    return { name: agent.name, url: agent.url, matched: 'preset100_agent' };
  }

  if (searched && searched.score >= 58) {
    return { name: searched.name, url: searched.url, matched: 'preset100_search' };
  }

  return null;
}