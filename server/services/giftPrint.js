import { resolveGiftCardFaceHtml } from './giftCardPreviewHtml.js';

/**
 * Printable HTML for 3-up A4 landscape — 班級共享牆 tile per card.
 * @param {string} sessionId
 * @param {Array<{ displayId: string, htmlSnapshot?: string | null, message?: string, toName?: string, fromName?: string, poemLines?: string[], artUrl?: string, itemName?: string }>} cards
 */
export const CARDS_PER_PRINT_PAGE = 3;

export function buildGiftCardsPrintHtml(sessionId, cards) {
  const perPage = CARDS_PER_PRINT_PAGE;
  const chunks = [];
  for (let i = 0; i < cards.length; i += perPage) {
    chunks.push(cards.slice(i, i + perPage));
  }
  if (!chunks.length) chunks.push([]);

  const pages = chunks
    .map((group) => {
      const cells = group.map((c) => `<div class="cell">${buildGiftCardCellHtml(c)}</div>`).join('');
      const pads = Array.from({ length: Math.max(0, perPage - group.length) })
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
<base href="/" />
<title>贈言卡 · ${escapeHtml(sessionId)}</title>
<style>${GIFT_PRINT_CSS}</style>
</head>
<body class="print-root">
${pages}
</body>
</html>`;
}

const GIFT_CARD_VISUAL_CSS = `
  .display { font-family: var(--kai); }
  .card-face {
    position: relative;
    overflow: hidden;
    box-shadow: 0 20px 44px -36px rgba(43, 38, 34, .85);
  }
  .card-face .card-bg {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(170deg, rgba(255,255,255,.64) 0%, rgba(255,255,255,.70) 45%, rgba(255,255,255,.80) 100%);
  }
  .card-face .card-bg img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 1;
    transform: scale(1.08);
    filter: blur(2.5px) saturate(1.06);
  }
  .card-face .card-in {
    position: relative;
    z-index: 1;
    text-shadow: 0 1px 2px rgba(255,255,255,.5);
  }
  .card-face .card-in::before {
    content: '';
    position: absolute;
    inset: 5px;
    border: 1px solid rgba(120, 96, 60, .16);
    border-radius: 12px;
    pointer-events:none;
  }
  .card-face .text-panel {
    position: relative;
    background: linear-gradient(180deg, rgba(255,255,255,.97) 0%, rgba(255,255,255,.84) 46%, rgba(255,255,255,.95) 100%);
    border-radius: 12px;
    padding: 9px 11px;
    box-shadow: 0 0 0 1px rgba(120, 96, 60, .10) inset;
  }
  .card-art {
    overflow: hidden;
    border-radius: 12px;
    background: linear-gradient(180deg, #f3ecdd, #e7dcc6);
  }
  .card-art img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .card-item-col { display: flex; flex-direction: column; align-items: center; }
  .card-item-label {
    font-size: 13px;
    letter-spacing: .22em;
    color: #8a7a62;
    margin: 0 0 5px;
    text-align: center;
  }
  .card-item-name {
    font-size: 18px;
    font-weight: 800;
    margin: 7px 0 0;
    text-align: center;
    line-height: 1.35;
    letter-spacing: .06em;
  }
  .card-item-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin-top: 10px;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: .04em;
    border: 1px solid rgba(120, 96, 60, .28);
    background: rgba(255, 253, 248, .92);
  }
  .wall-student-id { font-weight: 800; color: var(--brand); }
  .rounded-2xl { border-radius: 16px; }
  .border { border-width: 1px; border-style: solid; }
  .p-3\\.5 { padding: 14px; }
  .flex { display: flex; }
  .flex-wrap { flex-wrap: wrap; }
  .flex-1 { flex: 1 1 0%; }
  .shrink-0 { flex-shrink: 0; }
  .items-start { align-items: flex-start; }
  .items-center { align-items: center; }
  .justify-center { justify-content: center; }
  .justify-between { justify-content: space-between; }
  .gap-2 { gap: 8px; }
  .gap-3\\.5 { gap: 14px; }
  .w-full { width: 100%; }
  .text-center { text-align: center; }
  .font-bold { font-weight: 700; }
  .mt-0\\.5 { margin-top: 2px; }
  .mt-1 { margin-top: 4px; }
  .mt-2\\.5 { margin-top: 10px; }
  .mt-3 { margin-top: 12px; }
  .mt-3\\.5 { margin-top: 14px; }
  .p-4 { padding: 16px; }
  .px-2\\.5 { padding-left: 10px; padding-right: 10px; }
  .py-0\\.5 { padding-top: 2px; padding-bottom: 2px; }
  .text-\\[16px\\] { font-size: 16px; }
  .text-\\[17px\\] { font-size: 17px; }
  .text-\\[18px\\] { font-size: 18px; }
  .text-\\[19px\\] { font-size: 19px; }
  .text-\\[21px\\] { font-size: 21px; }
  .text-\\[22px\\] { font-size: 22px; }
  .text-\\[23px\\] { font-size: 23px; }
  .text-\\[24px\\] { font-size: 24px; }
  .text-\\[26px\\] { font-size: 26px; }
  .p-5 { padding: 20px; }
  .text-\\[\\#8a7a62\\] { color: #8a7a62; }
  .text-\\[\\#6d6152\\] { color: #6d6152; }
  .text-\\[\\#b3402f\\] { color: #b3402f; }
  .tracking-\\[\\.3em\\] { letter-spacing: .3em; }
  .tracking-\\[\\.1em\\] { letter-spacing: .1em; }
  .tracking-widest { letter-spacing: .1em; }
  .leading-\\[1\\.9\\] { line-height: 1.9; }
  .leading-relaxed { line-height: 1.625; }
  .min-w-\\[170px\\] { min-width: 120px; }
  .border-\\[rgba\\(120\\,96\\,60\\,\\.28\\)\\] { border-color: rgba(120, 96, 60, .28); }
`;

const GIFT_WALL_CHROME_CSS = `
  .wall-item{
    background:rgba(255,253,248,.94);
    border:1px solid rgba(120,96,60,.2);
    border-radius:12px;
    box-shadow:0 8px 20px -18px rgba(43,38,34,.7);
  }
  .chip{
    display:inline-flex; align-items:center; gap:6px;
    border-radius:999px; border:1px solid rgba(120,96,60,.24);
    background:rgba(255,253,248,.85);
  }
  .chip-sel{ background:rgba(179,64,47,.12); border-color:rgba(179,64,47,.6); color:var(--brand); }
`;

const GIFT_PRINT_CSS = `
  @page { size: A4 landscape; margin: 8mm; }
  * { box-sizing: border-box; }
  :root {
    --kai: "Free HK Kai 4700", "Kaiti TC", "KaiTi", "STKaiti", "BiauKai", serif;
    --ink: #2b2622;
    --brand: #b3402f;
  }
  body.print-root {
    margin: 0;
    font-family: var(--kai);
    background: #f0ebe0;
    color: var(--ink);
  }
  .page {
    width: 1123px;
    height: 794px;
    margin: 0 auto 8px;
    padding: 16px 20px;
    background: #f7f0e3;
    page-break-after: always;
    overflow: hidden;
  }
  .page:last-child { page-break-after: auto; }
  .grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-template-rows: 1fr;
    gap: 12px;
    height: 100%;
    align-items: start;
  }
  .cell {
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }
  .cell--empty { opacity: 0; pointer-events: none; }
  .cell .gift-wall-export { height: 100%; }
  .gift-wall-export { width: 100%; }

  ${GIFT_WALL_CHROME_CSS}
  ${GIFT_CARD_VISUAL_CSS}

  @media print {
    body.print-root { background: #fff; }
    .page { margin: 0; box-shadow: none; width: auto; height: auto; min-height: 190mm; }
  }
`;

/**
 * @param {object} c
 */
export function buildGiftCardCellHtml(c) {
  return buildGiftWallExportItemHtml(c);
}

export function buildGiftWallExportItemHtml(c) {
  const id = escapeHtml(c.displayId || c.studentId || '');
  const safeName = escapeHtml(sanitizeFileStem(c.displayId || c.studentId || c.id || 'card'));
  const time = escapeHtml(formatWallTime(c.submittedAt));
  const face = resolveGiftCardFaceHtml(c);
  return (
    `<div class="wall-item gift-wall-export p-4" data-file-stem="${safeName}" data-display-id="${id}">` +
    `<div class="flex items-center justify-between gap-2">` +
    `<span class="chip px-2.5 py-0.5 text-[16px] chip-sel">贈言卡</span>` +
    `<span class="text-[16px] text-[#8a7a62]">${time}</span>` +
    `</div>` +
    `<div class="mt-2.5">` +
    `<span class="wall-student-id font-bold text-[#b3402f]">[${id}]</span> ` +
    face +
    `</div></div>`
  );
}

function formatWallTime(createdAtIso) {
  const d = createdAtIso ? new Date(createdAtIso) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const GIFT_WALL_JPEG_CSS = `
  * { box-sizing: border-box; }
  :root {
    --kai: "Free HK Kai 4700", "Kaiti TC", "KaiTi", "STKaiti", "BiauKai", serif;
    --ink: #2b2622;
    --brand: #b3402f;
  }
  body.wall-jpeg-root {
    margin: 0;
    padding: 24px;
    font-family: var(--kai);
    color: var(--ink);
    background: #f7f0e3;
  }
  .gift-wall-export{
    width: min(100%, 520px);
    margin: 0 auto 32px;
  }
  ${GIFT_WALL_CHROME_CSS}
  ${GIFT_CARD_VISUAL_CSS}
`;

/**
 * HTML for client-side JPEG capture (班級共享牆 layout, one card per block).
 * @param {string} sessionId
 * @param {Array<object>} cards
 */
export function buildGiftCardsWallJpegHtml(sessionId, cards) {
  const items = cards.map((c) => buildGiftWallExportItemHtml(c)).join('\n');
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<base href="/" />
<title>贈言卡 JPEG · ${escapeHtml(sessionId)}</title>
<style>${GIFT_WALL_JPEG_CSS}</style>
</head>
<body class="wall-jpeg-root">
${items}
</body>
</html>`;
}

function sanitizeFileStem(s) {
  return String(s || 'card')
    .trim()
    .replace(/[/\\?%*:|"<>]/g, '-')
    .replace(/\s+/g, '_')
    .slice(0, 48);
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}