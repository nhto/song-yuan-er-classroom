import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AI_ART_DIR = path.join(__dirname, '..', 'data', 'ai-art');

/** Download timeout for signed OpenRouter image URLs. Overridable for tests. */
export function imageDownloadTimeoutMs() {
  const n = Number(process.env.IMAGE_DOWNLOAD_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 20_000;
}

/**
 * Store generated art on the Express host and return a same-origin URL.
 * @param {{ sessionId: string, studentId?: string, sourceUrl: string }} opts
 * @returns {Promise<string>}
 */
export async function persistAiArtImage(opts) {
  const sessionId = String(opts.sessionId || 'session').replace(/[^\w-]/g, '').slice(0, 40);
  const studentId = String(opts.studentId || 'demo').replace(/[^\w-]/g, '').slice(0, 24);
  const sourceUrl = String(opts.sourceUrl || '').trim();
  if (!sourceUrl) throw new Error('empty_image_source');

  const { bytes, ext } = await loadImageBytes(sourceUrl);
  await fs.mkdir(AI_ART_DIR, { recursive: true });
  const id = crypto.randomBytes(10).toString('hex');
  const file = `${sessionId}_${studentId}_${id}.${ext}`;
  await fs.writeFile(path.join(AI_ART_DIR, file), bytes);
  return `/uploads/ai-art/${file}`;
}

export function aiArtStorageDir() {
  return AI_ART_DIR;
}

/**
 * Decode data URLs without a full-string regex (large Seedream payloads).
 * @param {string} sourceUrl
 * @returns {{ bytes: Buffer, ext: string } | null}
 */
export function decodeDataImageUrl(sourceUrl) {
  const prefix = 'data:image/';
  if (!sourceUrl.startsWith(prefix)) return null;
  const headerEnd = sourceUrl.indexOf(';base64,');
  if (headerEnd < 0) return null;
  const fmt = sourceUrl.slice(prefix.length, headerEnd).toLowerCase();
  const b64 = sourceUrl.slice(headerEnd + ';base64,'.length);
  if (!b64) return null;
  const ext = fmt.includes('png') ? 'png' : fmt.includes('webp') ? 'webp' : 'jpg';
  return { bytes: Buffer.from(b64, 'base64'), ext };
}

/**
 * @param {string} sourceUrl
 */
async function loadImageBytes(sourceUrl) {
  const decoded = decodeDataImageUrl(sourceUrl);
  if (decoded) return decoded;

  if (/^https?:\/\//i.test(sourceUrl)) {
    const controller = new AbortController();
    const timeoutMs = imageDownloadTimeoutMs();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(sourceUrl, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`fetch_image_failed_${res.status}`);
      }
      const type = String(res.headers.get('content-type') || '').toLowerCase();
      const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
      const bytes = Buffer.from(await res.arrayBuffer());
      if (!bytes.length) throw new Error('fetch_image_empty');
      return { bytes, ext };
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) {
        const e = new Error('ai_timeout');
        e.code = 'ai_timeout';
        e.status = 504;
        throw e;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('unsupported_image_source');
}
