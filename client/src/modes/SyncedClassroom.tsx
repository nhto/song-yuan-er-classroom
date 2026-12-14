import { useCallback, useEffect, useRef, useState } from 'react';
import { ClassroomApp } from '../classroom/ClassroomApp';
import {
  applyAskReleased,
  applyInteractionGates,
  applySyncedPanel,
  applySyncedImgStep,
  applySyncedAnalysisUi,
  applySyncedStructureMapUi,
  applySyncedQuizStage,
  applySyncedGiftStep,
  installClassroomBridge,
  syncTeacherReleaseAskButton,
  syncTeacherNextStepButton,
  syncTeacherStartQuizButton,
  syncTeacherGiftAdvanceButton,
  teardownClassroomBridge,
} from '../session/classroomBridge';
import type {
  AnalysisUiState,
  StructureMapUiState,
  ClassroomRole,
  InteractionType,
  SessionState,
  SubmitPayload,
} from '../session/types';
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
    applySyncedImgStep(state.imgStep);
    applySyncedAnalysisUi(state.analysisUi);
    applySyncedStructureMapUi(state.structureMapUi);
    applySyncedQuizStage(state.quizStage);
    applySyncedGiftStep(state.giftStep);
    applyAskReleased(!!state.askReleased);
    applyInteractionGates(state.interactionGates);
    if (role === 'teacher') {
      syncTeacherReleaseAskButton();
      syncTeacherNextStepButton();
      syncTeacherStartQuizButton();
      syncTeacherGiftAdvanceButton();
    }
  }, [role]);

  const {
    connected,
    patchState,
    submitResponse,
    submitScoreDelta,
    submitWallLike,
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

  const handleTeacherImgStepChange = useCallback(
    (step: number) => {
      patchState({ imgStep: step });
    },
    [patchState],
  );

  const handleTeacherAnalysisPatch = useCallback(
    (patch: { imgStep?: number; analysisUi?: AnalysisUiState }) => {
      patchState(patch);
    },
    [patchState],
  );

  const handleTeacherStructureMapPatch = useCallback(
    (patch: { structureMapUi: StructureMapUiState }) => {
      patchState(patch);
    },
    [patchState],
  );

  const handleTeacherQuizStageChange = useCallback(
    (quizStage: boolean) => {
      patchState({ quizStage });
    },
    [patchState],
  );

  const handleTeacherGiftStepChange = useCallback(
    (step: number) => {
      patchState({ giftStep: step });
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

  const handleWallLike = useCallback(
    (responseId: string) => {
      submitWallLike(responseId);
    },
    [submitWallLike],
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

  const bridgeHandlersRef = useRef({
    handleTeacherPanelChange,
    handleTeacherImgStepChange,
    handleTeacherAnalysisPatch,
    handleTeacherStructureMapPatch,
    handleTeacherQuizStageChange,
    handleTeacherGiftStepChange,
    handleTeacherReleaseAsk,
    handleSubmitResponse,
    handleScoreDelta,
    handleWallLike,
    handleGiftRevoked,
  });
  bridgeHandlersRef.current = {
    handleTeacherPanelChange,
    handleTeacherImgStepChange,
    handleTeacherAnalysisPatch,
    handleTeacherStructureMapPatch,
    handleTeacherQuizStageChange,
    handleTeacherGiftStepChange,
    handleTeacherReleaseAsk,
    handleSubmitResponse,
    handleScoreDelta,
    handleWallLike,
    handleGiftRevoked,
  };

  useEffect(() => {
    if (!legacyReady) return;
    const h = bridgeHandlersRef.current;
    installClassroomBridge({
      role,
      displayId,
      interactionGates: sessionState?.interactionGates,
      askReleased: sessionState?.askReleased,
      onTeacherPanelChange:
        role === 'teacher' ? (panel) => h.handleTeacherPanelChange(panel) : undefined,
      onTeacherReleaseAsk: role === 'teacher' ? () => h.handleTeacherReleaseAsk() : undefined,
      onTeacherImgStepChange: role === 'teacher' ? (step) => h.handleTeacherImgStepChange(step) : undefined,
      onTeacherAnalysisPatch:
        role === 'teacher' ? (patch) => h.handleTeacherAnalysisPatch(patch) : undefined,
      onTeacherStructureMapPatch:
        role === 'teacher' ? (patch) => h.handleTeacherStructureMapPatch(patch) : undefined,
      onTeacherQuizStageChange:
        role === 'teacher' ? (quizStage) => h.handleTeacherQuizStageChange(quizStage) : undefined,
      onTeacherGiftStepChange:
        role === 'teacher' ? (step) => h.handleTeacherGiftStepChange(step) : undefined,
      onSubmitResponse: role === 'student' ? (body) => h.handleSubmitResponse(body) : undefined,
      onScoreDelta: role === 'student' ? (delta) => h.handleScoreDelta(delta) : undefined,
      onWallLike: role === 'student' ? (id) => h.handleWallLike(id) : undefined,
      onGiftRevoked: role === 'student' ? (ids) => h.handleGiftRevoked(ids) : undefined,
    });
    return () => teardownClassroomBridge();
  }, [legacyReady, role, displayId]);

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