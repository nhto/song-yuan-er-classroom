import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLessonCode, validateLessonCode } from '../services/lessonCode.js';
import { createSession, getSession } from '../sessionStore.js';

describe('lesson code', () => {
  it('normalizes and validates codes', () => {
    assert.equal(normalizeLessonCode('  AbC12  '), 'abc12');
    assert.equal(validateLessonCode('abc').ok, false);
    assert.equal(validateLessonCode('ab12').ok, true);
    assert.equal(validateLessonCode('ab-1').error, 'lesson_code_format');
  });

  it('createSession uses custom lesson code as session id', () => {
    const req = { get: () => null, protocol: 'http', ip: '127.0.0.1' };
    const a = createSession(req, '5A', 'room5a1');
    assert.equal(a.error, undefined);
    assert.equal(a.sessionId, 'room5a1');
    assert.ok(getSession('room5a1'));
    const b = createSession(req, '5B', 'room5a1');
    assert.equal(b.error, 'lesson_code_taken');
  });
});