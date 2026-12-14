import { Router } from 'express';
import { requireAdminPasskey } from '../middleware/adminAuth.js';
import { listAdminLessons } from '../services/adminLessons.js';
import { buildGiftCardsPrintHtml, buildGiftCardsWallJpegHtml } from '../services/giftPrint.js';
import { loadGiftCardsForExport } from '../services/giftExportLoad.js';

const router = Router();

router.post('/verify', requireAdminPasskey, (_req, res) => {
  res.json({ ok: true });
});

router.get('/lessons', requireAdminPasskey, async (_req, res) => {
  try {
    const lessons = await listAdminLessons();
    res.json({ lessons });
  } catch (err) {
    console.error('admin lessons failed', err);
    res.status(500).json({ error: 'admin_lessons_failed' });
  }
});

async function sendGiftExport(req, res, builder) {
  const sessionId = String(req.params.sessionId || '').trim();
  if (!sessionId) {
    res.status(400).json({ error: 'session_required' });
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
  const html = builder(sessionId, cards);
  const ext = builder === buildGiftCardsWallJpegHtml ? 'wall-' : '';
  const filename = `gift-cards-${ext}${sessionId}.html`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(html);
}

router.post('/lessons/:sessionId/gift-cards/pdf', requireAdminPasskey, (req, res) => {
  void sendGiftExport(req, res, buildGiftCardsPrintHtml);
});

router.post('/lessons/:sessionId/gift-cards/wall-jpeg', requireAdminPasskey, (req, res) => {
  void sendGiftExport(req, res, buildGiftCardsWallJpegHtml);
});

export default router;