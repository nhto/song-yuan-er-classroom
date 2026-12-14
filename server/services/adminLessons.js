import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflareGiftStoreEnabled } from './config.js';
import { proxyToWorkerAdmin } from './cloudflareProxy.js';
import { listLocalGiftSessionSummaries } from './localGiftStore.js';
import { getSession } from '../sessionStore.js';

const LOG_FILE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'data',
  'session-creations.jsonl',
);

/**
 * @returns {Map<string, { classLabel?: string, createdAt?: string, source?: string }>}
 */
function readSessionCreationIndex() {
  const map = new Map();
  if (!fs.existsSync(LOG_FILE)) return map;
  const text = fs.readFileSync(LOG_FILE, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const row = JSON.parse(trimmed);
      const sessionId = String(row.sessionId || '').trim();
      if (!sessionId) continue;
      const existing = map.get(sessionId);
      const createdAt = row.createdAt || row.loggedAt || null;
      if (
        !existing ||
        (createdAt && (!existing.createdAt || createdAt > existing.createdAt))
      ) {
        map.set(sessionId, {
          classLabel: row.classLabel ? String(row.classLabel) : existing?.classLabel,
          createdAt: createdAt || existing?.createdAt,
          source: 'log',
        });
      }
    } catch {
      /* skip bad line */
    }
  }
  return map;
}

/**
 * @returns {Promise<Array<{ sessionId: string, classLabel: string | null, createdAt: string | null, giftCardCount: number, active: boolean }>>}
 */
export async function listAdminLessons() {
  /** @type {Map<string, { classLabel?: string | null, createdAt?: string | null, giftCardCount: number, active: boolean }>} */
  const merged = new Map();

  for (const [sessionId, meta] of readSessionCreationIndex()) {
    merged.set(sessionId, {
      classLabel: meta.classLabel ?? null,
      createdAt: meta.createdAt ?? null,
      giftCardCount: 0,
      active: Boolean(getSession(sessionId)),
    });
  }

  for (const row of listLocalGiftSessionSummaries()) {
    const prev = merged.get(row.sessionId) || {
      classLabel: null,
      createdAt: null,
      giftCardCount: 0,
      active: false,
    };
    merged.set(row.sessionId, {
      classLabel: prev.classLabel,
      createdAt: prev.createdAt || row.lastSubmittedAt || null,
      giftCardCount: Math.max(prev.giftCardCount, row.giftCardCount),
      active: prev.active || Boolean(getSession(row.sessionId)),
    });
  }

  if (cloudflareGiftStoreEnabled()) {
    const result = await proxyToWorkerAdmin({
      path: '/api/admin/gift-card-sessions',
      method: 'GET',
      timeoutMs: 20000,
    });
    if (result.ok && Array.isArray(result.data?.sessions)) {
      for (const row of result.data.sessions) {
        const sessionId = String(row.sessionId || '').trim();
        if (!sessionId) continue;
        const prev = merged.get(sessionId) || {
          classLabel: null,
          createdAt: null,
          giftCardCount: 0,
          active: false,
        };
        const count = Number(row.giftCardCount) || 0;
        merged.set(sessionId, {
          classLabel: prev.classLabel,
          createdAt: prev.createdAt || row.lastSubmittedAt || null,
          giftCardCount: Math.max(prev.giftCardCount, count),
          active: prev.active || Boolean(getSession(sessionId)),
        });
      }
    }
  }

  const lessons = [...merged.entries()].map(([sessionId, meta]) => ({
    sessionId,
    classLabel: meta.classLabel ?? null,
    createdAt: meta.createdAt ?? null,
    giftCardCount: meta.giftCardCount,
    active: meta.active,
  }));

  lessons.sort((a, b) => {
    const ta = a.createdAt == null ? '' : String(a.createdAt);
    const tb = b.createdAt == null ? '' : String(b.createdAt);
    if (ta !== tb) return tb.localeCompare(ta);
    return b.giftCardCount - a.giftCardCount;
  });

  return lessons;
}