import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession,
  joinSession,
  addStudentScore,
  buildSessionReport,
  getSession,
  listWallResponses,
  addStudentResponse,
  toggleWallResponseLike,
} from '../sessionStore.js';

const fakeReq = {
  get: (h) => (h === 'host' ? 'localhost:3001' : ''),
  protocol: 'http',
};

describe('session report (P4)', () => {
  it('aggregates students and scores', () => {
    const { sessionId } = createSession(fakeReq, '5A');
    joinSession(sessionId, '1');
    joinSession(sessionId, '2');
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

  it('listWallResponses keeps only ask and gift_card', () => {
    const { sessionId } = createSession(fakeReq, '4A');
    const joined = joinSession(sessionId, '1');
    const s = getSession(sessionId);
    assert.ok(s && joined.studentToken);
    const student = s.students.get('4A\t1');
    s.state.askReleased = true;
    addStudentResponse(s, student, { type: 'ask', panel: 0, payload: { moodText: '開心' } });
    addStudentResponse(s, student, { type: 'quiz', panel: 3, payload: { correct: true } });
    const wall = listWallResponses(s);
    assert.equal(wall.length, 1);
    assert.equal(wall[0].type, 'ask');
  });

  it('toggleWallResponseLike toggles likes from other students only', () => {
    const { sessionId } = createSession(fakeReq, '4A');
    joinSession(sessionId, '1');
    joinSession(sessionId, '2');
    const s = getSession(sessionId);
    const a = s.students.get('4A\t1');
    const b = s.students.get('4A\t2');
    s.state.askReleased = true;
    const { response } = addStudentResponse(s, a, { type: 'ask', panel: 0, payload: { moodText: '開心' } });
    assert.ok(response);
    const bad = toggleWallResponseLike(s, a, response.id);
    assert.equal(bad.error, 'cannot_like_own');
    const good = toggleWallResponseLike(s, b, response.id);
    assert.equal(good.likeCount, 1);
    assert.equal(good.likedByMe, true);
    const again = toggleWallResponseLike(s, b, response.id);
    assert.equal(again.likeCount, 0);
    assert.equal(again.likedByMe, false);
  });
});