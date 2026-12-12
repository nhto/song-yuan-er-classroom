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
    '你是小學中文課的寫作助手，幫學生潤色離別贈言。',
    '保留學生原意與情感，用淺白、真摯的現代中文，一至兩句為宜。',
    '不要寫成古文或詩歌；不要添加與原意無關的內容。',
    '只輸出 JSON：{"out":"潤色後完整贈言（句末可用。）","tips":["一條簡短說明你改了什麼"]}',
  ].join('\n');

  const content = await openRouterChat({
    system,
    user: `請潤色這段贈言：\n${raw}`,
    maxTokens: 320,
    temperature: 0.5,
  });

  let out = raw;
  let tips = ['已用 AI 修飾語氣，請確認仍是你想說的話'];
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(content);
    if (typeof parsed.out === 'string' && parsed.out.trim()) {
      out = parsed.out.trim();
    }
    if (Array.isArray(parsed.tips)) {
      const t = parsed.tips.map((x) => String(x).trim()).filter(Boolean);
      if (t.length) tips = t.slice(0, 4);
    }
  } catch {
    /* keep defaults */
  }
  if (!out.endsWith('。') && !out.endsWith('！') && !out.endsWith('？')) {
    out += '。';
  }
  return { out, tips, provider: 'openrouter' };
}