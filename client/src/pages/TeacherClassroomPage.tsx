import { Navigate } from 'react-router-dom';
import { SyncedClassroom } from '../modes/SyncedClassroom';
import { getTeacherToken } from '../session/sessionStorage';

export function TeacherClassroomPage() {
  const token = getTeacherToken();
  if (!token) {
    return <Navigate to="/teacher" replace />;
  }
  return <SyncedClassroom role="teacher" token={token} />;
}