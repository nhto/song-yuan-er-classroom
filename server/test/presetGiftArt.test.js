import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  PRESET_GIFT_ART_ITEMS,
  PRESET_GIFT_ART_DIR,
  PRESET_GIFT_ART_BASE,
  findPresetArt100,
  searchPresetArt100,
  expandPresetArtKeys,
} from '../services/presetGiftArt.js';

describe('preset gift art (100 + 40 cartoon)', () => {
  it('loads 140 unique catalog names from manifest', () => {
    assert.equal(PRESET_GIFT_ART_ITEMS.length, 140);
    const names = PRESET_GIFT_ART_ITEMS.map((i) => i.name);
    assert.equal(new Set(names).size, 140);
  });

  it('ships every webp next to legacy assets', () => {
    for (const item of PRESET_GIFT_ART_ITEMS) {
      const file = path.join(PRESET_GIFT_ART_DIR, item.filename);
      assert.equal(existsSync(file), true, `missing ${item.filename}`);
    }
  });

  it('exact-match trims whitespace and maps to public URL', () => {
    const hit = findPresetArt100('  手寫信  ');
    assert.ok(hit);
    assert.equal(hit.name, '手寫信');
    assert.equal(hit.filename, '01-handwritten-letter.webp');
    assert.equal(hit.url, `${PRESET_GIFT_ART_BASE}01-handwritten-letter.webp`);
  });

  it('includes unique art for 車票 / 機票 / 行李箱', () => {
    assert.equal(findPresetArt100('車票')?.filename, '88-train-ticket.webp');
    assert.equal(findPresetArt100('機票')?.filename, '89-plane-ticket.webp');
    assert.equal(findPresetArt100('行李箱')?.filename, '87-suitcase.webp');
  });

  it('does not exact-match classroom aliases outside the catalog names', () => {
    assert.equal(findPresetArt100('柳'), null);
    assert.equal(findPresetArt100('柳枝'), null);
    assert.equal(findPresetArt100('酒'), null);
    assert.equal(findPresetArt100('長亭'), null);
    assert.equal(findPresetArt100('相片'), null);
    assert.equal(findPresetArt100('照片'), null);
    assert.equal(findPresetArt100('火車票'), null);
    assert.equal(findPresetArt100('登機牌'), null);
    assert.equal(findPresetArt100('行囊'), null);
    assert.equal(findPresetArt100('箱子'), null);
  });

  it('matches 圍巾 exactly when listed', () => {
    assert.equal(findPresetArt100('圍巾')?.filename, '67-scarf.webp');
  });

  it('returns null for unknown custom names (random classroom default path)', () => {
    assert.equal(findPresetArt100('一塊發光的石頭'), null);
    assert.equal(findPresetArt100(''), null);
    assert.equal(findPresetArt100('   '), null);
  });

  it('fuzzy-search maps phrases to preset art', () => {
    assert.equal(searchPresetArt100('一封手寫信')?.name, '手寫信');
    assert.equal(searchPresetArt100('火車票')?.filename, '88-train-ticket.webp');
    assert.equal(searchPresetArt100('圍巾')?.filename, '67-scarf.webp');
  });

  it('search returns null when nothing fits', () => {
    assert.equal(searchPresetArt100('一塊發光的石頭'), null);
  });

  it('matches cartoon/IP names and listed aliases', () => {
    assert.equal(findPresetArt100('Hello Kitty')?.filename, 'cartoon/01-hello-kitty.webp');
    assert.equal(findPresetArt100('hello kitty')?.filename, 'cartoon/01-hello-kitty.webp');
    assert.equal(findPresetArt100('美樂蒂')?.filename, 'cartoon/02-my-melody.webp');
    assert.equal(findPresetArt100('大耳狗（玉桂狗）')?.filename, 'cartoon/04-cinnamoroll.webp');
    assert.equal(findPresetArt100('大耳狗')?.filename, 'cartoon/04-cinnamoroll.webp');
    assert.equal(findPresetArt100('玉桂狗')?.filename, 'cartoon/04-cinnamoroll.webp');
    assert.equal(findPresetArt100('Cinnamoroll')?.filename, 'cartoon/04-cinnamoroll.webp');
    assert.equal(findPresetArt100('cinnamoroll')?.filename, 'cartoon/04-cinnamoroll.webp');
    assert.equal(findPresetArt100('糖果/糖')?.filename, 'cartoon/17-candy.webp');
    assert.equal(findPresetArt100('糖果')?.filename, 'cartoon/17-candy.webp');
    assert.equal(findPresetArt100('糖')?.filename, 'cartoon/17-candy.webp');
    assert.equal(findPresetArt100('水豚君/卡皮巴拉')?.filename, 'cartoon/32-capybara.webp');
    assert.equal(findPresetArt100('水豚君')?.filename, 'cartoon/32-capybara.webp');
    assert.equal(findPresetArt100('卡皮巴拉')?.filename, 'cartoon/32-capybara.webp');
    assert.equal(findPresetArt100('吉伊卡哇')?.filename, 'cartoon/31-chiikawa.webp');
    assert.equal(findPresetArt100('Chiikawa')?.filename, 'cartoon/31-chiikawa.webp');
    assert.equal(findPresetArt100('皮卡丘')?.url, `${PRESET_GIFT_ART_BASE}cartoon/11-pikachu.webp`);
  });

  it('keeps existing 100 over cartoon when names collide', () => {
    // 分過的糖果 stays on farewell-100; bare 糖 / 糖果 use cartoon candy
    assert.equal(findPresetArt100('分過的糖果')?.filename, '77-shared-candies.webp');
    assert.equal(findPresetArt100('糖葫蘆')?.filename, '81-tanghulu.webp');
    assert.notEqual(findPresetArt100('糖')?.filename, '77-shared-candies.webp');
    assert.equal(findPresetArt100('糖')?.filename, 'cartoon/17-candy.webp');
  });

  it('expandPresetArtKeys parses slash and parentheses', () => {
    assert.deepEqual(
      expandPresetArtKeys({ name: '糖果/糖', english: 'candy' }),
      ['糖果/糖', '糖果', '糖', 'candy'],
    );
    assert.deepEqual(
      expandPresetArtKeys({ name: '大耳狗（玉桂狗）', english: 'Cinnamoroll' }),
      ['大耳狗（玉桂狗）', '大耳狗', '玉桂狗', 'Cinnamoroll'],
    );
  });
});
