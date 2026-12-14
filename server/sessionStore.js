import crypto from 'node:crypto';
import { validateLessonCode } from './services/lessonCode.js';
import { logSessionCreation } from './services/sessionCreationLog.js';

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

function defaultAnalysisUi() {
  return {
    teachOpen: [],
    moodOpen: [],
    cupStep: 0,
    structOpen: [],
  };
}

function defaultStructureMapUi() {
  return {
    mapOpen: [],
    mapLeaves: [],
    mapSel: null,
  };
}

function normalizeIndexList(arr, maxExclusive) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  const seen = new Set();
  for (const v of arr) {
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const i = Math.floor(v);
    if (i < 0 || i >= maxExclusive || seen.has(i)) continue;
    seen.add(i);
    out.push(i);
  }
  return out;
}

function normalizeStructureMapUi(ui) {
  const base = defaultStructureMapUi();
  if (!ui || typeof ui !== 'object') return base;
  let mapSel = base.mapSel;
  if (ui.mapSel === null) mapSel = null;
  else if (typeof ui.mapSel === 'number' && Number.isFinite(ui.mapSel)) {
    const i = Math.floor(ui.mapSel);
    mapSel = i >= 0 && i < 4 ? i : null;
  }
  return {
    mapOpen: normalizeIndexList(ui.mapOpen, 4),
    mapLeaves: normalizeIndexList(ui.mapLeaves, 4),
    mapSel,
  };
}

function normalizeStringList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((k) => typeof k === 'string' && k.length > 0);
}

function normalizeAnalysisUi(ui) {
  const base = defaultAnalysisUi();
  if (!ui || typeof ui !== 'object') return base;
  return {
    teachOpen: normalizeStringList(ui.teachOpen),
    moodOpen: normalizeStringList(ui.moodOpen),
    cupStep:
      typeof ui.cupStep === 'number'
        ? Math.max(0, Math.min(4, Math.floor(ui.cupStep)))
        : base.cupStep,
    structOpen: normalizeStringList(ui.structOpen),
  };
}

function defaultState() {
  return {
    panel: 0,
    visited: [0],
    interactionGates: defaultInteractionGates(),
    askReleased: false,
    imgStep: 1,
    analysisUi: defaultAnalysisUi(),
    structureMapUi: defaultStructureMapUi(),
    quizStage: false,
  };
}

function publicBaseUrl(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/$/, '');
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  const host = req.get('x-forwarded-host') || req.get('host');
  return `${proto}://${host}`;
}

function randomSessionId() {
  let id = crypto.randomBytes(4).toString('hex');
  while (sessions.has(id)) id = crypto.randomBytes(4).toString('hex');
  return id;
}

export function createSession(req, classLabel, lessonCodeRaw) {
  const cls = String(classLabel || '').trim();
  if (!cls) return { error: 'class_label_required' };

  let sessionId;
  const hasCustomCode =
    lessonCodeRaw !== undefined && lessonCodeRaw !== null && String(lessonCodeRaw).trim() !== '';
  if (hasCustomCode) {
    const checked = validateLessonCode(lessonCodeRaw);
    if (!checked.ok) return { error: checked.error };
    if (sessions.has(checked.code)) return { error: 'lesson_code_taken' };
    sessionId = checked.code;
  } else {
    sessionId = randomSessionId();
  }

  const teacherToken = crypto.randomBytes(24).toString('hex');
  const createdAt = Date.now();
  const session = {
    id: sessionId,
    classLabel: cls,
    createdAt,
    ended: false,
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

  logSessionCreation({
    sessionId,
    classLabel: cls,
    createdAt,
    joinUrl,
    lessonCodeCustom: hasCustomCode,
    clientIp: req?.ip || req?.socket?.remoteAddress || null,
    userAgent: typeof req?.get === 'function' ? req.get('user-agent') || null : null,
  });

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

export function endLesson(session) {
  if (!session || session.ended) return { error: 'already_ended' };
  session.ended = true;
  for (const student of session.students.values()) {
    studentTokens.delete(student.token);
  }
  return { ok: true };
}

export function joinSession(sessionId, studentNo) {
  const session = sessions.get(sessionId);
  if (!session) return { error: 'session_not_found' };
  if (session.ended) return { error: 'session_ended' };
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
  if (patch.analysisUi && typeof patch.analysisUi === 'object') {
    const cur = normalizeAnalysisUi(session.state.analysisUi);
    const p = patch.analysisUi;
    if (Array.isArray(p.teachOpen)) cur.teachOpen = normalizeStringList(p.teachOpen);
    if (Array.isArray(p.moodOpen)) cur.moodOpen = normalizeStringList(p.moodOpen);
    if (typeof p.cupStep === 'number') {
      cur.cupStep = Math.max(0, Math.min(4, Math.floor(p.cupStep)));
    }
    if (Array.isArray(p.structOpen)) cur.structOpen = normalizeStringList(p.structOpen);
    session.state.analysisUi = cur;
  }
  if (patch.structureMapUi && typeof patch.structureMapUi === 'object') {
    const cur = normalizeStructureMapUi(session.state.structureMapUi);
    const p = patch.structureMapUi;
    if (Array.isArray(p.mapOpen)) cur.mapOpen = normalizeIndexList(p.mapOpen, 4);
    if (Array.isArray(p.mapLeaves)) cur.mapLeaves = normalizeIndexList(p.mapLeaves, 4);
    if (p.mapSel === null) cur.mapSel = null;
    else if (typeof p.mapSel === 'number' && Number.isFinite(p.mapSel)) {
      const i = Math.floor(p.mapSel);
      cur.mapSel = i >= 0 && i < 4 ? i : null;
    }
    session.state.structureMapUi = cur;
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
    analysisUi: normalizeAnalysisUi(state.analysisUi),
    structureMapUi: normalizeStructureMapUi(state.structureMapUi),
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