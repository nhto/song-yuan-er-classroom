import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession,
  joinSession,
  addStudentScore,
  buildSessionReport,
  getSession,
} from '../sessionStore.js';

const fakeReq = {
  get: (h) => (h === 'host' ? 'localhost:3001' : ''),
  protocol: 'http',
};

describe('session report (P4)', () => {
  it('aggregates students and scores', () => {
    const { sessionId } = createSession(fakeReq);
    joinSession(sessionId, '5A', '1');
    joinSession(sessionId, '5A', '2');
    const s = getSession(sessionId);
    assert.ok(s);
    addStudentScore(s, '5A\t1', 3);
    addStudentScore(s, '5A\t2', 5);
    const report = buildSessionReport(s);
    assert.equal(report.studentCount, 2);
    assert.equal(report.students.length, 2);
    const one = report.students.find((x) => x.displayId === '5A-1');
    assert.equal(one?.score, 3);
  });
});