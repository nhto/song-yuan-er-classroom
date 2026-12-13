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

  it('builds print html with one card per page using snapshots', () => {
    for (let i = 1; i <= 5; i++) {
      submitLocalGiftCard({
        sessionId: 's2',
        studentId: `4A-${i}`,
        displayId: `4A-${i}`,
        message: `msg ${i}`,
        itemName: '柳',
        toName: `友${i}`,
        fromName: `生${i}`,
        htmlSnapshot: `<div class="card-face"><p class="display">snap ${i}</p></div>`,
      });
    }
    const cards = resolveLocalGiftCardsForPrint('s2');
    const html = buildGiftCardsPrintHtml('s2', cards);
    assert.match(html, /snap 1/);
    assert.match(html, /card-wrap/);
    assert.equal((html.match(/class="page"/g) || []).length, 5);
    const cell = buildGiftCardCellHtml(cards[0]);
    assert.match(cell, /card-face/);
    assert.match(cell, /snap 1/);
  });

  it('falls back to field rebuild when snapshot missing', () => {
    const cell = buildGiftCardCellHtml({
      displayId: '4A-9',
      toName: '元二',
      fromName: '王維',
      message: '願你一路晴好',
      itemName: '柳',
      poemLines: ['渭城朝雨裛輕塵', '客舍青青柳色新'],
      artUrl: 'https://example.com/art.jpg',
    });
    assert.match(cell, /致　元二/);
    assert.match(cell, /願你一路晴好/);
    assert.match(cell, /渭城朝雨裛輕塵/);
    assert.match(cell, /card-art/);
  });
});