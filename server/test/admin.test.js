import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetLocalGiftStore, submitLocalGiftCard } from '../services/localGiftStore.js';
import { listAdminLessons } from '../services/adminLessons.js';
import { loadGiftCardsForExport } from '../services/giftExportLoad.js';
import { buildGiftCardsPrintHtml, buildGiftCardsWallJpegHtml } from '../services/giftPrint.js';
import { adminPasskey } from '../services/config.js';

describe('admin gift exports', () => {
  beforeEach(() => resetLocalGiftStore());

  it('lists lessons with gift counts from local store', async () => {
    const sessionId = 'ADMINTEST1';
    submitLocalGiftCard({
      sessionId,
      studentId: 'S01',
      displayId: 'S01',
      message: '珍重',
      itemName: '柳',
    });
    const lessons = await listAdminLessons();
    const row = lessons.find((l) => l.sessionId === sessionId);
    assert.ok(row);
    assert.equal(row.giftCardCount, 1);
  });

  it('loads cards and builds print html for admin export', async () => {
    const sessionId = 'ADMINTEST2';
    submitLocalGiftCard({
      sessionId,
      studentId: 'S02',
      displayId: 'S02',
      message: '再會',
      itemName: '酒',
      htmlSnapshot: '<div>卡</div>',
    });
    const loaded = await loadGiftCardsForExport(sessionId);
    assert.equal(loaded.cards.length, 1);
    assert.match(buildGiftCardsPrintHtml(sessionId, loaded.cards), /\.page/);
    assert.match(buildGiftCardsWallJpegHtml(sessionId, loaded.cards), /gift-wall-export/);
  });

  it('uses configured admin passkey default for local dev', () => {
    assert.equal(adminPasskey(), 'bubulovebb');
  });
});