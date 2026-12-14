import {
  adminPasskey,
  classroomAiBase,
  classroomAiServiceToken,
  classroomWorkerConfigured,
} from './config.js';

/**
 * Forward a request to the Cloudflare Worker with service auth headers.
 * Callers must gate on cloudflareProxyEnabled() (AI) or cloudflareGiftStoreEnabled()
 * (贈言卡) themselves; this only requires CLASSROOM_AI_BASE + SERVICE_TOKEN.
 * @param {object} opts
 * @param {string} opts.path - e.g. `/api/ai/quatrain`
 * @param {string} [opts.method]
 * @param {object} [opts.body]
 * @param {'teacher'|'student'} opts.role
 * @param {string} opts.sessionId
 * @param {string} [opts.studentId]
 * @param {string} [opts.displayId]
 * @param {number} [opts.timeoutMs]
 */
export async function proxyToWorker(opts) {
  if (!classroomWorkerConfigured()) {
    return {
      ok: false,
      status: 503,
      data: { error: 'ai_fallback', fallback: true, reason: 'cloudflare_not_configured' },
    };
  }

  const base = classroomAiBase();
  const url = `${base}${opts.path.startsWith('/') ? opts.path : `/${opts.path}`}`;
  const controller = new AbortController();
  const timeoutMs = opts.timeoutMs ?? 45000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: opts.method || 'POST',
      headers: {
        'content-type': 'application/json',
        'x-service-token': classroomAiServiceToken(),
        'x-actor-role': opts.role,
        'x-session-id': opts.sessionId,
        'x-student-id': opts.studentId || '',
        'x-display-id': opts.displayId || opts.studentId || '',
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
    let data = null;
    const text = await res.text();
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: 'invalid_worker_response', raw: text.slice(0, 200) };
    }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const aborted = err?.name === 'AbortError';
    return {
      ok: false,
      status: 502,
      data: {
        error: aborted ? 'ai_timeout' : 'ai_unreachable',
        fallback: true,
        message: String(err?.message || err),
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Forward an admin-only Worker route (service token + admin passkey).
 * @param {object} opts
 * @param {string} opts.path
 * @param {string} [opts.method]
 * @param {object} [opts.body]
 * @param {number} [opts.timeoutMs]
 */
export async function proxyToWorkerAdmin(opts) {
  if (!classroomWorkerConfigured()) {
    return {
      ok: false,
      status: 503,
      data: { error: 'cloudflare_not_configured' },
    };
  }

  const base = classroomAiBase();
  const url = `${base}${opts.path.startsWith('/') ? opts.path : `/${opts.path}`}`;
  const controller = new AbortController();
  const timeoutMs = opts.timeoutMs ?? 20000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: opts.method || 'GET',
      headers: {
        'content-type': 'application/json',
        'x-service-token': classroomAiServiceToken(),
        'x-actor-role': 'admin',
        'x-session-id': '_admin',
        'x-admin-passkey': adminPasskey(),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
    let data = null;
    const text = await res.text();
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: 'invalid_worker_response', raw: text.slice(0, 200) };
    }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    const aborted = err?.name === 'AbortError';
    return {
      ok: false,
      status: 502,
      data: {
        error: aborted ? 'admin_timeout' : 'admin_unreachable',
        message: String(err?.message || err),
      },
    };
  } finally {
    clearTimeout(timer);
  }
}
