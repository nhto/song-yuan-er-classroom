import crypto from 'node:crypto';
import { adminPasskey } from '../services/config.js';

/**
 * @param {string} a
 * @param {string} b
 */
function timingSafeEqualString(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (aa.length !== bb.length) return false;
  return crypto.timingSafeEqual(aa, bb);
}

function passkeyFromRequest(req) {
  const header = req.headers['x-admin-passkey'];
  if (typeof header === 'string' && header.trim()) return header.trim();
  const body = req.body?.passkey;
  if (typeof body === 'string' && body.trim()) return body.trim();
  return '';
}

export function requireAdminPasskey(req, res, next) {
  const provided = passkeyFromRequest(req);
  const expected = adminPasskey();
  if (!expected || !provided || !timingSafeEqualString(provided, expected)) {
    res.status(401).json({ error: 'admin_forbidden' });
    return;
  }
  next();
}