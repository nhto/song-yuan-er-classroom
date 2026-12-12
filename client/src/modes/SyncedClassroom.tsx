import { useCallback, useEffect, useState } from 'react';
import { ClassroomApp } from '../classroom/ClassroomApp';
import {
  applyInteractionGates,
  applySyncedPanel,
  installClassroomBridge,
  teardownClassroomBridge,
} from '../session/classroomBridge';
import type { ClassroomRole, InteractionType, SessionState, SubmitPayload } from '../session/types';
import { useSessionSocket } from '../session/useSessionSocket';
import { getDisplayId, getSessionId } from '../session/sessionStorage';
import { fetchSessionInfo } from '../session/sessionApi';
import { LiveDashboard } from '../teacher/LiveDashboard';
import { TeacherLessonQrButton } from '../teacher/TeacherLessonQrButton';
import { defaultInteractionGates } from '../session/interactions';

type SyncedClassroomProps = {
  role: ClassroomRole;
  token: string;
  badge?: string;
};

export function SyncedClassroom({ role, token, badge }: SyncedClassroomProps) {
  const [legacyReady, setLegacyReady] = useState(false);
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const displayId = role === 'student' ? getDisplayId() : null;

  const onState = useCallback((state: SessionState) => {
    setSessionState(state);
    applySyncedPanel(state.panel);
    if (role === 'student') {
      applyInteractionGates(state.interactionGates);
    }
  }, [role]);

  const {
    connected,
    patchState,
    submitResponse,
    submitScoreDelta,
    responses,
    studentCount,
    setStudentCount,
  } = useSessionSocket({
    role,
    token,
    onState,
    enabled: legacyReady,
  });

  useEffect(() => {
    if (role !== 'teacher') return;
    const sessionId = getSessionId();
    if (!sessionId) return;
    fetchSessionInfo(sessionId)
      .then((d) => setStudentCount(d.studentCount))
      .catch(() => {});
  }, [role, setStudentCount]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail;
      const t = (window as unknown as { toast?: (s: string) => void }).toast;
      if (msg && typeof t === 'function') t(msg);
    };
    window.addEventListener('classroom:toast', onToast as EventListener);
    return () => window.removeEventListener('classroom:toast', onToast as EventListener);
  }, []);

  const handleTeacherPanelChange = useCallback(
    (panel: number) => {
      patchState({ panel });
    },
    [patchState],
  );

  const handleSubmitResponse = useCallback(
    (body: SubmitPayload) => {
      submitResponse(body);
    },
    [submitResponse],
  );

  const handleScoreDelta = useCallback(
    (delta: number) => {
      submitScoreDelta(delta);
    },
    [submitScoreDelta],
  );

  const handleGiftRevoked = useCallback((displayIds: string[]) => {
    const unlock = (window as unknown as { classroomUnlockGiftAfterRevoke?: (ids: string[]) => void })
      .classroomUnlockGiftAfterRevoke;
    if (typeof unlock === 'function') unlock(displayIds);
  }, []);

  useEffect(() => {
    if (!legacyReady) return;
    installClassroomBridge({
      role,
      displayId,
      interactionGates: sessionState?.interactionGates,
      onTeacherPanelChange: role === 'teacher' ? handleTeacherPanelChange : undefined,
      onSubmitResponse: role === 'student' ? handleSubmitResponse : undefined,
      onScoreDelta: role === 'student' ? handleScoreDelta : undefined,
      onGiftRevoked: role === 'student' ? handleGiftRevoked : undefined,
    });
    return () => teardownClassroomBridge();
  }, [
    legacyReady,
    role,
    displayId,
    sessionState?.interactionGates,
    handleTeacherPanelChange,
    handleSubmitResponse,
    handleScoreDelta,
    handleGiftRevoked,
  ]);

  const handleToggleGate = useCallback(
    (type: InteractionType, open: boolean) => {
      patchState({
        interactionGates: {
          ...defaultInteractionGates(),
          ...sessionState?.interactionGates,
          [type]: open,
        },
      });
    },
    [patchState, sessionState?.interactionGates],
  );

  const statusLabel =
    role === 'teacher'
      ? connected
        ? '課堂已連線 · 由老師操控關卡'
        : '正在連線課堂…'
      : connected
        ? `已同步 · ${displayId || badge || '學生'}`
        : '正在同步老師畫面…';

  return (
    <>
      <div className="session-status-bar" role="status">
        <span className="session-status-bar__label">{statusLabel}</span>
        {role === 'teacher' && <TeacherLessonQrButton />}
        {role === 'student' && displayId && (
          <span className="session-id-badge">學號 {displayId}</span>
        )}
      </div>
      {role === 'teacher' && (
        <LiveDashboard
          sessionState={sessionState}
          responses={responses}
          studentCount={studentCount}
          onToggleGate={handleToggleGate}
        />
      )}
      <ClassroomApp onLegacyReady={() => setLegacyReady(true)} />
    </>
  );
}