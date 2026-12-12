import { openRouterChat } from './openRouter.js';

/**
 * @param {string} text
 * @returns {Promise<{ out: string, tips: string[], provider: 'openrouter' }>}
 */
export async function polishFarewellViaOpenRouter(text) {
  const raw = String(text || '').trim();
  if (!raw) {
    const err = new Error('text_required');
    err.code = 'text_required';
    throw err;
  }

  const system = [
    '你是小學中文課的寫作助手，幫學生潤色離別贈言（送別卡用）。',
    '保留學生原意與情感；用淺白、真摯的繁體中文，一至兩句，總長不超過 40 字。',
    '若學生寫英文或其他語言，請依其意思改寫成自然的繁體中文贈言，不要直譯生硬。',
    '不要寫成古文或七言詩；不要添加與原意無關的內容。',
    '只輸出 JSON：{"out":"潤色後完整贈言","tips":["一條簡短說明"]}',
  ].join('\n');

  const content = await openRouterChat({
    system,
    user: `請潤色這段贈言：\n${raw}`,
    maxTokens: 320,
    temperature: 0.5,
  });

  let out = raw;
  let tips = ['已用 AI 修飾語氣，請確認仍是你想說的話'];
  const parsedOut = parsePolishModelContent(content, raw);
  if (parsedOut.out) out = parsedOut.out;
  if (parsedOut.tips?.length) tips = parsedOut.tips;
  if (!out.endsWith('。') && !out.endsWith('！') && !out.endsWith('？')) {
    out += '。';
  }
  return { out, tips, provider: 'openrouter' };
}

/**
 * @param {string} content
 * @param {string} fallback
 */
export function parsePolishModelContent(content, fallback) {
  const raw = String(content || '').trim();
  if (!raw) return { out: '', tips: [] };
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(raw);
    const tips = Array.isArray(parsed.tips)
      ? parsed.tips.map((x) => String(x).trim()).filter(Boolean).slice(0, 4)
      : [];
    if (typeof parsed.out === 'string' && parsed.out.trim()) {
      return { out: parsed.out.trim(), tips };
    }
  } catch {
    /* prose fallback below */
  }
  const prose = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .replace(/^["']|["']$/g, '')
    .trim();
  if (prose && prose !== fallback && /[\u3400-\u9FFF]/.test(prose) && prose.length <= 80) {
    return { out: prose, tips: ['已將 AI 回覆整理為贈言'] };
  }
  return { out: '', tips: [] };
}