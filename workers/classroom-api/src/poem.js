/**
 * Post-process Workers AI quatrain output into four 7-char lines.
 */

/**
 * Count CJK ideographs roughly (Han characters).
 * @param {string} s
 */
export function countHan(s) {
  const m = String(s || '').match(/[\u3400-\u9FFF\uF900-\uFAFF]/g);
  return m ? m.length : 0;
}

/**
 * Strip punctuation / spaces for length check; keep Han + basic chars for display.
 * @param {string} line
 */
export function normalizePoemLine(line) {
  return String(line || '')
    .replace(/^[\d]+[\.、．\)]\s*/, '')
    .replace(/[「」『』""''《》【】\[\]（）()]/g, '')
    .replace(/[，。！？、；：,.!?;:\s]/g, '')
    .trim();
}

/**
 * @param {unknown} raw
 * @returns {string[] | null}
 */
export function extractLines(raw) {
  if (!raw) return null;
  if (Array.isArray(raw) && raw.length >= 4) {
    return raw.slice(0, 4).map((l) => normalizePoemLine(String(l)));
  }
  if (typeof raw === 'object' && raw !== null && Array.isArray(raw.lines)) {
    return extractLines(raw.lines);
  }
  const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
  // Try JSON blob inside model output
  const jsonMatch = text.match(/\{[\s\S]*"lines"[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed.lines)) return extractLines(parsed.lines);
    } catch {
      /* continue */
    }
  }
  const rows = text
    .split(/\r?\n/)
    .map((l) => normalizePoemLine(l))
    .filter((l) => countHan(l) >= 5);
  if (rows.length >= 4) return rows.slice(0, 4);
  // Single-line joined with spaces or 、
  const parts = text
    .split(/[\/|｜\n]/)
    .map((l) => normalizePoemLine(l))
    .filter(Boolean);
  if (parts.length >= 4) return parts.slice(0, 4);
  return null;
}

/**
 * @param {string[]} lines
 */
export function validateQuatrain(lines) {
  if (!Array.isArray(lines) || lines.length !== 4) {
    return { ok: false, error: 'need_four_lines' };
  }
  for (let i = 0; i < 4; i++) {
    const n = countHan(lines[i]);
    if (n !== 7) {
      return { ok: false, error: 'line_length', index: i, length: n };
    }
  }
  return { ok: true };
}

/**
 * Soft-fix: pad/truncate Han chars when model is close (6–8).
 * @param {string[]} lines
 */
export function softFixLines(lines) {
  const fillers = ['情', '意', '心', '遠', '長', '安', '行', '歸'];
  return lines.map((line) => {
    let chars = (String(line).match(/[\u3400-\u9FFF\uF900-\uFAFF]/g) || []).slice();
    if (chars.length > 7) chars = chars.slice(0, 7);
    let i = 0;
    while (chars.length < 7) {
      chars.push(fillers[i % fillers.length]);
      i += 1;
    }
    return chars.join('');
  });
}

export function buildQuatrainSystemPrompt() {
  return [
    '你是小學四年級國語課的小助手，仿《送元二使安西》（渭城朝雨浥輕塵）寫七言絕句。',
    '硬性規則：',
    '1. 只輸出 JSON：{"lines":["句1","句2","句3","句4"]}，不要其他說明。',
    '2. 剛好四行，每行剛好 7 個漢字（不要標點、不要英文、不要數字）。',
    '3. 用字淺白，小學四年級能讀懂。',
    '4. 前兩句寫景或敘事（離別、信物、路途），後兩句寫叮嚀或祝願。',
    '5. 偶句（第2、第4句）末字盡量同韻。',
    '6. 內容必須呼應學生的贈言與所選信物，禁止空洞堆砌成語。',
  ].join('\n');
}

/**
 * @param {{ message: string, itemName: string, toName?: string }} input
 */
export function buildQuatrainUserPrompt(input) {
  const to = input.toName ? `致贈對象：${input.toName}\n` : '';
  return (
    `${to}信物：${input.itemName || '信物'}\n` +
    `贈言：${input.message || ''}\n` +
    `參考詩：《送元二使安西》\n` +
    `請依規則輸出 JSON。`
  );
}

/**
 * @param {string} message
 */
export function wishKeywords(message) {
  const pairs = [
    ['前程', /前程|前途|未來|成功|加油/],
    ['快樂', /開心|快樂|高興|幸福|笑/],
    ['平安', /平安|安好|安穩|一路順|順利/],
    ['健康', /健康|身體|保重|珍重/],
    ['重逢', /再見|重逢|後會有期|再聚|常聯繫/],
    ['想念', /想念|思念|記得|牽掛|捨不得|懷念/],
  ];
  return pairs.filter(([, re]) => re.test(message)).map(([k]) => k);
}
