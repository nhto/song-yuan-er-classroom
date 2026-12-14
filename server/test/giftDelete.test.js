import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  resetLocalGiftStore,
  submitLocalGiftCard,
  findLocalGiftCard,
  softDeleteLocalGiftCards,
  resolveLocalGiftCardsForPrint,
} from '../services/localGiftStore.js';
import {
  buildGiftCardCellHtml,
  buildGiftCardsPrintHtml,
  buildGiftCardsWallJpegHtml,
  buildGiftWallExportItemHtml,
  CARDS_PER_PRINT_PAGE,
} from '../services/giftPrint.js';

describe('gift card delete and print (P3)', () => {
  beforeEach(() => resetLocalGiftStore());

  it('soft-deletes and allows resubmit', () => {
    const r = submitLocalGiftCard({
      sessionId: 's1',
      studentId: '5A-1',
      displayId: '5A-1',
      message: '珍重',
      itemName: '柳',
    });
    const id = r.giftCard.id;
    const del = softDeleteLocalGiftCards('s1', [id]);
    assert.equal(del.displayIds[0], '5A-1');
    assert.equal(findLocalGiftCard('s1', '5A-1'), null);
    const again = submitLocalGiftCard({
      sessionId: 's1',
      studentId: '5A-1',
      displayId: '5A-1',
      message: '再寫一次',
      itemName: '酒',
    });
    assert.equal(again.status, 201);
  });

  it('builds print html with three cells per page', () => {
    for (let i = 1; i <= 5; i++) {
      submitLocalGiftCard({
        sessionId: 's2',
        studentId: `4A-${i}`,
        displayId: `4A-${i}`,
        message: `msg ${i}`,
        itemName: '柳',
        htmlSnapshot: `<p>card ${i}</p>`,
      });
    }
    const cards = resolveLocalGiftCardsForPrint('s2');
    const html = buildGiftCardsPrintHtml('s2', cards);
    assert.match(html, /chip-sel/);
    assert.match(html, /A4 landscape/);
    assert.match(html, /card 1/);
    assert.match(html, /grid/);
    assert.equal(CARDS_PER_PRINT_PAGE, 3);
    assert.equal((html.match(/class="page"/g) || []).length, 2);
    assert.match(html, /grid-template-columns: repeat\(3, 1fr\)/);
    const cell = buildGiftCardCellHtml(cards[0]);
    assert.match(cell, /gift-wall-export/);
    const fallback = buildGiftCardCellHtml({
      displayId: '1E-40',
      message: '珍重',
      toName: '朋友',
      fromName: '同學',
      itemName: '酒',
    });
    assert.match(fallback, /致　/);
    assert.match(fallback, /card-face/);
  });

  it('builds wall jpeg export html per card', () => {
    const cards = [
      {
        id: 'c1',
        displayId: '1E-40',
        htmlSnapshot: '<div class="card-face">snap</div>',
        submittedAt: '2026-12-14T09:13:00.000Z',
      },
    ];
    const html = buildGiftCardsWallJpegHtml('s3', cards);
    assert.match(html, /gift-wall-export/);
    assert.match(html, /card-face/);
    const item = buildGiftWallExportItemHtml(cards[0]);
    assert.match(item, /data-file-stem="1E-40"/);
    assert.match(item, /snap/);
  });
});