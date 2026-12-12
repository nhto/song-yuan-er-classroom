import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {
  createSession,
  joinSession,
} from '../sessionStore.js';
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

describe('USE_CLOUDFLARE_AI=0 fallback + gift-card API', () => {
  /** @type {{ server: import('node:http').Server, base: string }} */
  let ctx;
  let studentToken;
  let sessionId;

  before(async () => {
    process.env.USE_CLOUDFLARE_AI = '0';
    process.env.USE_CLOUDFLARE_GIFT_STORE = '0';
    delete process.env.CLASSROOM_AI_BASE;
    delete process.env.CLASSROOM_AI_SERVICE_TOKEN;
    delete process.env.OPENROUTER_API_KEY;
    resetLocalGiftStore();

    const app = express();
    app.use(express.json());
    app.use('/api/ai', aiRouter);
    app.use('/api/sessions/:sessionId/gift-cards', giftCardsRouter);

    ctx = await listen(app);

    const created = createSession(
      {
        get: () => null,
        protocol: 'http',
      },
      '5A',
    );
    sessionId = created.sessionId;
    const joined = joinSession(sessionId, '12');
    studentToken = joined.studentToken;
  });

  after(async () => {
    await new Promise((r) => ctx.server.close(r));
  });

  it('AI illustration returns fallback so client can use makeCustomArt', async () => {
    const { status, data } = await jsonFetch(`${ctx.base}/api/ai/item-illustration`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { itemName: '柳枝', style: 'guofeng_watercolor_picturebook' },
    });
    assert.equal(status, 503);
    assert.equal(data.fallback, true);
    assert.equal(data.error, 'ai_fallback');
    assert.equal(data.reason, 'no_ai_provider');
  });

  it('AI quatrain returns fallback so client can use genPoemLines', async () => {
    const { status, data } = await jsonFetch(`${ctx.base}/api/ai/quatrain`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { message: '願你平安', itemName: '柳枝' },
    });
    assert.equal(status, 503);
    assert.equal(data.fallback, true);
  });

  it('gift card one-time submit works without Worker', async () => {
    const body = {
      toName: '元二',
      fromName: '同學',
      message: '願你一路平安',
      itemName: '柳枝',
      artUrl: 'data:image/svg+xml,test',
      poemLines: ['渭城朝雨浥輕塵', '客舍青青柳色新', '勸君更盡一杯酒', '西出陽關無故人'],
    };
    const first = await jsonFetch(`${ctx.base}/api/sessions/${sessionId}/gift-cards`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body,
    });
    assert.equal(first.status, 201);
    assert.ok(first.data.giftCard);

    const second = await jsonFetch(`${ctx.base}/api/sessions/${sessionId}/gift-cards`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body,
    });
    assert.equal(second.status, 409);
    assert.equal(second.data.error, 'already_submitted');

    const list = await jsonFetch(`${ctx.base}/api/sessions/${sessionId}/gift-cards`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(list.status, 200);
    assert.equal(list.data.giftCards.length, 1);
  });

  it('enforces illustration quota locally when flag is off', async () => {
    // Fresh student for quota isolation
    const joined = joinSession(sessionId, '99');
    const token = joined.studentToken;
    const call = () =>
      jsonFetch(`${ctx.base}/api/ai/item-illustration`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: { itemName: '酒壺' },
      });
    assert.equal((await call()).status, 503);
    assert.equal((await call()).status, 503);
    const third = await call();
    assert.equal(third.status, 429);
    assert.equal(third.data.error, 'quota_exceeded');
  });
});
