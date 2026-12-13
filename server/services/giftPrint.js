/**
 * Printable HTML for gift cards — one card per A4 page so layout matches the website wall card.
 * Prefers htmlSnapshot from the shared wall.
 * @param {string} sessionId
 * @param {Array<{ displayId: string, htmlSnapshot?: string | null, message?: string, toName?: string, fromName?: string, poemLines?: string[], artUrl?: string, itemName?: string }>} cards
 */
export function buildGiftCardsPrintHtml(sessionId, cards) {
  const list = Array.isArray(cards) ? cards : [];
  const pages = (list.length ? list : [null])
    .map((c) => {
      if (!c) {
        return `<div class="page"><div class="sheet sheet--empty"></div></div>`;
      }
      return (
        `<div class="page">` +
        `<div class="sheet">` +
        `<p class="gc-id">[${escapeHtml(c.displayId || c.studentId || '')}]</p>` +
        `<div class="card-wrap">${buildGiftCardBodyHtml(c)}</div>` +
        `</div></div>`
      );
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

const KAI =
  '"Free HK Kai 4700","自由香港楷書","AR PL UKai TW","標楷體","DFKai-SB","BiauKai","Kaiti TC","KaiTi","STKaiti",serif';

const GIFT_PRINT_CSS = `
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; }
  body.print-root {
    margin: 0;
    font-family: ${KAI};
    color: #2b2622;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    width: 210mm;
    height: 297mm;
    padding: 12mm 16mm;
    margin: 0;
    background: #fff;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .sheet {
    width: 100%;
    max-width: 150mm;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .sheet--empty {
    border: 1px dashed rgba(120,96,60,.28);
    border-radius: 12px;
    min-height: 180mm;
    opacity: 0.25;
  }
  .gc-id {
    font-family: "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;
    font-size: 14px;
    color: #b3402f;
    font-weight: 700;
    margin: 0;
  }
  .card-wrap { width: 100%; }

  .card-face {
    position: relative;
    overflow: hidden;
    border-radius: 1rem;
    border: 1px solid rgba(120,96,60,.28);
    padding: 1.25rem;
    box-shadow: 0 20px 44px -36px rgba(43,38,34,.85);
    background: linear-gradient(160deg,#f8f2e6,#ecdfc9);
  }
  .card-bg {
    position: absolute; inset: 0; z-index: 0; pointer-events: none;
    background: linear-gradient(170deg, rgba(255,255,255,.64) 0%, rgba(255,255,255,.70) 45%, rgba(255,255,255,.80) 100%);
  }
  .card-bg img {
    position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
    opacity: 1; transform: scale(1.08); filter: blur(2.5px) saturate(1.06);
  }
  .card-in { position: relative; z-index: 1; text-shadow: 0 1px 2px rgba(255,255,255,.5); }
  .card-in::before {
    content: ''; position: absolute; inset: 5px;
    border: 1px solid rgba(120,96,60,.16); border-radius: 12px; pointer-events: none;
  }
  .text-panel {
    position: relative;
    background: linear-gradient(180deg, rgba(255,255,255,.97) 0%, rgba(255,255,255,.84) 46%, rgba(255,255,255,.95) 100%);
    border-radius: 12px;
    padding: 9px 11px;
    box-shadow: inset 0 0 0 1px rgba(120,96,60,.10);
  }
  .card-art {
    overflow: hidden; border-radius: 12px;
    background: linear-gradient(180deg,#f3ecdd,#e7dcc6);
  }
  .card-art img { display: block; width: 100%; height: 100%; object-fit: cover; }

  .display { font-family: ${KAI}; }
  .flex { display: flex; }
  .flex-wrap { flex-wrap: nowrap; }
  .flex-1 { flex: 1 1 0%; }
  .shrink-0 { flex-shrink: 0; }
  .items-start { align-items: flex-start; }
  .gap-3\\.5, .gap-3 { gap: 0.875rem; }
  .min-w-\\[170px\\] { min-width: 0; }
  .text-center { text-align: center; }
  .font-bold { font-weight: 700; }
  .leading-relaxed { line-height: 1.625; }
  .leading-\\[1\\.9\\] { line-height: 1.9; }
  .tracking-widest { letter-spacing: 0.1em; }
  .tracking-\\[\\.3em\\] { letter-spacing: 0.3em; }
  .tracking-\\[\\.1em\\] { letter-spacing: 0.1em; }
  .mt-0\\.5 { margin-top: 0.125rem; }
  .mt-1 { margin-top: 0.25rem; }
  .mt-2\\.5 { margin-top: 0.625rem; }
  .mt-3 { margin-top: 0.75rem; }
  .mt-3\\.5 { margin-top: 0.875rem; }
  .text-\\[16px\\] { font-size: 16px; }
  .text-\\[17px\\] { font-size: 17px; }
  .text-\\[18px\\] { font-size: 18px; }
  .text-\\[19px\\] { font-size: 19px; }
  .text-\\[21px\\] { font-size: 21px; }
  .text-\\[22px\\] { font-size: 22px; }
  .text-\\[23px\\] { font-size: 23px; }
  .text-\\[24px\\] { font-size: 24px; }
  .text-\\[26px\\] { font-size: 26px; }
  .text-\\[\\#8a7a62\\] { color: #8a7a62; }
  .text-\\[\\#6d6152\\] { color: #6d6152; }
  .border { border-width: 1px; border-style: solid; }
  .border-\\[rgba\\(120\\,96\\,60\\,\\.28\\)\\] { border-color: rgba(120,96,60,.28); }
  .rounded-2xl { border-radius: 1rem; }
  .p-3\\.5 { padding: 0.875rem; }
  .p-5 { padding: 1.25rem; }

  .gc-chip {
    display: inline-block; font-size: 14px; padding: 2px 10px; border-radius: 999px;
    border: 1px solid rgba(120,96,60,.25); margin-top: 8px; color: #6d6152;
  }
`;

/**
 * @param {object} c
 */
export function buildGiftCardCellHtml(c) {
  const id = escapeHtml(c.displayId || c.studentId || '');
  return `<p class="gc-id">[${id}]</p>${buildGiftCardBodyHtml(c)}`;
}

function buildGiftCardBodyHtml(c) {
  const snap = typeof c.htmlSnapshot === 'string' ? c.htmlSnapshot.trim() : '';
  if (snap && snap.includes('card-face')) return snap;
  return buildFallbackCardHtml(c);
}

function buildFallbackCardHtml(c) {
  const to = escapeHtml(c.toName || '珍重的朋友');
  const from = escapeHtml(c.fromName || '一位同學');
  const txt = escapeHtml(c.message || '');
  const item = escapeHtml(c.itemName || '');
  const art = c.artUrl ? escapeHtml(String(c.artUrl)) : '';
  const poem = Array.isArray(c.poemLines) ? c.poemLines.filter(Boolean) : [];

  let artBlock = '';
  if (art) {
    artBlock =
      `<div class="card-art shrink-0" style="flex:0 0 42%;aspect-ratio:1/1"><img src="${art}" alt="" crossorigin="anonymous" /></div>`;
  }

  const poemHtml = poem.length
    ? `<div class="mt-2.5">${poem
        .map(
          (l) =>
            `<p class="display text-[19px] leading-[1.9] tracking-[.1em]" style="margin:0">${escapeHtml(l)}</p>`,
        )
        .join('')}</div>`
    : '';

  return (
    `<div class="card-face rounded-2xl border border-[rgba(120,96,60,.28)] p-5" style="background:linear-gradient(160deg,#f8f2e6,#ecdfc9)">` +
    (art
      ? `<div class="card-bg"><img src="${art}" alt="" crossorigin="anonymous" /></div>`
      : `<div class="card-bg"></div>`) +
    `<div class="card-in">` +
    `<div class="flex flex-wrap gap-3.5 items-start">` +
    artBlock +
    `<div class="text-panel flex-1 min-w-[170px] text-center">` +
    `<p class="text-[16px] tracking-[.3em] text-[#8a7a62]">贈</p>` +
    `<p class="display text-[26px] font-bold mt-0.5" style="color:#8a6a3a">致　${to}</p>` +
    poemHtml +
    `</div></div>` +
    `<div class="text-panel mt-3.5 text-center">` +
    `<p class="text-[17px] tracking-widest text-[#8a7a62]">你的話</p>` +
    `<p class="display text-[24px] leading-relaxed mt-1">${txt}</p>` +
    `<p class="text-[18px] text-[#6d6152] mt-3">——　${from}</p>` +
    (item ? `<div class="mt-3"><span class="gc-chip">信物 · ${item}</span></div>` : '') +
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
