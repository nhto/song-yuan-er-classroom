import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { ClassroomRole, SessionState, StudentResponse, SubmitPayload } from './types';

type UseSessionSocketOptions = {
  role: ClassroomRole;
  token: string | null;
  onState: (state: SessionState) => void;
  enabled?: boolean;
};

export function useSessionSocket({ role, token, onState, enabled = true }: UseSessionSocketOptions) {
  const [connected, setConnected] = useState(false);
  const [responses, setResponses] = useState<StudentResponse[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const onStateRef = useRef(onState);
  onStateRef.current = onState;

  useEffect(() => {
    if (!enabled || role === 'solo' || !token) return;

    const socket = io({
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('sync:state', (state: SessionState) => {
      onStateRef.current(state);
    });
    socket.on('sync:responses', (list: StudentResponse[]) => {
      setResponses(Array.isArray(list) ? list : []);
    });
    socket.on('response:new', (item: StudentResponse) => {
      setResponses((prev) => [...prev, item]);
    });
    socket.on('session:student_joined', (payload: { studentCount?: number }) => {
      if (typeof payload?.studentCount === 'number') {
        setStudentCount(payload.studentCount);
      }
    });
    socket.on('submit:error', (payload: { error?: string }) => {
      const code = payload?.error;
      const msg =
        code === 'interaction_closed'
          ? '老師已截止此互動'
          : code === 'already_submitted'
            ? '你已提交過贈言卡'
            : '提交失敗，請稍後再試';
      window.dispatchEvent(new CustomEvent('classroom:toast', { detail: msg }));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [enabled, role, token]);

  const patchState = useCallback((patch: Partial<SessionState>) => {
    if (role !== 'teacher') return;
    socketRef.current?.emit('teacher:patch', patch);
  }, [role]);

  const submitResponse = useCallback(
    (body: SubmitPayload) => {
      if (role !== 'student') return;
      socketRef.current?.emit('student:submit', body);
    },
    [role],
  );

  return { connected, patchState, submitResponse, responses, studentCount, setStudentCount };
}