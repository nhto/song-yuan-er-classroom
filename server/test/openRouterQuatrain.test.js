import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import aiRouter from '../routes/ai.js';
import { createSession, joinSession } from '../sessionStore.js';
import { resetLocalGiftStore } from '../services/localGiftStore.js';

function listen(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

const sampleLines = [
  '渭城細雨浥塵埃',
  '客舍青青柳色新',
  '勸君更進一杯酒',
  '西出陽關無故人',
];

describe('OpenRouter quatrain (Express)', () => {
  /** @type {typeof fetch} */
  let originalFetch;
  /** @type {{ server: import('node:http').Server, base: string }} */
  let ctx;
  let studentToken;
  let teacherToken;
  let sessionId;

  before(async () => {
    originalFetch = globalThis.fetch;
    process.env.USE_CLOUDFLARE_AI = '0';
    process.env.USE_CLOUDFLARE_GIFT_STORE = '0';
    delete process.env.CLASSROOM_AI_BASE;
    delete process.env.CLASSROOM_AI_SERVICE_TOKEN;
    process.env.OPENROUTER_API_KEY = 'test-key';
    process.env.OPENROUTER_TEXT_MODEL = 'qwen/qwen3-7-flash';

    const tinyPngB64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAD0lEQVQ42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    globalThis.fetch = async (url, init) => {
      if (String(url).includes('openrouter.ai')) {
        const body = init?.body ? JSON.parse(String(init.body)) : {};
        if (String(url).includes('/images')) {
          // Prefer url-shaped payloads (production requests response_format=url).
          return new Response(
            JSON.stringify({
              data: [{ url: `data:image/png;base64,${tinyPngB64}`, media_type: 'image/png' }],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        if (body.modalities || String(body.model || '').includes('flux')) {
          return new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    images: [{ image_url: { url: `data:image/png;base64,${tinyPngB64}` } }],
                  },
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({ lines: sampleLines }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return originalFetch(url, init);
    };

    resetLocalGiftStore();
    const created = createSession({ get: () => null, protocol: 'http' }, '5A');
    sessionId = created.sessionId;
    teacherToken = created.teacherToken;
    const joined = joinSession(sessionId, '7');
    studentToken = joined.studentToken;

    const app = express();
    app.use(express.json());
    app.use('/api/ai', aiRouter);
    ctx = await listen(app);
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    delete process.env.OPENROUTER_API_KEY;
    await new Promise((r) => ctx.server.close(r));
  });

  beforeEach(() => {
    resetLocalGiftStore();
  });

  it('returns imageUrl via OpenRouter when Cloudflare is off', async () => {
    const joined = joinSession(sessionId, '10');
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
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.provider, 'openrouter');
    assert.ok(String(data.imageUrl).startsWith('/uploads/ai-art/'));
    assert.equal(typeof data.remaining, 'number');
  });

  it('returns four lines via OpenRouter when Cloudflare is off', async () => {
    const joined = joinSession(sessionId, '8');
    const res = await fetch(`${ctx.base}/api/ai/quatrain`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${joined.studentToken}`,
      },
      body: JSON.stringify({
        message: '願你一路平安',
        itemName: '柳枝',
        toName: '元二',
      }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.provider, 'openrouter');
    assert.deepEqual(data.lines, sampleLines);
    assert.ok(Array.isArray(data.keywords));
    assert.equal(typeof data.remaining, 'number');
  });

  it('allows teacher preview quatrain via OpenRouter without student quota', async () => {
    const res = await fetch(`${ctx.base}/api/ai/quatrain`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({
        message: '謝謝你這些年來的陪伴',
        itemName: '手寫信',
        toName: '好友',
      }),
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.provider, 'openrouter');
    assert.deepEqual(data.lines, sampleLines);
  });

  it('enforces local quatrain quota with OpenRouter enabled', async () => {
    const joined = joinSession(sessionId, '9');
    const token = joined.studentToken;
    const body = {
      message: '願你前程似錦',
      itemName: '酒壺',
    };
    const post = () =>
      fetch(`${ctx.base}/api/ai/quatrain`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

    assert.equal((await post()).status, 200);
    assert.equal((await post()).status, 200);
    assert.equal((await post()).status, 200);
    const fourth = await post();
    assert.equal(fourth.status, 429);
    const data = await fourth.json();
    assert.equal(data.error, 'quota_exceeded');
  });
});