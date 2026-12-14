/**
 * D1 helpers for quotas and gift cards.
 * @typedef {import('@cloudflare/workers-types').D1Database} D1Database
 */

/**
 * @param {D1Database} db
 * @param {string} sessionId
 * @param {string} studentId
 * @param {'illustration' | 'quatrain'} kind
 */
export async function getGenerationCount(db, sessionId, studentId, kind) {
  const row = await db
    .prepare(
      `SELECT count FROM ai_generations
       WHERE session_id = ? AND student_id = ? AND kind = ?`,
    )
    .bind(sessionId, studentId, kind)
    .first();
  return row ? Number(row.count) || 0 : 0;
}

/**
 * Increment quota counter (insert or update).
 * @param {D1Database} db
 * @param {string} sessionId
 * @param {string} studentId
 * @param {'illustration' | 'quatrain'} kind
 * @param {number} next
 */
export async function setGenerationCount(db, sessionId, studentId, kind, next) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO ai_generations (id, session_id, student_id, kind, count, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(session_id, student_id, kind) DO UPDATE SET
         count = excluded.count,
         updated_at = excluded.updated_at`,
    )
    .bind(id, sessionId, studentId, kind, next, now)
    .run();
}

/**
 * @param {D1Database} db
 * @param {object} card
 */
export async function insertGiftCard(db, card) {
  await db
    .prepare(
      `INSERT INTO gift_cards (
         id, session_id, student_id, display_id,
         to_name, from_name, message, item_name,
         art_url, poem_lines, html_snapshot, submitted_at, deleted_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    )
    .bind(
      card.id,
      card.sessionId,
      card.studentId,
      card.displayId,
      card.toName,
      card.fromName,
      card.message,
      card.itemName,
      card.artUrl,
      JSON.stringify(card.poemLines || []),
      card.htmlSnapshot || null,
      card.submittedAt,
    )
    .run();
}

/**
 * @param {D1Database} db
 * @param {string} sessionId
 * @param {string} studentId
 */
export async function findActiveGiftCard(db, sessionId, studentId) {
  return db
    .prepare(
      `SELECT * FROM gift_cards
       WHERE session_id = ? AND student_id = ? AND deleted_at IS NULL
       LIMIT 1`,
    )
    .bind(sessionId, studentId)
    .first();
}

/**
 * @param {D1Database} db
 * @param {string} sessionId
 */
/**
 * @param {D1Database} db
 */
export async function listGiftCardSessionSummaries(db) {
  const { results } = await db
    .prepare(
      `SELECT session_id, COUNT(*) AS gift_card_count, MAX(submitted_at) AS last_submitted_at
       FROM gift_cards
       WHERE deleted_at IS NULL
       GROUP BY session_id`,
    )
    .all();
  return (results || []).map((row) => ({
    sessionId: row.session_id,
    giftCardCount: Number(row.gift_card_count) || 0,
    lastSubmittedAt: row.last_submitted_at || null,
  }));
}

/**
 * @param {D1Database} db
 * @param {string} sessionId
 */
export async function listGiftCards(db, sessionId) {
  const { results } = await db
    .prepare(
      `SELECT id, session_id, student_id, display_id,
              to_name, from_name, message, item_name,
              art_url, poem_lines, html_snapshot, submitted_at
       FROM gift_cards
       WHERE session_id = ? AND deleted_at IS NULL
       ORDER BY submitted_at DESC`,
    )
    .bind(sessionId)
    .all();
  return (results || []).map(mapGiftRow);
}

/**
 * @param {Record<string, unknown>} row
 */
/**
 * @param {D1Database} db
 * @param {string} sessionId
 * @param {string[]} ids
 */
export async function softDeleteGiftCards(db, sessionId, ids) {
  if (!ids.length) return { deleted: [], displayIds: [] };
  const placeholders = ids.map(() => '?').join(',');
  const now = new Date().toISOString();
  const rows = await db
    .prepare(
      `SELECT student_id, display_id FROM gift_cards
       WHERE session_id = ? AND deleted_at IS NULL AND id IN (${placeholders})`,
    )
    .bind(sessionId, ...ids)
    .all();
  const displayIds = (rows.results || []).map((r) => r.display_id || r.student_id);
  await db
    .prepare(
      `UPDATE gift_cards SET deleted_at = ?
       WHERE session_id = ? AND deleted_at IS NULL AND id IN (${placeholders})`,
    )
    .bind(now, sessionId, ...ids)
    .run();
  return { deleted: ids, displayIds };
}

export function mapGiftRow(row) {
  let poemLines = [];
  try {
    poemLines = JSON.parse(String(row.poem_lines || '[]'));
  } catch {
    poemLines = [];
  }
  return {
    id: row.id,
    sessionId: row.session_id,
    studentId: row.student_id,
    displayId: row.display_id,
    toName: row.to_name,
    fromName: row.from_name,
    message: row.message,
    itemName: row.item_name,
    artUrl: row.art_url,
    poemLines,
    htmlSnapshot: row.html_snapshot || null,
    submittedAt: row.submitted_at,
  };
}
