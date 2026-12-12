/** Lightweight classroom content filter (Worker + Express local fallback). */

const BLOCKED = [
  /自殺|自殘|他殺/,
  /色情|裸体|性交/,
  /毒品|吸毒|販毒/,
  /炸彈|炸藥|槍支|殺人/,
];

/**
 * @param {...string} texts
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function filterSensitive(...texts) {
  const joined = texts.map((t) => String(t || '')).join('\n');
  if (!joined.trim()) return { ok: true };
  for (const re of BLOCKED) {
    if (re.test(joined)) {
      return { ok: false, error: 'sensitive_content' };
    }
  }
  return { ok: true };
}
