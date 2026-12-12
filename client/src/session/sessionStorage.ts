const TEACHER_TOKEN = 'classroom.teacherToken';
const STUDENT_TOKEN = 'classroom.studentToken';
const SESSION_ID = 'classroom.sessionId';
const DISPLAY_ID = 'classroom.displayId';
const CLASS_LABEL = 'classroom.classLabel';

export function saveTeacherSession(sessionId: string, teacherToken: string, classLabel?: string) {
  sessionStorage.setItem(SESSION_ID, sessionId);
  sessionStorage.setItem(TEACHER_TOKEN, teacherToken);
  if (classLabel) sessionStorage.setItem(CLASS_LABEL, classLabel);
  sessionStorage.removeItem(STUDENT_TOKEN);
  sessionStorage.removeItem(DISPLAY_ID);
}

export function saveStudentSession(sessionId: string, studentToken: string, displayId: string) {
  sessionStorage.setItem(SESSION_ID, sessionId);
  sessionStorage.setItem(STUDENT_TOKEN, studentToken);
  sessionStorage.setItem(DISPLAY_ID, displayId);
  sessionStorage.removeItem(TEACHER_TOKEN);
}

export function getTeacherToken() {
  return sessionStorage.getItem(TEACHER_TOKEN);
}

export function getStudentToken() {
  return sessionStorage.getItem(STUDENT_TOKEN);
}

export function getSessionId() {
  return sessionStorage.getItem(SESSION_ID);
}

export function getDisplayId() {
  return sessionStorage.getItem(DISPLAY_ID);
}

export function getClassLabel() {
  return sessionStorage.getItem(CLASS_LABEL);
}

export function clearSessionAuth() {
  sessionStorage.removeItem(TEACHER_TOKEN);
  sessionStorage.removeItem(STUDENT_TOKEN);
  sessionStorage.removeItem(SESSION_ID);
  sessionStorage.removeItem(DISPLAY_ID);
  sessionStorage.removeItem(CLASS_LABEL);
}