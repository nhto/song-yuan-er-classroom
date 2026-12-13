import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  resetLocalGiftStore,
  submitLocalGiftCard,
  findLocalGiftCard,
  softDeleteLocalGiftCards,
  resolveLocalGiftCardsForPrint,
} from '../services/localGiftStore.js';
import { buildGiftCardCellHtml, buildGiftCardsPrintHtml } from '../services/giftPrint.js';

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

  it('builds print html with four cells per page', () => {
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
    assert.match(html, /致　/);
    assert.match(html, /msg 1/);
    assert.match(html, /grid/);
    assert.equal((html.match(/class="page"/g) || []).length, 2);
    const cell = buildGiftCardCellHtml(cards[0]);
    assert.match(cell, /card-face/);
  });
});