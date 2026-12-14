/**
 * Service-token auth for Render → Worker proxy.
 * Express validates student/teacher tokens locally, then forwards with SERVICE_TOKEN.
 */

/**
 * Constant-time string compare for secrets (Workers-safe).
 * @param {string} a
 * @param {string} b
 */
export function timingSafeEqual(a, b) {
  const aa = String(a ?? '');
  const bb = String(b ?? '');
  const len = Math.max(aa.length, bb.length);
  let mismatch = aa.length === bb.length ? 0 : 1;
  for (let i = 0; i < len; i++) {
    const ca = aa.charCodeAt(i) || 0;
    const cb = bb.charCodeAt(i) || 0;
    mismatch |= ca ^ cb;
  }
  return mismatch === 0;
}

/**
 * @param {Request} request
 * @param {{ SERVICE_TOKEN?: string }} env
 */
export async function requireServiceAuth(request, env) {
  const expected = env.SERVICE_TOKEN || '';
  if (!expected) {
    return { ok: false, status: 503, error: 'service_token_not_configured' };
  }
  const header =
    request.headers.get('x-service-token') ||
    (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!header || !timingSafeEqual(header, expected)) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }
  const role = request.headers.get('x-actor-role') || '';
  const sessionId = request.headers.get('x-session-id') || '';
  const studentId = request.headers.get('x-student-id') || '';
  const displayId = request.headers.get('x-display-id') || studentId;
  if (!sessionId) {
    return { ok: false, status: 400, error: 'missing_session' };
  }
  return { ok: true, role, sessionId, studentId, displayId };
}

/**
 * Service token + admin passkey (Render admin proxy).
 * @param {Request} request
 * @param {{ SERVICE_TOKEN?: string, ADMIN_PASSKEY?: string }} env
 */
export async function requireAdminServiceAuth(request, env) {
  const expected = env.SERVICE_TOKEN || '';
  if (!expected) {
    return { ok: false, status: 503, error: 'service_token_not_configured' };
  }
  const header =
    request.headers.get('x-service-token') ||
    (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!header || !timingSafeEqual(header, expected)) {
    return { ok: false, status: 401, error: 'unauthorized' };
  }
  const adminExpected = env.ADMIN_PASSKEY || '';
  const passkey = request.headers.get('x-admin-passkey') || '';
  if (!adminExpected || !passkey || !timingSafeEqual(passkey, adminExpected)) {
    return { ok: false, status: 401, error: 'admin_forbidden' };
  }
  return { ok: true, role: 'admin' };
}
