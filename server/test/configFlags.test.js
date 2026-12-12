import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  classroomWorkerConfigured,
  cloudflareGiftStoreEnabled,
  cloudflareProxyEnabled,
  useCloudflareAi,
  useCloudflareGiftStore,
} from '../services/config.js';

const KEYS = [
  'USE_CLOUDFLARE_AI',
  'USE_CLOUDFLARE_GIFT_STORE',
  'CLASSROOM_AI_BASE',
  'CLASSROOM_AI_SERVICE_TOKEN',
];

describe('Cloudflare AI vs gift-store flags are independent', () => {
  /** @type {Record<string, string | undefined>} */
  let saved;

  beforeEach(() => {
    saved = {};
    for (const key of KEYS) {
      saved[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });

  it('defaults both features off without env', () => {
    assert.equal(useCloudflareAi(), false);
    assert.equal(useCloudflareGiftStore(), false);
    assert.equal(classroomWorkerConfigured(), false);
    assert.equal(cloudflareProxyEnabled(), false);
    assert.equal(cloudflareGiftStoreEnabled(), false);
  });

  it('enables gift store without turning on Workers AI', () => {
    process.env.USE_CLOUDFLARE_GIFT_STORE = '1';
    process.env.USE_CLOUDFLARE_AI = '0';
    process.env.CLASSROOM_AI_BASE = 'https://classroom-api.example.workers.dev';
    process.env.CLASSROOM_AI_SERVICE_TOKEN = 'shared-secret';

    assert.equal(useCloudflareGiftStore(), true);
    assert.equal(cloudflareGiftStoreEnabled(), true);
    assert.equal(useCloudflareAi(), false);
    assert.equal(cloudflareProxyEnabled(), false);
  });

  it('keeps gift store on memory when gift flag is off even if Worker URL is set', () => {
    process.env.USE_CLOUDFLARE_GIFT_STORE = '0';
    process.env.USE_CLOUDFLARE_AI = '0';
    process.env.CLASSROOM_AI_BASE = 'https://classroom-api.example.workers.dev';
    process.env.CLASSROOM_AI_SERVICE_TOKEN = 'shared-secret';

    assert.equal(classroomWorkerConfigured(), true);
    assert.equal(cloudflareGiftStoreEnabled(), false);
    assert.equal(cloudflareProxyEnabled(), false);
  });

  it('does not enable gift store without base + token', () => {
    process.env.USE_CLOUDFLARE_GIFT_STORE = '1';
    delete process.env.CLASSROOM_AI_BASE;
    delete process.env.CLASSROOM_AI_SERVICE_TOKEN;

    assert.equal(useCloudflareGiftStore(), true);
    assert.equal(cloudflareGiftStoreEnabled(), false);
  });

  it('can enable Workers AI without gift store', () => {
    process.env.USE_CLOUDFLARE_AI = '1';
    process.env.USE_CLOUDFLARE_GIFT_STORE = '0';
    process.env.CLASSROOM_AI_BASE = 'https://classroom-api.example.workers.dev';
    process.env.CLASSROOM_AI_SERVICE_TOKEN = 'shared-secret';

    assert.equal(cloudflareProxyEnabled(), true);
    assert.equal(cloudflareGiftStoreEnabled(), false);
  });
});
