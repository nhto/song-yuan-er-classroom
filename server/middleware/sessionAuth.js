import { resolveToken } from '../sessionStore.js';
import { cloudflareProxyEnabled, openRouterApiKey } from '../services/config.js';

/**
 * Resolve Bearer token from Authorization header into req.classroom.
 */
export function requireClassroomAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    res.status(401).json({ error: 'unauthorized', message: '缺少授權' });
    return;
  }
  const ctx = resolveToken(token);
  if (!ctx) {
    res.status(401).json({ error: 'unauthorized', message: '授權無效或已過期' });
    return;
  }
  req.classroom = ctx;
  next();
}

export function requireStudent(req, res, next) {
  if (!req.classroom || req.classroom.role !== 'student' || !req.classroom.student) {
    res.status(403).json({ error: 'student_only' });
    return;
  }
  next();
}

export function requireTeacher(req, res, next) {
  if (!req.classroom || req.classroom.role !== 'teacher') {
    res.status(403).json({ error: 'teacher_only' });
    return;
  }
  next();
}

/**
 * Students always pass. Teachers may call local OpenRouter AI routes for in-class preview.
 */
export function requireStudentOrLocalOpenRouterAi(req, res, next) {
  if (req.classroom?.role === 'student' && req.classroom.student) {
    next();
    return;
  }
  if (
    req.classroom?.role === 'teacher' &&
    !cloudflareProxyEnabled() &&
    openRouterApiKey()
  ) {
    req.classroom.aiTeacherPreview = true;
    next();
    return;
  }
  res.status(403).json({ error: 'student_only' });
}
