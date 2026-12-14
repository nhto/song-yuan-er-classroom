export function normalizeClassroomCode(raw: string) {
  return raw.trim().replace(/\s+/g, '').toLowerCase();
}

export type LessonCodeValidation = { ok: true; code: string } | { ok: false; message: string };

export function validateLessonCodeInput(raw: string): LessonCodeValidation {
  const code = normalizeClassroomCode(raw);
  if (!code) return { ok: false, message: '請輸入課堂代碼' };
  if (code.length < 4 || code.length > 16) {
    return { ok: false, message: '課堂代碼須為 4–16 個英文字母或數字' };
  }
  if (!/^[a-z0-9]+$/.test(code)) {
    return { ok: false, message: '課堂代碼只能使用英文字母與數字' };
  }
  return { ok: true, code };
}