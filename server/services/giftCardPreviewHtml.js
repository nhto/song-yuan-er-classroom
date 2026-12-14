/**
 * Server-side 贈言卡 HTML matching client buildCardHtml(true) — same as 班級共享牆 card body.
 */

const ITEM_DECO = {
  liu: { accent: '#3f7a63', tint: 'linear-gradient(160deg,#f4f7ee,#e4edd9)' },
  jiu: { accent: '#9c6a24', tint: 'linear-gradient(160deg,#faf3e6,#ecdec4)' },
  ting: { accent: '#2f5670', tint: 'linear-gradient(160deg,#eef4f8,#dde7ee)' },
  ticket: { accent: '#2f6f8f', tint: 'linear-gradient(160deg,#eef4f7,#dbe6ee)' },
  box: { accent: '#8a5a2b', tint: 'linear-gradient(160deg,#f8f1e7,#eaddc9)' },
  photo: { accent: '#4a6b7a', tint: 'linear-gradient(160deg,#f1f5f4,#dfe9e7)' },
};
const DECO_FALLBACK = { accent: '#8a6a3a', tint: 'linear-gradient(160deg,#f8f2e6,#ecdfc9)' };

const PRESET_ITEMS = [
  { k: 'liu', name: '柳' },
  { k: 'jiu', name: '酒' },
  { k: 'ting', name: '長亭' },
  { k: 'ticket', name: '車票 / 機票' },
  { k: 'box', name: '行李箱' },
  { k: 'photo', name: '相片' },
];

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function findPresetKey(itemName) {
  const t = String(itemName || '').trim();
  if (!t) return null;
  for (const it of PRESET_ITEMS) {
    if (it.name === t) return it.k;
    const parts = it.name.split(/[\/／]/).map((s) => s.trim()).filter(Boolean);
    if (parts.some((p) => p === t)) return it.k;
  }
  if (/^柳/.test(t)) return 'liu';
  if (/酒/.test(t)) return 'jiu';
  if (/長亭/.test(t)) return 'ting';
  if (/票/.test(t)) return 'ticket';
  if (/行李箱|行李/.test(t)) return 'box';
  if (/相/.test(t)) return 'photo';
  return null;
}

function cardDecoFromRecord(c) {
  const key = findPresetKey(c.itemName);
  const base = key && ITEM_DECO[key] ? ITEM_DECO[key] : DECO_FALLBACK;
  const art = c.artUrl ? String(c.artUrl) : '';
  return { art: escapeHtml(art), accent: base.accent, tint: base.tint };
}

/**
 * Same structure as legacy buildCardHtml(true) — compact card on 班級共享牆.
 * @param {object} c
 */
export function buildGiftCardPreviewHtml(c) {
  const deco = cardDecoFromRecord(c);
  const to = escapeHtml(c.toName || '珍重的朋友');
  const from = escapeHtml(c.fromName || '一位同學');
  const txt = escapeHtml(c.message || '願你一路晴好，後會有期。');
  const item = escapeHtml(c.itemName || '');
  const art = deco.art;
  const poem = Array.isArray(c.poemLines) ? c.poemLines.filter(Boolean) : [];
  const accent = deco.accent;

  let artBlock = '';
  if (item || art) {
    artBlock =
      `<div class="card-item-col shrink-0" style="flex:0 0 42%;">` +
      `<p class="card-item-label">離別之物</p>` +
      `<div class="card-art w-full" style="aspect-ratio:1/1;">` +
      (art
        ? `<img src="${art}" alt="${item}" crossorigin="anonymous" />`
        : '') +
      `</div>` +
      (item ? `<p class="card-item-name" style="color:${accent}">${item}</p>` : '') +
      `</div>`;
  }

  const poemHtml = poem.length
    ? `<div class="mt-2.5">${poem
        .map(
          (l) =>
            `<p class="display text-[19px] leading-[1.9] tracking-[.1em]">${escapeHtml(l)}</p>`,
        )
        .join('')}</div>`
    : '';

  return (
    `<div class="card-face rounded-2xl border border-[rgba(120,96,60,.28)] p-3.5" style="background:${deco.tint};">` +
    (art ? `<div class="card-bg" aria-hidden="true"><img src="${art}" alt="" crossorigin="anonymous" /></div>` : '<div class="card-bg" aria-hidden="true"></div>') +
    `<div class="card-in">` +
    `<div class="flex flex-wrap gap-3.5 items-start">` +
    artBlock +
    `<div class="text-panel flex-1 min-w-[170px] text-center">` +
    `<p class="text-[16px] tracking-[.3em] text-[#8a7a62]">贈</p>` +
    `<p class="display text-[22px] font-bold mt-0.5" style="color:${accent}">致　${to}</p>` +
    poemHtml +
    `</div></div>` +
    `<div class="text-panel mt-3.5 text-center">` +
    `<p class="text-[17px] tracking-widest text-[#8a7a62]">你的話</p>` +
    `<p class="display text-[21px] leading-relaxed mt-1">${txt}</p>` +
    `<p class="text-[18px] text-[#6d6152] mt-3">——　${from}</p>` +
    (item
      ? `<div class="flex flex-wrap items-center justify-center">` +
        `<span class="card-item-badge" style="color:${accent};border-color:${accent}33">離別之物 · ${item}</span>` +
        `</div>`
      : '') +
    `</div></div></div>`
  );
}

/** Prefer stored wall snapshot; rebuild compact from fields when missing or oversized preview. */
export function resolveGiftCardFaceHtml(c) {
  const snapshot = c.htmlSnapshot && String(c.htmlSnapshot).trim();
  if (snapshot) {
    const isCardFace = /class="card-face/.test(snapshot);
    const isWallCompact = /\bp-3\.5\b/.test(snapshot);
    if (isCardFace && !isWallCompact && (c.message || c.toName || c.itemName)) {
      return buildGiftCardPreviewHtml(c);
    }
    return snapshot;
  }
  return buildGiftCardPreviewHtml(c);
}