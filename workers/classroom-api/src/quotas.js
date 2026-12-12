/** Per-student-per-session AI generation quotas (P2). */

export const DEFAULT_LIMITS = {
  illustration: 2,
  quatrain: 3,
};

/**
 * @param {string} kind
 * @param {number} used
 * @param {{ illustration?: number, quatrain?: number }} [limits]
 */
export function checkQuota(kind, used, limits = DEFAULT_LIMITS) {
  const limit = Number(limits[kind] ?? DEFAULT_LIMITS[kind] ?? 0);
  const count = Number(used) || 0;
  if (!Number.isFinite(limit) || limit < 0) {
    return { ok: false, error: 'invalid_limit', used: count, limit: 0, remaining: 0 };
  }
  if (count >= limit) {
    return { ok: false, error: 'quota_exceeded', used: count, limit, remaining: 0 };
  }
  return { ok: true, used: count, limit, remaining: limit - count };
}

/**
 * @param {number} used
 */
export function nextCount(used) {
  return (Number(used) || 0) + 1;
}
