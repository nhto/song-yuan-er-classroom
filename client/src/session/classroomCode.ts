export function normalizeClassroomCode(raw: string) {
  return raw.trim().replace(/\s+/g, '').toLowerCase();
}