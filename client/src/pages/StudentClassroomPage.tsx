import { Navigate } from 'react-router-dom';
import { SyncedClassroom } from '../modes/SyncedClassroom';
import { getSessionId, getStudentToken } from '../session/sessionStorage';

export function StudentClassroomPage() {
  const token = getStudentToken();
  const sessionId = getSessionId();
  if (!token) {
    if (sessionId) {
      return <Navigate to={`/join/${sessionId}`} replace />;
    }
    return <Navigate to="/" replace />;
  }
  return <SyncedClassroom role="student" token={token} />;
}