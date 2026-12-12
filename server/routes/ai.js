import { Router } from 'express';
import {
  requireClassroomAuth,
  requireStudentOrLocalOpenRouterAi,
} from '../middleware/sessionAuth.js';
import {
  cloudflareProxyEnabled,
  openRouterIllustrationEnabled,
  openRouterQuatrainEnabled,
} from '../services/config.js';
import { proxyToWorker } from '../services/cloudflareProxy.js';
import { generateIllustrationViaOpenRouter } from '../services/illustrationService.js';
import { generateQuatrainViaOpenRouter } from '../services/quatrainService.js';
import {
  bumpLocalGeneration,
  checkLocalQuota,
} from '../services/localGiftStore.js';
import { filterSensitive } from '../../workers/classroom-api/src/sensitive.js';
import { matchPresetGiftArt } from '../services/presetGiftArtMatch.js';

const router = Router();

router.use(requireClassroomAuth);

router.post('/match-preset-art', async (req, res) => {
  const itemName = String(req.body?.itemName || '').trim();
  if (!itemName) {
    res.status(400).json({ error: 'item_name_required' });
    return;
  }
  try {
    const hit = await matchPresetGiftArt(itemName);
    if (!hit) {
      res.json({ matched: false, imageUrl: null, name: null });
      return;
    }
    res.json({
      matched: true,
      imageUrl: hit.url,
      name: hit.name,
      matchKind: hit.matched,
    });
  } catch (err) {
    const code = String(err?.message || '');
    if (code === 'openrouter_not_configured') {
      res.status(503).json({ error: 'openrouter_unavailable', matched: false });
      return;
    }
    console.error('match-preset-art failed', err);
    res.status(502).json({ error: 'match_failed', matched: false });
  }
});

function localQuotaForAi(req, kind) {
  const { session, student } = req.classroom;
  if (req.classroom.aiTeacherPreview || !student) {
    return { ok: true, remaining: 99, limit: 99, used: 0 };
  }
  return checkLocalQuota(session.id, student.displayId, kind);
}

function bumpLocalQuotaForAi(req, kind) {
  const { session, student } = req.classroom;
  if (req.classroom.aiTeacherPreview || !student) return;
  bumpLocalGeneration(session.id, student.displayId, kind);
}

/**
 * When Cloudflare is off or Worker fails, clients use makeCustomArt / genPoemLines.
 * Local mode still tracks quotas so UAT of 429 works without a Worker.
 */
router.post('/item-illustration', requireStudentOrLocalOpenRouterAi, async (req, res) => {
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
    const quota = localQuotaForAi(req, 'illustration');
    if (!quota.ok) {
      res.status(429).json({ error: 'quota_exceeded', kind: 'illustration', ...quota, fallback: true });
      return;
    }

    if (openRouterIllustrationEnabled()) {
      try {
        const imageUrl = await generateIllustrationViaOpenRouter({
          itemName,
          style,
          sessionId: session.id,
          studentId: student?.displayId || (req.classroom.aiTeacherPreview ? 'teacher' : ''),
        });
        bumpLocalQuotaForAi(req, 'illustration');
        res.json({
          imageUrl,
          remaining: quota.remaining - 1,
          style,
          provider: 'openrouter',
        });
      } catch (err) {
        console.error('openrouter illustration failed', err?.code || err?.status, err?.message || err);
        const timedOut = err?.code === 'ai_timeout' || err?.status === 504;
        res.status(timedOut ? 504 : 502).json({
          error: timedOut ? 'ai_timeout' : 'ai_failed',
          fallback: true,
          message: String(err?.message || err),
        });
      }
      return;
    }

    bumpLocalQuotaForAi(req, 'illustration');
    res.status(503).json({
      error: 'ai_fallback',
      fallback: true,
      reason: 'no_ai_provider',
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

router.post('/quatrain', requireStudentOrLocalOpenRouterAi, async (req, res) => {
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
    const quota = localQuotaForAi(req, 'quatrain');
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
        bumpLocalQuotaForAi(req, 'quatrain');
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

    bumpLocalQuotaForAi(req, 'quatrain');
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
