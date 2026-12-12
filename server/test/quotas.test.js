import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkQuota, nextCount, DEFAULT_LIMITS } from '../../workers/classroom-api/src/quotas.js';

describe('AI generation quotas', () => {
  it('allows illustration under limit of 2', () => {
    assert.equal(checkQuota('illustration', 0).ok, true);
    assert.equal(checkQuota('illustration', 1).remaining, 1);
    assert.equal(checkQuota('illustration', 2).ok, false);
    assert.equal(checkQuota('illustration', 2).error, 'quota_exceeded');
  });

  it('allows quatrain under limit of 3', () => {
    assert.equal(checkQuota('quatrain', 2).ok, true);
    assert.equal(checkQuota('quatrain', 3).ok, false);
  });

  it('respects custom limits', () => {
    const r = checkQuota('illustration', 1, { illustration: 1, quatrain: 3 });
    assert.equal(r.ok, false);
  });

  it('increments count', () => {
    assert.equal(nextCount(0), 1);
    assert.equal(nextCount(undefined), 1);
    assert.equal(nextCount(2), 3);
  });

  it('exposes default limits from plan', () => {
    assert.equal(DEFAULT_LIMITS.illustration, 2);
    assert.equal(DEFAULT_LIMITS.quatrain, 3);
  });
});
