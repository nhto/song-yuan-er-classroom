import { Router } from 'express';
import { requireClassroomAuth } from '../middleware/sessionAuth.js';
import { cloudflareProxyEnabled } from '../services/config.js';
import { proxyToWorker } from '../services/cloudflareProxy.js';
import {
  findLocalGiftCard,
  listLocalGiftCards,
  submitLocalGiftCard,
} from '../services/localGiftStore.js';

const router = Router({ mergeParams: true });

router.use(requireClassroomAuth);

router.get('/', async (req, res) => {
  const sessionId = req.params.sessionId;
  const { role, session, student } = req.classroom;
  if (session.id !== sessionId) {
    res.status(403).json({ error: 'session_mismatch' });
    return;
  }

  if (cloudflareProxyEnabled()) {
    const result = await proxyToWorker({
      path: `/api/sessions/${encodeURIComponent(sessionId)}/gift-cards`,
      method: 'GET',
      role,
      sessionId,
      studentId: student?.displayId || '',
      displayId: student?.displayId || '',
      timeoutMs: 15000,
    });
    res.status(result.status).json(result.data);
    return;
  }

  const giftCards =
    role === 'student'
      ? listLocalGiftCards(sessionId, { studentId: student.displayId })
      : listLocalGiftCards(sessionId);
  res.json({ giftCards });
});

router.post('/', async (req, res) => {
  const sessionId = req.params.sessionId;
  const { role, session, student } = req.classroom;
  if (role !== 'student' || !student) {
    res.status(403).json({ error: 'student_only' });
    return;
  }
  if (session.id !== sessionId) {
    res.status(403).json({ error: 'session_mismatch' });
    return;
  }

  const body = {
    toName: req.body?.toName,
    fromName: req.body?.fromName,
    message: req.body?.message,
    itemName: req.body?.itemName,
    artUrl: req.body?.artUrl,
    poemLines: req.body?.poemLines,
    htmlSnapshot: req.body?.htmlSnapshot,
  };

  if (cloudflareProxyEnabled()) {
    const result = await proxyToWorker({
      path: `/api/sessions/${encodeURIComponent(sessionId)}/gift-cards`,
      method: 'POST',
      role: 'student',
      sessionId,
      studentId: student.displayId,
      displayId: student.displayId,
      body,
      timeoutMs: 20000,
    });
    res.status(result.status).json(result.data);
    return;
  }

  // Local one-time submit (feature flag off)
  if (findLocalGiftCard(sessionId, student.displayId)) {
    res.status(409).json({ error: 'already_submitted' });
    return;
  }
  const result = submitLocalGiftCard({
    sessionId,
    studentId: student.displayId,
    displayId: student.displayId,
    ...body,
  });
  if (result.error) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json({ giftCard: result.giftCard });
});

export default router;
