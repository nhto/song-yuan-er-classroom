/**
 * Printable HTML for 4-up A4 gift cards (browser Print → PDF).
 * @param {string} sessionId
 * @param {Array<{ displayId: string, htmlSnapshot?: string | null, message?: string, toName?: string, poemLines?: string[] }>} cards
 */
export function buildGiftCardsPrintHtml(sessionId, cards) {
  const chunks = [];
  for (let i = 0; i < cards.length; i += 4) {
    chunks.push(cards.slice(i, i + 4));
  }
  if (!chunks.length) chunks.push([]);

  const pages = chunks
    .map((group) => {
      const cells = group
        .map((c) => {
          const inner =
            c.htmlSnapshot ||
            `<p>[${escapeHtml(c.displayId || '')}] ${escapeHtml(c.message || '')}</p>`;
          return `<div class="cell">${inner}</div>`;
        })
        .join('');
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
<title>贈言卡列印 · ${escapeHtml(sessionId)}</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Microsoft JhengHei", "Noto Sans TC", sans-serif; background: #eee; }
  .page { width: 190mm; min-height: 277mm; margin: 0 auto 8mm; padding: 4mm; background: #fff; page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 4mm; height: 269mm; }
  .cell { border: 1px solid rgba(120,96,60,.35); border-radius: 6px; overflow: hidden; padding: 3mm; font-size: 11px; }
  .cell--empty { border-style: dashed; opacity: 0.35; }
  .wall-student-id { color: #b3402f; font-weight: bold; }
  @media print {
    body { background: #fff; }
    .page { margin: 0; box-shadow: none; }
  }
</style>
</head>
<body>
${pages}
<p style="text-align:center;color:#888;font-size:12px;">課堂 ${escapeHtml(sessionId)} · 請用瀏覽器「列印」→「另存為 PDF」</p>
</body>
</html>`;
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}