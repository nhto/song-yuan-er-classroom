import { useCallback, useEffect, useState } from 'react';
import { ClassroomApp } from '../classroom/ClassroomApp';
import {
  applyAskReleased,
  applyInteractionGates,
  applySyncedPanel,
  installClassroomBridge,
  syncTeacherReleaseAskButton,
  syncTeacherNextStepButton,
  teardownClassroomBridge,
} from '../session/classroomBridge';
import type { ClassroomRole, InteractionType, SessionState, SubmitPayload } from '../session/types';
import { useSessionSocket } from '../session/useSessionSocket';
import { getDisplayId } from '../session/sessionStorage';
import { LiveDashboard } from '../teacher/LiveDashboard';
import { TeacherLessonQrButton } from '../teacher/TeacherLessonQrButton';
import { defaultInteractionGates } from '../session/interactions';

type SyncedClassroomProps = {
  role: ClassroomRole;
  token: string;
  badge?: string;
  initialStudentCount?: number;
};

export function SyncedClassroom({ role, token, badge, initialStudentCount }: SyncedClassroomProps) {
  const [legacyReady, setLegacyReady] = useState(false);
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const displayId = role === 'student' ? getDisplayId() : null;

  const onState = useCallback((state: SessionState) => {
    setSessionState(state);
    applySyncedPanel(state.panel);
    applyAskReleased(!!state.askReleased);
    if (role === 'student') {
      applyInteractionGates(state.interactionGates);
    } else if (role === 'teacher') {
      syncTeacherReleaseAskButton();
      syncTeacherNextStepButton();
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
    if (role !== 'teacher' || initialStudentCount === undefined) return;
    setStudentCount(initialStudentCount);
  }, [role, initialStudentCount, setStudentCount]);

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

  const handleTeacherReleaseAsk = useCallback(() => {
    patchState({
      askReleased: true,
      interactionGates: {
        ...defaultInteractionGates(),
        ...sessionState?.interactionGates,
        ask: true,
      },
    });
  }, [patchState, sessionState?.interactionGates]);

  useEffect(() => {
    if (!legacyReady) return;
    installClassroomBridge({
      role,
      displayId,
      interactionGates: sessionState?.interactionGates,
      askReleased: sessionState?.askReleased,
      onTeacherPanelChange: role === 'teacher' ? handleTeacherPanelChange : undefined,
      onTeacherReleaseAsk: role === 'teacher' ? handleTeacherReleaseAsk : undefined,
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
    sessionState?.askReleased,
    handleTeacherPanelChange,
    handleTeacherReleaseAsk,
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
          giftCardsEnabled={connected}
        />
      )}
      <ClassroomApp onLegacyReady={() => setLegacyReady(true)} />
    </>
  );
}