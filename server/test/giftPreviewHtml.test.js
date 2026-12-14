import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildGiftCardPreviewHtml, resolveGiftCardFaceHtml } from '../services/giftCardPreviewHtml.js';

describe('gift card preview HTML', () => {
  it('builds preview layout with item deco', () => {
    const html = buildGiftCardPreviewHtml({
      toName: 'bb',
      fromName: 'bubu',
      message: '祝你好運',
      itemName: '行李箱',
      artUrl: 'https://example.com/suitcase.jpg',
      poemLines: ['一封短信寄知音', '行李裝好出了門', '這些年來多謝你', '願你平安事事順'],
    });
    assert.match(html, /p-3\.5/);
    assert.match(html, /text-\[21px\]/);
    assert.match(html, /text-\[22px\]/);
    assert.match(html, /#8a5a2b/);
    assert.match(html, /致　bb/);
  });

  it('upgrades legacy compact snapshots on resolve', () => {
    const legacy = '<div class="card-face p-5">oversized preview</div>';
    const html = resolveGiftCardFaceHtml({
      htmlSnapshot: legacy,
      toName: 'x',
      message: 'hello',
      itemName: '酒',
      poemLines: [],
    });
    assert.match(html, /p-3\.5/);
    assert.doesNotMatch(html, /oversized/);
  });
});