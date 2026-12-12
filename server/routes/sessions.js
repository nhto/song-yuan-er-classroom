import { Router } from 'express';
import {
  createSession,
  getSession,
  joinSession,
  serializeState,
} from '../sessionStore.js';
import giftCardsRouter from './giftCards.js';

const router = Router();

router.use('/:sessionId/gift-cards', giftCardsRouter);

router.post('/', (req, res) => {
  const created = createSession(req);
  res.status(201).json({
    sessionId: created.sessionId,
    teacherToken: created.teacherToken,
    joinUrl: created.joinUrl,
    joinPath: `/join/${created.sessionId}`,
  });
});

router.get('/:sessionId', (req, res) => {
  const session = getSession(req.params.sessionId);
  if (!session) {
    res.status(404).json({ error: 'session_not_found' });
    return;
  }
  res.json({
    sessionId: session.id,
    studentCount: session.students.size,
    state: serializeState(session.state),
  });
});

router.post('/:sessionId/join', (req, res) => {
  const { classLabel, studentNo } = req.body || {};
  const result = joinSession(req.params.sessionId, classLabel, studentNo);
  if (result.error === 'session_not_found') {
    res.status(404).json({ error: result.error });
    return;
  }
  if (result.error === 'invalid_fields') {
    res.status(400).json({ error: result.error, message: '請填寫班別與學號' });
    return;
  }
  if (result.error === 'duplicate_student') {
    res.status(409).json({ error: result.error, message: '此班別與學號已入班' });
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