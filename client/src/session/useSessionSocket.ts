import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { ClassroomRole, SessionState, StudentResponse, SubmitPayload, WallLikeUpdate } from './types';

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
      const rows = Array.isArray(list) ? list : [];
      setResponses(rows);
      const syncWall = (window as unknown as { classroomSyncResponsesToWall?: (l: StudentResponse[]) => void })
        .classroomSyncResponsesToWall;
      if (typeof syncWall === 'function') syncWall(rows);
    });
    socket.on('response:new', (item: StudentResponse) => {
      setResponses((prev) => [...prev, item]);
      const appendWall = (window as unknown as { classroomAppendResponseToWall?: (r: StudentResponse) => void })
        .classroomAppendResponseToWall;
      if (typeof appendWall === 'function') appendWall(item);
    });
    socket.on('wall_like:updated', (payload: WallLikeUpdate) => {
      const apply = (window as unknown as { classroomApplyWallLikeUpdate?: (p: WallLikeUpdate) => void })
        .classroomApplyWallLikeUpdate;
      if (typeof apply === 'function') apply(payload);
    });
    socket.on('wall_like:error', (payload: { error?: string }) => {
      const code = payload?.error;
      const msg =
        code === 'cannot_like_own'
          ? '不能為自己的貼文點讚'
          : code === 'not_found'
            ? '找不到這則貼文'
            : '點讚失敗，請稍後再試';
      window.dispatchEvent(new CustomEvent('classroom:toast', { detail: msg }));
    });
    socket.on('session:student_joined', (payload: { studentCount?: number }) => {
      if (typeof payload?.studentCount === 'number') {
        setStudentCount(payload.studentCount);
      }
    });
    socket.on('sync:scores', (payload: { total?: number }) => {
      if (role === 'student' && typeof payload?.total === 'number') {
        const apply = (window as unknown as { classroomApplyServerScore?: (n: number) => void })
          .classroomApplyServerScore;
        if (typeof apply === 'function') apply(payload.total);
      }
    });
    socket.on('gift_card:revoked', (payload: { displayIds?: string[] }) => {
      const fn = (window as unknown as { __classroomOnGiftRevoked?: (p: { displayIds?: string[] }) => void })
        .__classroomOnGiftRevoked;
      if (typeof fn === 'function') fn(payload);
    });
    socket.on('session:ended', (payload: { message?: string }) => {
      const fn = (window as unknown as { classroomOnLessonEnded?: (p: { message?: string }) => void })
        .classroomOnLessonEnded;
      if (typeof fn === 'function') fn(payload || {});
      if (role === 'student') socket.disconnect();
    });

    socket.on('submit:error', (payload: { error?: string }) => {
      const code = payload?.error;
      const msg =
        code === 'interaction_closed'
          ? '老師已截止此互動'
          : code === 'ask_not_released'
            ? '請等老師按下「開放學生作答」'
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

  const submitScoreDelta = useCallback(
    (delta: number) => {
      if (role !== 'student' || !delta) return;
      socketRef.current?.emit('student:score_delta', { delta });
    },
    [role],
  );

  const submitWallLike = useCallback(
    (responseId: string) => {
      if (role !== 'student' || !responseId) return;
      socketRef.current?.emit('student:wall_like', { responseId });
    },
    [role],
  );

  const endLesson = useCallback(() => {
    if (role !== 'teacher') return;
    socketRef.current?.emit('teacher:end_lesson');
  }, [role]);

  return {
    connected,
    patchState,
    submitResponse,
    submitScoreDelta,
    submitWallLike,
    endLesson,
    responses,
    studentCount,
    setStudentCount,
  };
}