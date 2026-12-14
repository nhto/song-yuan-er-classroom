/**
 * Printable HTML for 4-up A4 gift cards + self-contained card styling (no Tailwind).
 * @param {string} sessionId
 * @param {Array<{ displayId: string, htmlSnapshot?: string | null, message?: string, toName?: string, fromName?: string, poemLines?: string[], artUrl?: string, itemName?: string }>} cards
 */
export function buildGiftCardsPrintHtml(sessionId, cards) {
  const chunks = [];
  for (let i = 0; i < cards.length; i += 4) {
    chunks.push(cards.slice(i, i + 4));
  }
  if (!chunks.length) chunks.push([]);

  const pages = chunks
    .map((group) => {
      const cells = group.map((c) => `<div class="cell">${buildGiftCardCellHtml(c)}</div>`).join('');
      const pads = Array.from({ length: Math.max(0, 4 - group.length) })
        .map(() => '<div class="cell cell--empty"></div>')
        .join('');
      return `<div class="page"><div class="grid">${cells}${pads}</div></div>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>贈言卡 · ${escapeHtml(sessionId)}</title>
<style>${GIFT_PRINT_CSS}</style>
</head>
<body class="print-root">
${pages}
</body>
</html>`;
}

const GIFT_PRINT_CSS = `
  @page { size: A4 portrait; margin: 8mm; }
  * { box-sizing: border-box; }
  body.print-root { margin: 0; font-family: "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif; background: #f0ebe0; color: #2b2622; }
  .page { width: 194mm; min-height: 281mm; margin: 0 auto 6mm; padding: 2mm; background: #fff; page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 3.5mm; height: 277mm; }
  .cell { border: 1px solid rgba(120,96,60,.32); border-radius: 8px; overflow: hidden; padding: 2mm; display: flex; flex-direction: column; min-height: 0; background: #fffdf8; }
  .cell--empty { border-style: dashed; opacity: 0.25; }
  .gc-id { font-size: 9px; color: #b3402f; font-weight: 700; margin-bottom: 2px; flex-shrink: 0; }
  .card-face { position: relative; overflow: hidden; border-radius: 10px; border: 1px solid rgba(120,96,60,.28); padding: 8px; flex: 1; min-height: 0; display: flex; flex-direction: column; background: linear-gradient(160deg,#f8f2e6,#ecdfc9); }
  .card-bg { position: absolute; inset: 0; z-index: 0; pointer-events: none; background: linear-gradient(170deg, rgba(255,255,255,.64) 0%, rgba(255,255,255,.78) 100%); }
  .card-bg img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 1; transform: scale(1.06); filter: blur(2px) saturate(1.05); }
  .card-in { position: relative; z-index: 1; flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .card-row { display: flex; gap: 8px; align-items: flex-start; }
  .card-art { flex: 0 0 38%; aspect-ratio: 1/1; overflow: hidden; border-radius: 8px; background: linear-gradient(180deg,#f3ecdd,#e7dcc6); }
  .card-art img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .card-main { flex: 1; min-width: 0; text-align: center; }
  .text-panel { position: relative; background: linear-gradient(180deg, rgba(255,255,255,.97) 0%, rgba(255,255,255,.88) 50%, rgba(255,255,255,.96) 100%); border-radius: 8px; padding: 6px 8px; box-shadow: inset 0 0 0 1px rgba(120,96,60,.1); }
  .gc-label { font-size: 8px; letter-spacing: 0.25em; color: #8a7a62; margin: 0; }
  .gc-to { font-family: "KaiTi", "STKaiti", "BiauKai", serif; font-size: 13px; font-weight: 700; margin: 2px 0 0; color: #8a6a3a; }
  .gc-poem { font-family: "KaiTi", "STKaiti", "BiauKai", serif; font-size: 10px; line-height: 1.75; letter-spacing: 0.06em; margin: 4px 0 0; }
  .gc-msg { font-family: "KaiTi", "STKaiti", "BiauKai", serif; font-size: 10px; line-height: 1.55; margin: 4px 0 0; }
  .gc-from { font-size: 8px; color: #6d6152; margin: 6px 0 0; }
  .gc-chip { display: inline-block; font-size: 7px; padding: 2px 6px; border-radius: 999px; border: 1px solid rgba(120,96,60,.25); margin-top: 4px; color: #6d6152; }
  .card-item-col { display: flex; flex-direction: column; align-items: center; flex: 0 0 38%; }
  .card-item-label { font-size: 7px; letter-spacing: 0.2em; color: #8a7a62; margin: 0 0 2px; }
  .card-item-name { font-size: 9px; font-weight: 800; margin: 3px 0 0; text-align: center; color: #8a6a3a; }
  .card-item-badge { display: inline-block; margin-top: 5px; padding: 2px 7px; border-radius: 999px; font-size: 7px; font-weight: 700; border: 1px solid rgba(120,96,60,.28); color: #8a6a3a; }
  .mt-sm { margin-top: 6px; }
  @media print {
    body.print-root { background: #fff; }
    .page { margin: 0; box-shadow: none; }
  }
`;

/**
 * @param {object} c
 */
export function buildGiftCardCellHtml(c) {
  const to = escapeHtml(c.toName || '珍重的朋友');
  const from = escapeHtml(c.fromName || '一位同學');
  const txt = escapeHtml(c.message || '');
  const item = escapeHtml(c.itemName || '');
  const art = c.artUrl ? escapeHtml(String(c.artUrl)) : '';
  const poem = Array.isArray(c.poemLines) ? c.poemLines.filter(Boolean) : [];
  const id = escapeHtml(c.displayId || c.studentId || '');

  let artBlock = '';
  if (art || item) {
    artBlock =
      `<div class="card-item-col">` +
      `<p class="card-item-label">離別之物</p>` +
      (art ? `<div class="card-art"><img src="${art}" alt="${item}" crossorigin="anonymous" /></div>` : `<div class="card-art"></div>`) +
      (item ? `<p class="card-item-name">${item}</p>` : '') +
      `</div>`;
  }

  const poemHtml = poem.length
    ? `<div class="gc-poem">${poem.map((l) => `<p style="margin:0">${escapeHtml(l)}</p>`).join('')}</div>`
    : '';

  return (
    `<p class="gc-id">[${id}]</p>` +
    `<div class="card-face">` +
    (art ? `<div class="card-bg"><img src="${art}" alt="" crossorigin="anonymous" /></div>` : '<div class="card-bg"></div>') +
    `<div class="card-in">` +
    `<div class="card-row">${artBlock}<div class="card-main text-panel">` +
    `<p class="gc-label">贈</p>` +
    `<p class="gc-to">致　${to}</p>` +
    poemHtml +
    `</div></div>` +
    `<div class="text-panel mt-sm">` +
    `<p class="gc-label">你的話</p>` +
    `<p class="gc-msg">${txt}</p>` +
    `<p class="gc-from">——　${from}</p>` +
    (item ? `<span class="card-item-badge">離別之物 · ${item}</span>` : '') +
    `</div></div></div>`
  );
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}