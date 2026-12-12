import { Router } from 'express';
import { requireClassroomAuth, requireStudent } from '../middleware/sessionAuth.js';
import { cloudflareProxyEnabled, openRouterQuatrainEnabled } from '../services/config.js';
import { proxyToWorker } from '../services/cloudflareProxy.js';
import { generateQuatrainViaOpenRouter } from '../services/quatrainService.js';
import {
  bumpLocalGeneration,
  checkLocalQuota,
} from '../services/localGiftStore.js';
import { filterSensitive } from '../../workers/classroom-api/src/sensitive.js';

const router = Router();

router.use(requireClassroomAuth);

/**
 * When Cloudflare is off or Worker fails, clients use makeCustomArt / genPoemLines.
 * Local mode still tracks quotas so UAT of 429 works without a Worker.
 */
router.post('/item-illustration', requireStudent, async (req, res) => {
  const { session, student } = req.classroom;
  const itemName = String(req.body?.itemName || '').trim();
  const style = String(req.body?.style || 'guofeng_watercolor_picturebook');
  if (!itemName) {
    res.status(400).json({ error: 'itemName_required' });
    return;
  }
  const sens = filterSensitive(itemName);
  if (!sens.ok) {
    res.status(400).json({ error: sens.error });
    return;
  }

  if (!cloudflareProxyEnabled()) {
    const quota = checkLocalQuota(session.id, student.displayId, 'illustration');
    if (!quota.ok) {
      res.status(429).json({ error: 'quota_exceeded', kind: 'illustration', ...quota, fallback: true });
      return;
    }
    bumpLocalGeneration(session.id, student.displayId, 'illustration');
    res.status(503).json({
      error: 'ai_fallback',
      fallback: true,
      reason: 'USE_CLOUDFLARE_AI=0',
      remaining: quota.remaining - 1,
      style,
    });
    return;
  }

  const result = await proxyToWorker({
    path: '/api/ai/item-illustration',
    method: 'POST',
    role: 'student',
    sessionId: session.id,
    studentId: student.displayId,
    displayId: student.displayId,
    body: {
      sessionId: session.id,
      studentId: student.displayId,
      itemName,
      style,
    },
    timeoutMs: 60000,
  });
  res.status(result.status).json(result.data);
});

router.post('/quatrain', requireStudent, async (req, res) => {
  const { session, student } = req.classroom;
  const message = String(req.body?.message || '').trim();
  const itemName = String(req.body?.itemName || '').trim();
  const toName = String(req.body?.toName || '').trim();
  if (!message || !itemName) {
    res.status(400).json({ error: 'message_and_item_required' });
    return;
  }
  const sens = filterSensitive(message, itemName, toName);
  if (!sens.ok) {
    res.status(400).json({ error: sens.error });
    return;
  }

  if (!cloudflareProxyEnabled()) {
    const quota = checkLocalQuota(session.id, student.displayId, 'quatrain');
    if (!quota.ok) {
      res.status(429).json({ error: 'quota_exceeded', kind: 'quatrain', ...quota, fallback: true });
      return;
    }

    if (openRouterQuatrainEnabled()) {
      try {
        const poem = await generateQuatrainViaOpenRouter({
          message,
          itemName,
          toName,
          reference: req.body?.reference || '送元二使安西',
        });
        bumpLocalGeneration(session.id, student.displayId, 'quatrain');
        res.json({
          ...poem,
          remaining: quota.remaining - 1,
          provider: 'openrouter',
        });
      } catch (err) {
        console.error('openrouter quatrain failed', err);
        const code = err?.code === 'ai_parse_failed' ? 'ai_parse_failed' : 'ai_failed';
        res.status(502).json({
          error: code,
          fallback: true,
          message: String(err?.message || err),
        });
      }
      return;
    }

    bumpLocalGeneration(session.id, student.displayId, 'quatrain');
    res.status(503).json({
      error: 'ai_fallback',
      fallback: true,
      reason: 'no_ai_provider',
      remaining: quota.remaining - 1,
    });
    return;
  }

  const result = await proxyToWorker({
    path: '/api/ai/quatrain',
    method: 'POST',
    role: 'student',
    sessionId: session.id,
    studentId: student.displayId,
    displayId: student.displayId,
    body: {
      message,
      itemName,
      toName,
      reference: req.body?.reference || '送元二使安西',
    },
    timeoutMs: 45000,
  });
  res.status(result.status).json(result.data);
});

export default router;
