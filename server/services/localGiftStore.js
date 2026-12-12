import crypto from 'node:crypto';
import { checkQuota, nextCount, DEFAULT_LIMITS } from '../../workers/classroom-api/src/quotas.js';
import { filterSensitive } from '../../workers/classroom-api/src/sensitive.js';

/**
 * In-memory gift cards + AI quotas when USE_CLOUDFLARE_AI=0
 * (local / Render without Worker). Mirrors D1 semantics for tests & demos.
 */

const giftCards = new Map(); // key: `${sessionId}\t${studentId}` -> card
const giftBySession = new Map(); // sessionId -> card[]
const generations = new Map(); // `${sessionId}\t${studentId}\t${kind}` -> count

function genKey(sessionId, studentId, kind) {
  return `${sessionId}\t${studentId}\t${kind}`;
}

function cardKey(sessionId, studentId) {
  return `${sessionId}\t${studentId}`;
}

export function resetLocalGiftStore() {
  giftCards.clear();
  giftBySession.clear();
  generations.clear();
}

export function getLocalGenerationCount(sessionId, studentId, kind) {
  return generations.get(genKey(sessionId, studentId, kind)) || 0;
}

export function bumpLocalGeneration(sessionId, studentId, kind) {
  const k = genKey(sessionId, studentId, kind);
  const next = nextCount(generations.get(k) || 0);
  generations.set(k, next);
  return next;
}

export function checkLocalQuota(sessionId, studentId, kind, limits = DEFAULT_LIMITS) {
  const used = getLocalGenerationCount(sessionId, studentId, kind);
  return checkQuota(kind, used, limits);
}

export function findLocalGiftCard(sessionId, studentId) {
  return giftCards.get(cardKey(sessionId, studentId)) || null;
}

export function listLocalGiftCards(sessionId, { studentId } = {}) {
  const list = giftBySession.get(sessionId) || [];
  const active = list.filter((c) => !c.deletedAt);
  if (studentId) return active.filter((c) => c.studentId === studentId);
  return [...active].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

/**
 * @param {object} input
 */
export function submitLocalGiftCard(input) {
  const {
    sessionId,
    studentId,
    displayId,
    toName,
    fromName,
    message,
    itemName,
    artUrl,
    poemLines,
    htmlSnapshot,
  } = input;

  if (!message || !itemName) {
    return { error: 'message_and_item_required', status: 400 };
  }
  const sens = filterSensitive(toName, fromName, message, itemName, (poemLines || []).join(''));
  if (!sens.ok) {
    return { error: sens.error, status: 400 };
  }
  if (findLocalGiftCard(sessionId, studentId)) {
    return { error: 'already_submitted', status: 409 };
  }

  const card = {
    id: crypto.randomUUID(),
    sessionId,
    studentId,
    displayId: displayId || studentId,
    toName: String(toName || ''),
    fromName: String(fromName || ''),
    message: String(message || ''),
    itemName: String(itemName || ''),
    artUrl: String(artUrl || ''),
    poemLines: Array.isArray(poemLines) ? poemLines.map((l) => String(l || '')) : [],
    htmlSnapshot: htmlSnapshot || null,
    submittedAt: new Date().toISOString(),
    deletedAt: null,
  };
  giftCards.set(cardKey(sessionId, studentId), card);
  const list = giftBySession.get(sessionId) || [];
  list.push(card);
  giftBySession.set(sessionId, list);
  return { giftCard: card, status: 201 };
}
