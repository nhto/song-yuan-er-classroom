import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  resetLocalGiftStore,
  submitLocalGiftCard,
  findLocalGiftCard,
  listLocalGiftCards,
  checkLocalQuota,
  bumpLocalGeneration,
} from '../services/localGiftStore.js';
import { filterSensitive } from '../../workers/classroom-api/src/sensitive.js';

describe('one-time gift card submit (local mirror)', () => {
  beforeEach(() => {
    resetLocalGiftStore();
  });

  it('accepts the first submit', () => {
    const r = submitLocalGiftCard({
      sessionId: 'abc',
      studentId: '5A-12',
      displayId: '5A-12',
      toName: '元二',
      fromName: '王維',
      message: '願你一路平安',
      itemName: '柳枝',
      artUrl: 'data:image/svg+xml,x',
      poemLines: ['渭城朝雨浥輕塵', '客舍青青柳色新', '勸君更盡一杯酒', '西出陽關無故人'],
    });
    assert.equal(r.status, 201);
    assert.ok(r.giftCard.id);
    assert.equal(findLocalGiftCard('abc', '5A-12').message, '願你一路平安');
  });

  it('rejects a second submit for the same student', () => {
    const body = {
      sessionId: 'abc',
      studentId: '5A-12',
      displayId: '5A-12',
      message: '願你前程似錦',
      itemName: '酒',
    };
    assert.equal(submitLocalGiftCard(body).status, 201);
    const again = submitLocalGiftCard(body);
    assert.equal(again.status, 409);
    assert.equal(again.error, 'already_submitted');
  });

  it('lists only active cards for a session', () => {
    submitLocalGiftCard({
      sessionId: 's1',
      studentId: '4A-01',
      displayId: '4A-01',
      message: '珍重',
      itemName: '柳',
    });
    submitLocalGiftCard({
      sessionId: 's1',
      studentId: '4A-02',
      displayId: '4A-02',
      message: '平安',
      itemName: '酒',
    });
    assert.equal(listLocalGiftCards('s1').length, 2);
    assert.equal(listLocalGiftCards('s1', { studentId: '4A-01' }).length, 1);
  });

  it('blocks sensitive gift text', () => {
    const r = submitLocalGiftCard({
      sessionId: 's1',
      studentId: '4A-03',
      displayId: '4A-03',
      message: '涉及毒品的不當內容',
      itemName: '柳',
    });
    assert.equal(r.status, 400);
    assert.equal(r.error, 'sensitive_content');
  });
});

describe('local quota mirror', () => {
  beforeEach(() => resetLocalGiftStore());

  it('returns 429 semantics after illustration limit', () => {
    const sid = 'sess';
    const stu = '5A-12';
    assert.equal(checkLocalQuota(sid, stu, 'illustration').ok, true);
    bumpLocalGeneration(sid, stu, 'illustration');
    bumpLocalGeneration(sid, stu, 'illustration');
    const q = checkLocalQuota(sid, stu, 'illustration');
    assert.equal(q.ok, false);
    assert.equal(q.error, 'quota_exceeded');
  });
});

describe('sensitive filter', () => {
  it('allows ordinary farewell text', () => {
    assert.equal(filterSensitive('願你一路平安').ok, true);
  });
});
