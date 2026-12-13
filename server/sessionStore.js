import crypto from 'node:crypto';

/** @typedef {{ panel: number, visited: number[] }} SessionState */

const sessions = new Map();
const teacherTokens = new Map();
const studentTokens = new Map();

function defaultInteractionGates() {
  return {
    ask: true,
    quiz: true,
    match: true,
    gift_card: true,
  };
}

function defaultState() {
  return {
    panel: 0,
    visited: [0],
    interactionGates: defaultInteractionGates(),
    askReleased: false,
    imgStep: 1,
    quizStage: false,
  };
}

function publicBaseUrl(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  const host = req.get('x-forwarded-host') || req.get('host');
  return `${proto}://${host}`;
}

export function createSession(req, classLabel) {
  const cls = String(classLabel || '').trim();
  if (!cls) return { error: 'class_label_required' };

  const sessionId = crypto.randomBytes(4).toString('hex');
  const teacherToken = crypto.randomBytes(24).toString('hex');
  const session = {
    id: sessionId,
    classLabel: cls,
    createdAt: Date.now(),
    state: defaultState(),
    students: new Map(),
    responses: [],
    scores: new Map(),
    /** @type {Map<string, Set<string>>} responseId → studentKeys who liked */
    wallLikes: new Map(),
  };
  sessions.set(sessionId, session);
  teacherTokens.set(teacherToken, sessionId);
  const joinUrl = `${publicBaseUrl(req)}/join/${sessionId}`;
  return { sessionId, teacherToken, joinUrl, classLabel: cls };
}

export function getSession(sessionId) {
  return sessions.get(sessionId) || null;
}

export function getSessionByTeacherToken(token) {
  const sessionId = teacherTokens.get(token);
  if (!sessionId) return null;
  return sessions.get(sessionId) || null;
}

export function resolveToken(token) {
  if (!token) return null;
  const teacherSessionId = teacherTokens.get(token);
  if (teacherSessionId) {
    const session = sessions.get(teacherSessionId);
    if (!session) return null;
    return { role: 'teacher', session };
  }
  const studentMeta = studentTokens.get(token);
  if (studentMeta) {
    const session = sessions.get(studentMeta.sessionId);
    if (!session) return null;
    const student = session.students.get(studentMeta.studentKey);
    if (!student) return null;
    return { role: 'student', session, student };
  }
  return null;
}

export function joinSession(sessionId, studentNo) {
  const session = sessions.get(sessionId);
  if (!session) return { error: 'session_not_found' };
  const cls = String(session.classLabel || '').trim();
  const no = String(studentNo || '').trim();
  if (!cls) return { error: 'class_label_not_set' };
  if (!no) return { error: 'invalid_fields' };
  const studentKey = `${cls}\t${no}`;
  if (session.students.has(studentKey)) {
    return { error: 'duplicate_student' };
  }
  const studentToken = crypto.randomBytes(24).toString('hex');
  const displayId = `${cls}-${no}`;
  const student = {
    studentKey,
    classLabel: cls,
    studentNo: no,
    displayId,
    token: studentToken,
    joinedAt: Date.now(),
  };
  session.students.set(studentKey, student);
  studentTokens.set(studentToken, { sessionId, studentKey });
  return {
    studentToken,
    displayId,
    state: serializeState(session.state),
  };
}

export function patchSessionState(session, patch) {
  if (typeof patch.panel === 'number') {
    const p = Math.max(0, Math.min(7, patch.panel));
    session.state.panel = p;
    if (!session.state.visited.includes(p)) {
      session.state.visited.push(p);
    }
  }
  if (patch.interactionGates && typeof patch.interactionGates === 'object') {
    const gates = session.state.interactionGates || defaultInteractionGates();
    for (const [key, val] of Object.entries(patch.interactionGates)) {
      if (key in gates && typeof val === 'boolean') {
        gates[key] = val;
      }
    }
    session.state.interactionGates = gates;
  }
  if (typeof patch.askReleased === 'boolean') {
    session.state.askReleased = patch.askReleased;
  }
  if (typeof patch.imgStep === 'number') {
    session.state.imgStep = Math.max(1, Math.min(4, Math.floor(patch.imgStep)));
  }
  if (typeof patch.quizStage === 'boolean') {
    session.state.quizStage = patch.quizStage;
  }
  return session.state;
}

export function serializeState(state) {
  return {
    panel: state.panel,
    visited: [...state.visited],
    interactionGates: {
      ...defaultInteractionGates(),
      ...(state.interactionGates || {}),
    },
    askReleased: !!state.askReleased,
    imgStep: typeof state.imgStep === 'number' ? state.imgStep : 1,
    quizStage: !!state.quizStage,
  };
}

export function addStudentResponse(session, student, body) {
  if (!body || typeof body !== 'object') return { error: 'invalid_body' };
  const type = body.type;
  const allowed = ['ask', 'quiz', 'match', 'gift_card'];
  if (!allowed.includes(type)) return { error: 'invalid_type' };
  const panel =
    typeof body.panel === 'number'
      ? Math.max(0, Math.min(7, body.panel))
      : session.state.panel;
  const gates = session.state.interactionGates || defaultInteractionGates();
  if (!gates[type]) return { error: 'interaction_closed' };
  if (type === 'ask' && !session.state.askReleased) return { error: 'ask_not_released' };

  const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};

  if (type === 'gift_card') {
    const dup = session.responses.some(
      (r) => r.type === 'gift_card' && r.studentKey === student.studentKey,
    );
    if (dup) return { error: 'already_submitted' };
  }

  const response = {
    id: crypto.randomBytes(8).toString('hex'),
    sessionId: session.id,
    classLabel: student.classLabel,
    studentNo: student.studentNo,
    displayId: student.displayId,
    studentKey: student.studentKey,
    panel,
    type,
    payload,
    createdAt: new Date().toISOString(),
  };
  session.responses.push(response);
  return { response };
}

export function listResponses(session) {
  return [...session.responses];
}

/** Responses that appear on the class sharing wall (想一想 + 贈言卡). */
export function listWallResponses(session) {
  return session.responses.filter((r) => r.type === 'ask' || r.type === 'gift_card');
}

function wallLikeSet(session, responseId) {
  if (!session.wallLikes) session.wallLikes = new Map();
  let set = session.wallLikes.get(responseId);
  if (!set) {
    set = new Set();
    session.wallLikes.set(responseId, set);
  }
  return set;
}

export function wallLikeCount(session, responseId) {
  return wallLikeSet(session, responseId).size;
}

/**
 * @param {ReturnType<typeof listResponses>[number]} response
 * @param {string | null | undefined} viewerStudentKey
 */
export function withWallLikeMeta(session, response, viewerStudentKey) {
  const likes = wallLikeSet(session, response.id);
  return {
    ...response,
    likeCount: likes.size,
    likedByMe: viewerStudentKey ? likes.has(viewerStudentKey) : false,
  };
}

export function listWallResponsesWithLikes(session, viewerStudentKey) {
  return listWallResponses(session).map((r) => withWallLikeMeta(session, r, viewerStudentKey));
}

export function toggleWallResponseLike(session, student, responseId) {
  const id = String(responseId || '').trim();
  if (!id) return { error: 'invalid_response' };
  const target = session.responses.find((r) => r.id === id);
  if (!target) return { error: 'not_found' };
  if (target.type !== 'ask' && target.type !== 'gift_card') return { error: 'not_likeable' };
  if (target.studentKey === student.studentKey) return { error: 'cannot_like_own' };

  const likes = wallLikeSet(session, id);
  let likedByMe;
  if (likes.has(student.studentKey)) {
    likes.delete(student.studentKey);
    likedByMe = false;
  } else {
    likes.add(student.studentKey);
    likedByMe = true;
  }
  return {
    responseId: id,
    likeCount: likes.size,
    likedByMe,
    actorDisplayId: student.displayId,
  };
}

export function addStudentScore(session, studentKey, delta) {
  if (!session.scores) session.scores = new Map();
  const next = Math.max(0, (session.scores.get(studentKey) || 0) + delta);
  session.scores.set(studentKey, next);
  return next;
}

export function serializeScores(session) {
  const byStudent = {};
  for (const [key, total] of session.scores || []) {
    byStudent[key] = total;
  }
  return { byStudent, students: session.students.size };
}

export function getStudentScoreSnapshot(session, studentKey) {
  const total = session.scores?.get(studentKey) || 0;
  const student = session.students.get(studentKey);
  return {
    total,
    displayId: student?.displayId || '',
  };
}

export function buildSessionReport(session) {
  const students = [...session.students.values()].map((s) => ({
    displayId: s.displayId,
    classLabel: s.classLabel,
    studentNo: s.studentNo,
    score: session.scores?.get(s.studentKey) || 0,
    joinedAt: s.joinedAt,
  }));
  const responsesByType = { ask: 0, quiz: 0, match: 0, gift_card: 0 };
  for (const r of session.responses) {
    if (r.type in responsesByType) responsesByType[r.type] += 1;
  }
  return {
    sessionId: session.id,
    createdAt: session.createdAt,
    studentCount: session.students.size,
    responseCount: session.responses.length,
    responsesByType,
    students: students.sort((a, b) => a.displayId.localeCompare(b.displayId, 'zh-Hant')),
    panel: session.state.panel,
    visited: [...session.state.visited],
  };
}