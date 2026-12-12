import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import aiRouter from '../routes/ai.js';
import { createSession, joinSession } from '../sessionStore.js';
import { resetLocalGiftStore } from '../services/localGiftStore.js';
import { decodeDataImageUrl } from '../services/aiArtPersist.js';

function listen(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

const tinyPngB64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAD0lEQVQ42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('illustration timeout / hang recovery', () => {
  /** @type {typeof fetch} */
  let originalFetch;
  /** @type {{ server: import('node:http').Server, base: string }} */
  let ctx;
  let sessionId;
  /** @type {'hang-openrouter' | 'hang-download' | 'ok-url' | 'ok-b64'} */
  let mode = 'ok-url';
  /** @type {http.Server | null} */
  let imageServer = null;
  /** @type {string} */
  let hangingImageUrl = '';

  before(async () => {
    originalFetch = globalThis.fetch;
    process.env.USE_CLOUDFLARE_AI = '0';
    process.env.USE_CLOUDFLARE_GIFT_STORE = '0';
    delete process.env.CLASSROOM_AI_BASE;
    delete process.env.CLASSROOM_AI_SERVICE_TOKEN;
    process.env.OPENROUTER_API_KEY = 'test-key';
    process.env.OPENROUTER_IMAGE_MODEL = 'recraft/recraft-v4.1-flash-v2';
    process.env.OPENROUTER_IMAGE_TIMEOUT_MS = '400';
    process.env.IMAGE_DOWNLOAD_TIMEOUT_MS = '400';

    imageServer = http.createServer((req, res) => {
      // Never responds — simulates stalled CDN download after OpenRouter "completed".
      void req;
      void res;
    });
    await new Promise((resolve) => imageServer.listen(0, '127.0.0.1', resolve));
    const { port } = imageServer.address();
    hangingImageUrl = `http://127.0.0.1:${port}/generated.png`;

    globalThis.fetch = async (url, init) => {
      const u = String(url);
      if (u.includes('openrouter.ai') && u.includes('/images')) {
        if (mode === 'hang-openrouter') {
          return new Promise((_resolve, reject) => {
            const signal = init?.signal;
            const abort = () => {
              const err = new Error('Aborted');
              err.name = 'AbortError';
              reject(err);
            };
            if (signal?.aborted) {
              abort();
              return;
            }
            signal?.addEventListener('abort', abort, { once: true });
          });
        }
        if (mode === 'hang-download') {
          return new Response(
            JSON.stringify({ data: [{ url: hangingImageUrl, media_type: 'image/png' }] }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (mode === 'ok-url') {
          return new Response(
            JSON.stringify({
              data: [{ url: `data:image/png;base64,${tinyPngB64}`, media_type: 'image/png' }],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({ data: [{ b64_json: tinyPngB64, media_type: 'image/png' }] }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (u.includes('openrouter.ai') && u.includes('/chat/completions')) {
        return new Response(JSON.stringify({ error: { message: 'not used' } }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        });
      }
      return originalFetch(url, init);
    };

    resetLocalGiftStore();
    const created = createSession({ get: () => null, protocol: 'http' }, '5B');
    sessionId = created.sessionId;

    const app = express();
    app.use(express.json());
    app.use('/api/ai', aiRouter);
    ctx = await listen(app);
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_IMAGE_TIMEOUT_MS;
    delete process.env.IMAGE_DOWNLOAD_TIMEOUT_MS;
    if (imageServer) {
      await new Promise((r) => imageServer.close(r));
    }
    await new Promise((r) => ctx.server.close(r));
  });

  beforeEach(() => {
    resetLocalGiftStore();
    mode = 'ok-url';
  });

  async function postIllustration(displayId) {
    const joined = joinSession(sessionId, displayId);
    const started = Date.now();
    const res = await fetch(`${ctx.base}/api/ai/item-illustration`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${joined.studentToken}`,
      },
      body: JSON.stringify({
        itemName: '柳枝',
        style: 'guofeng_watercolor_picturebook',
      }),
    });
    const data = await res.json().catch(() => ({}));
    return { res, data, ms: Date.now() - started };
  }

  it('returns fallback within timeout when OpenRouter body never arrives', async () => {
    mode = 'hang-openrouter';
    const { res, data, ms } = await postIllustration('21');
    assert.equal(res.status, 504);
    assert.equal(data.fallback, true);
    assert.equal(data.error, 'ai_timeout');
    assert.ok(ms < 5000, `expected fast timeout, took ${ms}ms`);
  });

  it('returns fallback when signed image URL download stalls', async () => {
    mode = 'hang-download';
    const { res, data, ms } = await postIllustration('22');
    assert.equal(res.status, 504);
    assert.equal(data.fallback, true);
    assert.equal(data.error, 'ai_timeout');
    assert.ok(ms < 5000, `expected fast timeout, took ${ms}ms`);
  });

  it('still persists and returns imageUrl on success (url response)', async () => {
    mode = 'ok-url';
    const { res, data } = await postIllustration('23');
    assert.equal(res.status, 200);
    assert.equal(data.provider, 'openrouter');
    assert.ok(String(data.imageUrl).startsWith('/uploads/ai-art/'));
  });

  it('still persists when OpenRouter returns inline b64_json', async () => {
    mode = 'ok-b64';
    const { res, data } = await postIllustration('24');
    assert.equal(res.status, 200);
    assert.ok(String(data.imageUrl).startsWith('/uploads/ai-art/'));
  });

  it('decodes data URLs without regex capture of the whole payload', () => {
    const decoded = decodeDataImageUrl(`data:image/png;base64,${tinyPngB64}`);
    assert.ok(decoded);
    assert.equal(decoded.ext, 'png');
    assert.ok(decoded.bytes.length > 0);
    assert.equal(decodeDataImageUrl('https://example.com/x.png'), null);
  });
});
