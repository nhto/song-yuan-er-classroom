import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createSession, joinSession } from '../sessionStore.js';
import aiRouter from '../routes/ai.js';
import giftCardsRouter from '../routes/giftCards.js';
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

async function jsonFetch(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      'content-type': 'application/json',
      ...(opts.headers || {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe('gift D1 proxy independent of OpenRouter / Workers AI', () => {
  /** @type {{ server: import('node:http').Server, base: string }} */
  let ctx;
  /** @type {string} */
  let studentToken;
  /** @type {string} */
  let sessionId;
  /** @type {Array<{ url: string, method: string, headers: Headers }>} */
  let workerCalls;
  /** @type {typeof fetch} */
  let originalFetch;

  before(async () => {
    process.env.USE_CLOUDFLARE_AI = '0';
    process.env.USE_CLOUDFLARE_GIFT_STORE = '1';
    process.env.CLASSROOM_AI_BASE = 'https://classroom-api.test.workers.dev';
    process.env.CLASSROOM_AI_SERVICE_TOKEN = 'test-service-token';
    delete process.env.OPENROUTER_API_KEY;
    resetLocalGiftStore();

    workerCalls = [];
    originalFetch = globalThis.fetch;
    globalThis.fetch = async (input, init = {}) => {
      const url = String(input);
      if (url.includes('classroom-api.test.workers.dev')) {
        workerCalls.push({
          url,
          method: String(init.method || 'GET').toUpperCase(),
          headers: new Headers(init.headers || {}),
        });
        if (url.includes('/gift-cards') && String(init.method || 'GET').toUpperCase() === 'POST') {
          const body = JSON.parse(String(init.body || '{}'));
          return new Response(
            JSON.stringify({
              giftCard: {
                id: 'gift-from-d1',
                sessionId,
                studentId: '5A-12',
                displayId: '5A-12',
                ...body,
                submittedAt: new Date().toISOString(),
              },
            }),
            { status: 201, headers: { 'content-type': 'application/json' } },
          );
        }
        if (url.includes('/gift-cards')) {
          return new Response(JSON.stringify({ giftCards: [{ id: 'gift-from-d1' }] }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ error: 'unexpected_worker_path' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        });
      }
      return originalFetch(input, init);
    };

    const app = express();
    app.use(express.json());
    app.use('/api/ai', aiRouter);
    app.use('/api/sessions/:sessionId/gift-cards', giftCardsRouter);
    ctx = await listen(app);

    const created = createSession({ get: () => null, protocol: 'http' }, '5A');
    sessionId = created.sessionId;
    const joined = joinSession(sessionId, '12');
    studentToken = joined.studentToken;
  });

  beforeEach(() => {
    workerCalls.length = 0;
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    delete process.env.USE_CLOUDFLARE_GIFT_STORE;
    delete process.env.CLASSROOM_AI_BASE;
    delete process.env.CLASSROOM_AI_SERVICE_TOKEN;
    process.env.USE_CLOUDFLARE_AI = '0';
    await new Promise((r) => ctx.server.close(r));
  });

  it('proxies gift submit to Worker while AI stays on local OpenRouter/fallback path', async () => {
    const ai = await jsonFetch(`${ctx.base}/api/ai/quatrain`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { message: '願你平安', itemName: '柳枝' },
    });
    assert.equal(ai.status, 503);
    assert.equal(ai.data.reason, 'no_ai_provider');
    assert.equal(
      workerCalls.filter((c) => c.url.includes('/api/ai/')).length,
      0,
      'AI must not hit the Worker when USE_CLOUDFLARE_AI=0',
    );

    const gift = await jsonFetch(`${ctx.base}/api/sessions/${sessionId}/gift-cards`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        toName: '元二',
        fromName: '同學',
        message: '願你一路平安',
        itemName: '柳枝',
        artUrl: 'https://example.com/art.jpg',
        poemLines: ['渭城朝雨浥輕塵', '客舍青青柳色新', '勸君更盡一杯酒', '西出陽關無故人'],
      },
    });
    assert.equal(gift.status, 201);
    assert.equal(gift.data.giftCard.id, 'gift-from-d1');
    assert.equal(workerCalls.length, 1);
    assert.match(workerCalls[0].url, /\/gift-cards$/);
    assert.equal(workerCalls[0].method, 'POST');
    assert.equal(workerCalls[0].headers.get('x-service-token'), 'test-service-token');
  });

  it('lists gift cards from Worker when gift store is on', async () => {
    const list = await jsonFetch(`${ctx.base}/api/sessions/${sessionId}/gift-cards`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(list.status, 200);
    assert.equal(list.data.giftCards[0].id, 'gift-from-d1');
    assert.equal(workerCalls.length, 1);
    assert.equal(workerCalls[0].method, 'GET');
  });
});

describe('in-memory gift fallback when gift store flag is off', () => {
  /** @type {{ server: import('node:http').Server, base: string }} */
  let ctx;
  /** @type {string} */
  let studentToken;
  /** @type {string} */
  let sessionId;
  /** @type {typeof fetch} */
  let originalFetch;
  let workerHit = false;

  before(async () => {
    process.env.USE_CLOUDFLARE_AI = '0';
    process.env.USE_CLOUDFLARE_GIFT_STORE = '0';
    process.env.CLASSROOM_AI_BASE = 'https://classroom-api.test.workers.dev';
    process.env.CLASSROOM_AI_SERVICE_TOKEN = 'test-service-token';
    delete process.env.OPENROUTER_API_KEY;
    resetLocalGiftStore();

    originalFetch = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      if (String(input).includes('classroom-api.test.workers.dev')) {
        workerHit = true;
        return new Response(JSON.stringify({ error: 'should_not_proxy' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        });
      }
      return originalFetch(input, init);
    };

    const app = express();
    app.use(express.json());
    app.use('/api/sessions/:sessionId/gift-cards', giftCardsRouter);
    ctx = await listen(app);

    const created = createSession({ get: () => null, protocol: 'http' }, '5B');
    sessionId = created.sessionId;
    studentToken = joinSession(sessionId, '01').studentToken;
  });

  after(async () => {
    globalThis.fetch = originalFetch;
    delete process.env.USE_CLOUDFLARE_GIFT_STORE;
    delete process.env.CLASSROOM_AI_BASE;
    delete process.env.CLASSROOM_AI_SERVICE_TOKEN;
    await new Promise((r) => ctx.server.close(r));
  });

  it('stores gift cards in memory and never calls the Worker', async () => {
    const first = await jsonFetch(`${ctx.base}/api/sessions/${sessionId}/gift-cards`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        message: '珍重',
        itemName: '柳',
        artUrl: 'data:image/svg+xml,x',
      },
    });
    assert.equal(first.status, 201);
    assert.ok(first.data.giftCard.id);
    assert.equal(workerHit, false);

    const list = await jsonFetch(`${ctx.base}/api/sessions/${sessionId}/gift-cards`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(list.status, 200);
    assert.equal(list.data.giftCards.length, 1);
    assert.equal(workerHit, false);
  });
});
