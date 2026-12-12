import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parsePolishModelContent } from '../services/polishService.js';

describe('polish parse', () => {
  it('extracts JSON out and tips', () => {
    const r = parsePolishModelContent('{"out":"願你前路珍重。","tips":["補上祝福"]}', 'x');
    assert.equal(r.out, '願你前路珍重。');
    assert.deepEqual(r.tips, ['補上祝福']);
  });

  it('falls back to Chinese prose line', () => {
    const r = parsePolishModelContent('願你學業進步，天天開心。', 'good luck');
    assert.equal(r.out, '願你學業進步，天天開心。');
  });
});