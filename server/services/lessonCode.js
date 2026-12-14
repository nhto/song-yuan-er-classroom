export function normalizeLessonCode(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();
}

/** @returns {{ ok: true, code: string } | { ok: false, error: string }} */
export function validateLessonCode(raw) {
  const code = normalizeLessonCode(raw);
  if (!code) return { ok: false, error: 'lesson_code_required' };
  if (code.length < 4 || code.length > 16) return { ok: false, error: 'lesson_code_length' };
  if (!/^[a-z0-9]+$/.test(code)) return { ok: false, error: 'lesson_code_format' };
  return { ok: true, code };
}

export const LESSON_CODE_ERROR_MESSAGES = {
  lesson_code_required: '請輸入課堂代碼',
  lesson_code_length: '課堂代碼須為 4–16 個英文字母或數字',
  lesson_code_format: '課堂代碼只能使用英文字母與數字（不含空格或符號）',
  lesson_code_taken: '此課堂代碼已被使用，請換一個',
};