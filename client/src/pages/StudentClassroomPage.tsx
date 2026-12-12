import { Navigate } from 'react-router-dom';
import { SyncedClassroom } from '../modes/SyncedClassroom';
import { ClassroomAuthGate } from '../session/ClassroomAuthGate';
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
  return (
    <ClassroomAuthGate role="student">
      {({ token: validToken }) => <SyncedClassroom role="student" token={validToken} />}
    </ClassroomAuthGate>
  );
}