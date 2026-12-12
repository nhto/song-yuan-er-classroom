import { ClassroomAuthGate } from '../session/ClassroomAuthGate';
import { SyncedClassroom } from '../modes/SyncedClassroom';

export function TeacherClassroomPage() {
  return (
    <ClassroomAuthGate role="teacher">
      {({ token, studentCount }) => (
        <SyncedClassroom role="teacher" token={token} initialStudentCount={studentCount} />
      )}
    </ClassroomAuthGate>
  );
}