import { Router } from 'express';
import {
  buildSessionReport,
  createSession,
  getSession,
  joinSession,
  serializeState,
} from '../sessionStore.js';
import { requireClassroomAuth, requireTeacher } from '../middleware/sessionAuth.js';
import giftCardsRouter from './giftCards.js';
import { listLocalGiftCards } from '../services/localGiftStore.js';
import { cloudflareGiftStoreEnabled } from '../services/config.js';
import { proxyToWorker } from '../services/cloudflareProxy.js';
import { LESSON_CODE_ERROR_MESSAGES } from '../services/lessonCode.js';

const router = Router();

router.use('/:sessionId/gift-cards', giftCardsRouter);

router.post('/', (req, res) => {
  const classLabel = String(req.body?.classLabel || '').trim();
  const lessonCode = req.body?.lessonCode;
  const created = createSession(req, classLabel, lessonCode);
  if (created.error === 'class_label_required') {
    res.status(400).json({ error: created.error, message: '請設定班別（例如 5A）' });
    return;
  }
  if (created.error && LESSON_CODE_ERROR_MESSAGES[created.error]) {
    res.status(created.error === 'lesson_code_taken' ? 409 : 400).json({
      error: created.error,
      message: LESSON_CODE_ERROR_MESSAGES[created.error],
    });
    return;
  }
  res.status(201).json({
    sessionId: created.sessionId,
    teacherToken: created.teacherToken,
    classLabel: created.classLabel,
    joinUrl: created.joinUrl,
    joinPath: `/join/${created.sessionId}`,
  });
});

router.get('/auth/me', requireClassroomAuth, (req, res) => {
  const { session, role, student } = req.classroom;
  res.json({
    sessionId: session.id,
    classLabel: session.classLabel || '',
    role,
    displayId: student?.displayId ?? null,
    studentCount: session.students.size,
  });
});

router.get('/:sessionId/report', requireClassroomAuth, requireTeacher, async (req, res) => {
  const session = getSession(req.params.sessionId);
  if (!session) {
    res.status(404).json({ error: 'session_not_found' });
    return;
  }
  if (req.classroom.session.id !== session.id) {
    res.status(403).json({ error: 'session_mismatch' });
    return;
  }
  const report = buildSessionReport(session);
  let giftCardCount = 0;
  if (cloudflareGiftStoreEnabled()) {
    const list = await proxyToWorker({
      path: `/api/sessions/${encodeURIComponent(session.id)}/gift-cards`,
      method: 'GET',
      role: 'teacher',
      sessionId: session.id,
      timeoutMs: 10000,
    });
    giftCardCount = list.data?.giftCards?.length || 0;
  } else {
    giftCardCount = listLocalGiftCards(session.id).length;
  }
  res.json({ ...report, giftCardCount });
});

router.get('/:sessionId', (req, res) => {
  const session = getSession(req.params.sessionId);
  if (!session) {
    res.status(404).json({ error: 'session_not_found' });
    return;
  }
  res.json({
    sessionId: session.id,
    classLabel: session.classLabel || '',
    studentCount: session.students.size,
    state: serializeState(session.state),
  });
});

router.post('/:sessionId/join', (req, res) => {
  const { studentNo } = req.body || {};
  const result = joinSession(req.params.sessionId, studentNo);
  if (result.error === 'session_not_found') {
    res.status(404).json({ error: result.error });
    return;
  }
  if (result.error === 'class_label_not_set') {
    res.status(500).json({ error: result.error, message: '課堂未設定班別' });
    return;
  }
  if (result.error === 'invalid_fields') {
    res.status(400).json({ error: result.error, message: '請填寫學號' });
    return;
  }
  if (result.error === 'duplicate_student') {
    res.status(409).json({ error: result.error, message: '此學號已入班' });
    return;
  }
  res.status(201).json({
    studentToken: result.studentToken,
    displayId: result.displayId,
    sessionId: req.params.sessionId,
    state: result.state,
  });
});

export default router;