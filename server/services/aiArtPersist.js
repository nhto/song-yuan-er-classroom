import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AI_ART_DIR = path.join(__dirname, '..', 'data', 'ai-art');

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
 * @param {string} sourceUrl
 */
async function loadImageBytes(sourceUrl) {
  const dataMatch = sourceUrl.match(/^data:image\/([\w+.-]+);base64,(.+)$/i);
  if (dataMatch) {
    const fmt = dataMatch[1].toLowerCase();
    const ext = fmt.includes('png') ? 'png' : fmt.includes('webp') ? 'webp' : 'jpg';
    return { bytes: Buffer.from(dataMatch[2], 'base64'), ext };
  }
  if (/^https?:\/\//i.test(sourceUrl)) {
    const res = await fetch(sourceUrl);
    if (!res.ok) {
      throw new Error(`fetch_image_failed_${res.status}`);
    }
    const type = String(res.headers.get('content-type') || '').toLowerCase();
    const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
    return { bytes: Buffer.from(await res.arrayBuffer()), ext };
  }
  throw new Error('unsupported_image_source');
}