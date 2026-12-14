import { Router } from 'express';
import { requireClassroomAuth, requireTeacher } from '../middleware/sessionAuth.js';
import { cloudflareGiftStoreEnabled } from '../services/config.js';
import { proxyToWorker } from '../services/cloudflareProxy.js';
import { emitGiftCardsRevoked } from '../sessionHub.js';
import { buildGiftCardsPrintHtml, buildGiftCardsWallJpegHtml } from '../services/giftPrint.js';
import {
  findLocalGiftCard,
  listLocalGiftCards,
  softDeleteLocalGiftCards,
  submitLocalGiftCard,
} from '../services/localGiftStore.js';
import { loadGiftCardsForExport } from '../services/giftExportLoad.js';

const router = Router({ mergeParams: true });

router.use(requireClassroomAuth);

router.get('/', async (req, res) => {
  const sessionId = req.params.sessionId;
  const { role, session, student } = req.classroom;
  if (session.id !== sessionId) {
    res.status(403).json({ error: 'session_mismatch' });
    return;
  }

  if (cloudflareGiftStoreEnabled()) {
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

  if (cloudflareGiftStoreEnabled()) {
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

  // Local one-time submit (gift store not configured)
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

router.delete('/', requireTeacher, async (req, res) => {
  const sessionId = req.params.sessionId;
  const { session } = req.classroom;
  if (session.id !== sessionId) {
    res.status(403).json({ error: 'session_mismatch' });
    return;
  }
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
  if (!ids.length) {
    res.status(400).json({ error: 'ids_required' });
    return;
  }

  if (cloudflareGiftStoreEnabled()) {
    const result = await proxyToWorker({
      path: `/api/sessions/${encodeURIComponent(sessionId)}/gift-cards`,
      method: 'DELETE',
      role: 'teacher',
      sessionId,
      body: { ids },
      timeoutMs: 15000,
    });
    if (result.status < 400 && result.data?.displayIds?.length) {
      emitGiftCardsRevoked(sessionId, result.data.displayIds);
    }
    res.status(result.status).json(result.data);
    return;
  }

  const { deleted, displayIds } = softDeleteLocalGiftCards(sessionId, ids);
  if (displayIds.length) emitGiftCardsRevoked(sessionId, displayIds);
  res.json({ deleted, displayIds });
});

router.post('/pdf', requireTeacher, async (req, res) => {
  const sessionId = req.params.sessionId;
  const { session } = req.classroom;
  if (session.id !== sessionId) {
    res.status(403).json({ error: 'session_mismatch' });
    return;
  }
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];

  const loaded = await loadGiftCardsForExport(sessionId, ids);
  if (loaded.status) {
    res.status(loaded.status).json(loaded.error);
    return;
  }
  const cards = loaded.cards;
  if (!cards.length) {
    res.status(404).json({ error: 'no_cards' });
    return;
  }

  const html = buildGiftCardsPrintHtml(sessionId, cards);
  const filename = `gift-cards-${sessionId}.html`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(html);
});

router.post('/wall-jpeg', requireTeacher, async (req, res) => {
  const sessionId = req.params.sessionId;
  const { session } = req.classroom;
  if (session.id !== sessionId) {
    res.status(403).json({ error: 'session_mismatch' });
    return;
  }
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];

  const loaded = await loadGiftCardsForExport(sessionId, ids);
  if (loaded.status) {
    res.status(loaded.status).json(loaded.error);
    return;
  }
  const cards = loaded.cards;
  if (!cards.length) {
    res.status(404).json({ error: 'no_cards' });
    return;
  }

  const html = buildGiftCardsWallJpegHtml(sessionId, cards);
  const filename = `gift-cards-wall-${sessionId}.html`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(html);
});

export default router;
