import { requireAdminServiceAuth, requireServiceAuth } from './auth.js';
import {
  findActiveGiftCard,
  getGenerationCount,
  insertGiftCard,
  listGiftCardSessionSummaries,
  listGiftCards,
  setGenerationCount,
  softDeleteGiftCards,
} from './db.js';
import {
  buildQuatrainSystemPrompt,
  buildQuatrainUserPrompt,
  extractLines,
  softFixLines,
  validateQuatrain,
  wishKeywords,
} from './poem.js';
import { checkQuota, nextCount } from './quotas.js';
import { filterSensitive } from './sensitive.js';

/**
 * @typedef {{
 *   AI?: Ai,
 *   DB: D1Database,
 *   ART_BUCKET?: R2Bucket,
 *   SERVICE_TOKEN?: string,
 *   ART_PUBLIC_BASE?: string,
 *   ILLUSTRATION_LIMIT?: string,
 *   QUATRAIN_LIMIT?: string,
 *   IMAGE_MODEL?: string,
 *   TEXT_MODEL?: string,
 *   AI_GATEWAY_ID?: string,
 * }} Env
 */

export default {
  /**
   * @param {Request} request
   * @param {Env} env
   * @param {ExecutionContext} ctx
   */
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return cors(new Response(null, { status: 204 }));
    }

    try {
      if (request.method === 'GET' && url.pathname === '/health') {
        return cors(json({ ok: true, service: 'classroom-api', time: new Date().toISOString() }));
      }

      if (request.method === 'GET' && url.pathname.startsWith('/art/')) {
        if (!env.ART_BUCKET) {
          return cors(json({ error: 'art_storage_disabled', message: 'R2 is not configured' }, 404));
        }
        return cors(await serveArt(env, url.pathname.slice('/art/'.length)));
      }

      // All API routes require Render service token
      if (url.pathname.startsWith('/api/')) {
        const auth = await requireServiceAuth(request, env);
        if (!auth.ok) {
          return cors(json({ error: auth.error }, auth.status));
        }

        if (request.method === 'POST' && url.pathname === '/api/ai/item-illustration') {
          return cors(await handleIllustration(request, env, auth));
        }
        if (request.method === 'POST' && url.pathname === '/api/ai/quatrain') {
          return cors(await handleQuatrain(request, env, auth));
        }

        if (request.method === 'GET' && url.pathname === '/api/admin/gift-card-sessions') {
          const adminAuth = await requireAdminServiceAuth(request, env);
          if (!adminAuth.ok) {
            return cors(json({ error: adminAuth.error }, adminAuth.status));
          }
          const sessions = await listGiftCardSessionSummaries(env.DB);
          return cors(json({ sessions }));
        }

        const giftMatch = url.pathname.match(/^\/api\/sessions\/([^/]+)\/gift-cards\/?$/);
        if (giftMatch) {
          const sessionId = decodeURIComponent(giftMatch[1]);
          if (sessionId !== auth.sessionId) {
            return cors(json({ error: 'session_mismatch' }, 403));
          }
          if (request.method === 'GET') {
            if (auth.role !== 'teacher' && auth.role !== 'student') {
              return cors(json({ error: 'forbidden' }, 403));
            }
            const cards = await listGiftCards(env.DB, sessionId);
            // Students only see their own card
            const filtered =
              auth.role === 'student'
                ? cards.filter((c) => c.studentId === auth.studentId)
                : cards;
            return cors(json({ giftCards: filtered }));
          }
          if (request.method === 'POST') {
            return cors(await handleGiftSubmit(request, env, auth, sessionId));
          }
          if (request.method === 'DELETE') {
            if (auth.role !== 'teacher') {
              return cors(json({ error: 'teacher_only' }, 403));
            }
            const body = await readJson(request);
            const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
            if (!ids.length) {
              return cors(json({ error: 'ids_required' }, 400));
            }
            const result = await softDeleteGiftCards(env.DB, sessionId, ids);
            return cors(json(result));
          }
        }

        return cors(json({ error: 'not_found' }, 404));
      }

      return cors(json({ error: 'not_found' }, 404));
    } catch (err) {
      console.error('classroom-api error', err);
      ctx.waitUntil(Promise.resolve());
      return cors(json({ error: 'internal_error', message: String(err?.message || err) }, 500));
    }
  },
};

/**
 * @param {Request} request
 * @param {Env} env
 * @param {Awaited<ReturnType<typeof requireServiceAuth>> & { ok: true }} auth
 */
async function handleIllustration(request, env, auth) {
  if (auth.role !== 'student') {
    return json({ error: 'student_only' }, 403);
  }
  if (!auth.studentId) {
    return json({ error: 'missing_student' }, 400);
  }
  const body = await readJson(request);
  const itemName = String(body.itemName || '').trim();
  const style = String(body.style || 'guofeng_watercolor_picturebook');
  if (!itemName) {
    return json({ error: 'itemName_required' }, 400);
  }
  const sens = filterSensitive(itemName);
  if (!sens.ok) {
    return json({ error: sens.error }, 400);
  }

  const limits = {
    illustration: Number(env.ILLUSTRATION_LIMIT || 2),
    quatrain: Number(env.QUATRAIN_LIMIT || 3),
  };
  const used = await getGenerationCount(env.DB, auth.sessionId, auth.studentId, 'illustration');
  const quota = checkQuota('illustration', used, limits);
  if (!quota.ok) {
    return json({ error: 'quota_exceeded', kind: 'illustration', ...quota }, 429);
  }

  const prompt = [
    'Traditional Chinese guofeng watercolor picture-book illustration,',
    'soft Xuan paper texture, gentle washes, ample white space, elegant and calm,',
    `single centered object: ${itemName},`,
    'no text, no watermark, no signature, no people, studio lighting soft,',
    style === 'guofeng_watercolor_picturebook' ? 'children picture book style' : style,
  ].join(' ');

  if (!env.AI) {
    return json(
      { error: 'ai_unavailable', fallback: true, message: 'Workers AI binding not configured' },
      503,
    );
  }

  const model = env.IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';
  let b64;
  try {
    const result = await env.AI.run(model, {
      prompt,
      steps: 4,
    });
    b64 = typeof result === 'object' && result && 'image' in result ? result.image : null;
    if (!b64 || typeof b64 !== 'string') {
      throw new Error('empty_image');
    }
  } catch (err) {
    console.error('image generation failed', err);
    return json({ error: 'ai_failed', fallback: true, message: String(err?.message || err) }, 502);
  }

  const version = nextCount(used);
  let imageUrl;
  // R2 is optional — gift storage only needs D1. Without ART_BUCKET, return a data URL.
  if (env.ART_BUCKET) {
    const imageBytes = base64ToBytes(b64);
    const key = `gift-art/${auth.sessionId}/${auth.studentId}/${version}.jpg`;
    await env.ART_BUCKET.put(key, imageBytes, {
      httpMetadata: { contentType: 'image/jpeg' },
      customMetadata: {
        sessionId: auth.sessionId,
        studentId: auth.studentId,
        itemName: itemName.slice(0, 80),
      },
    });
    imageUrl = publicArtUrl(env, request, key);
  } else {
    imageUrl = `data:image/jpeg;base64,${b64}`;
  }
  await setGenerationCount(env.DB, auth.sessionId, auth.studentId, 'illustration', version);

  return json({
    imageUrl,
    version,
    remaining: quota.remaining - 1,
    style,
  });
}

/**
 * @param {Request} request
 * @param {Env} env
 * @param {Awaited<ReturnType<typeof requireServiceAuth>> & { ok: true }} auth
 */
async function handleQuatrain(request, env, auth) {
  if (auth.role !== 'student') {
    return json({ error: 'student_only' }, 403);
  }
  if (!auth.studentId) {
    return json({ error: 'missing_student' }, 400);
  }
  const body = await readJson(request);
  const message = String(body.message || '').trim();
  const itemName = String(body.itemName || '').trim();
  const toName = String(body.toName || '').trim();
  if (!message || !itemName) {
    return json({ error: 'message_and_item_required' }, 400);
  }
  const sens = filterSensitive(message, itemName, toName);
  if (!sens.ok) {
    return json({ error: sens.error }, 400);
  }

  const limits = {
    illustration: Number(env.ILLUSTRATION_LIMIT || 2),
    quatrain: Number(env.QUATRAIN_LIMIT || 3),
  };
  const used = await getGenerationCount(env.DB, auth.sessionId, auth.studentId, 'quatrain');
  const quota = checkQuota('quatrain', used, limits);
  if (!quota.ok) {
    return json({ error: 'quota_exceeded', kind: 'quatrain', ...quota }, 429);
  }

  if (!env.AI) {
    return json(
      { error: 'ai_unavailable', fallback: true, message: 'Workers AI binding not configured' },
      503,
    );
  }

  const model = env.TEXT_MODEL || '@cf/zai-org/glm-4.7-flash';
  let lines = null;
  let keywords = [];
  try {
    const result = await env.AI.run(model, {
      messages: [
        { role: 'system', content: buildQuatrainSystemPrompt() },
        {
          role: 'user',
          content: buildQuatrainUserPrompt({ message, itemName, toName }),
        },
      ],
      max_tokens: 256,
      temperature: 0.7,
    });
    const text =
      (typeof result === 'object' && result && 'response' in result && result.response) ||
      (typeof result === 'object' &&
        result &&
        'choices' in result &&
        result.choices?.[0]?.message?.content) ||
      (typeof result === 'string' ? result : JSON.stringify(result));
    lines = extractLines(text);
    if (lines) {
      const soft = softFixLines(lines);
      const v = validateQuatrain(soft);
      lines = v.ok ? soft : lines;
    }
    keywords = wishKeywords(message);
  } catch (err) {
    console.error('quatrain generation failed', err);
    return json({ error: 'ai_failed', fallback: true, message: String(err?.message || err) }, 502);
  }

  if (!lines || lines.length !== 4) {
    return json({ error: 'ai_parse_failed', fallback: true }, 502);
  }

  const version = nextCount(used);
  await setGenerationCount(env.DB, auth.sessionId, auth.studentId, 'quatrain', version);

  return json({
    lines,
    keywords,
    rhymeNote: '偶句末字盡量同韻；可於畫面上逐句修改',
    remaining: quota.remaining - 1,
    reference: body.reference || '送元二使安西',
  });
}

/**
 * @param {Request} request
 * @param {Env} env
 * @param {Awaited<ReturnType<typeof requireServiceAuth>> & { ok: true }} auth
 * @param {string} sessionId
 */
async function handleGiftSubmit(request, env, auth, sessionId) {
  if (auth.role !== 'student') {
    return json({ error: 'student_only' }, 403);
  }
  if (!auth.studentId) {
    return json({ error: 'missing_student' }, 400);
  }

  const existing = await findActiveGiftCard(env.DB, sessionId, auth.studentId);
  if (existing) {
    return json({ error: 'already_submitted', id: existing.id }, 409);
  }

  const body = await readJson(request);
  const toName = String(body.toName || '').trim();
  const fromName = String(body.fromName || '').trim();
  const message = String(body.message || '').trim();
  const itemName = String(body.itemName || '').trim();
  const artUrl = String(body.artUrl || '').trim();
  const poemLines = Array.isArray(body.poemLines)
    ? body.poemLines.map((l) => String(l || '').trim()).slice(0, 4)
    : [];
  const htmlSnapshot = body.htmlSnapshot ? String(body.htmlSnapshot) : null;

  if (!message || !itemName) {
    return json({ error: 'message_and_item_required' }, 400);
  }
  const sens = filterSensitive(toName, fromName, message, itemName, poemLines.join(''));
  if (!sens.ok) {
    return json({ error: sens.error }, 400);
  }

  const card = {
    id: crypto.randomUUID(),
    sessionId,
    studentId: auth.studentId,
    displayId: auth.displayId || auth.studentId,
    toName,
    fromName,
    message,
    itemName,
    artUrl,
    poemLines,
    htmlSnapshot,
    submittedAt: new Date().toISOString(),
  };

  try {
    await insertGiftCard(env.DB, card);
  } catch (err) {
    // Unique index race
    const msg = String(err?.message || err);
    if (/UNIQUE|unique|constraint/i.test(msg)) {
      return json({ error: 'already_submitted' }, 409);
    }
    throw err;
  }

  return json({ giftCard: card }, 201);
}

/**
 * @param {Env & { ART_BUCKET: R2Bucket }} env
 * @param {string} key
 */
async function serveArt(env, key) {
  const object = await env.ART_BUCKET.get(key);
  if (!object) {
    return json({ error: 'not_found' }, 404);
  }
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('cache-control', 'public, max-age=86400');
  return new Response(object.body, { headers });
}

/**
 * @param {Env} env
 * @param {Request} request
 * @param {string} key
 */
function publicArtUrl(env, request, key) {
  const base = (env.ART_PUBLIC_BASE || '').replace(/\/$/, '');
  if (base) return `${base}/${key}`;
  const origin = new URL(request.url).origin;
  return `${origin}/art/${key}`;
}

/**
 * @param {string} b64
 */
function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/**
 * @param {Request} request
 */
async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

/**
 * @param {unknown} data
 * @param {number} [status]
 */
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

/**
 * @param {Response} res
 */
function cors(res) {
  const headers = new Headers(res.headers);
  headers.set('access-control-allow-origin', '*');
  headers.set('access-control-allow-methods', 'GET,POST,OPTIONS');
  headers.set(
    'access-control-allow-headers',
    'content-type, authorization, x-service-token, x-actor-role, x-session-id, x-student-id, x-display-id',
  );
  return new Response(res.body, { status: res.status, headers });
}
