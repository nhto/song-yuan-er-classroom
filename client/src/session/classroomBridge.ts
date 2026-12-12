import { defaultInteractionGates } from './interactions';
import type { ClassroomRole, InteractionGates, InteractionType, SubmitPayload } from './types';

export type ClassroomBridgeOptions = {
  role: ClassroomRole;
  displayId?: string | null;
  onTeacherPanelChange?: (panel: number) => void;
  onSubmitResponse?: (body: SubmitPayload) => void;
  onScoreDelta?: (delta: number) => void;
  onGiftRevoked?: (displayIds: string[]) => void;
  interactionGates?: InteractionGates;
};

declare global {
  interface Window {
    __CLASSROOM_ROLE__?: ClassroomRole;
    __CLASSROOM_DISPLAY_ID__?: string;
    __classroomGoPanel?: (i: number, opts?: { fromSync?: boolean }) => void;
    __classroomBridge?: {
      interactionGates: InteractionGates;
      onPanelChange?: (panel: number) => void;
      onSubmitResponse?: (body: SubmitPayload) => void;
      onScoreDelta?: (delta: number) => void;
    };
    __classroomOnGiftRevoked?: (payload: { displayIds?: string[] }) => void;
    classroomApplyServerScore?: (total: number) => void;
  }
}

const GATE_CLASS_PREFIX = 'student-gate-';

export function installClassroomBridge(options: ClassroomBridgeOptions) {
  const gates = options.interactionGates ?? defaultInteractionGates();
  window.__CLASSROOM_ROLE__ = options.role;
  if (options.displayId) window.__CLASSROOM_DISPLAY_ID__ = options.displayId;
  window.__classroomBridge = {
    interactionGates: { ...gates },
    onPanelChange: options.role === 'teacher' ? options.onTeacherPanelChange : undefined,
    onSubmitResponse: options.role === 'student' ? options.onSubmitResponse : undefined,
    onScoreDelta: options.role === 'student' ? options.onScoreDelta : undefined,
  };
  if (options.role === 'student' && options.onGiftRevoked) {
    window.__classroomOnGiftRevoked = (payload) => {
      options.onGiftRevoked?.(payload.displayIds || []);
    };
  } else {
    delete window.__classroomOnGiftRevoked;
  }

  if (options.role === 'student') {
    document.body.classList.add('student-session');
    const resetAsk = (window as unknown as { classroomResetStudentAskUnlock?: () => void })
      .classroomResetStudentAskUnlock;
    if (typeof resetAsk === 'function') resetAsk();
  } else {
    document.body.classList.remove('student-session');
    const syncAsk = (window as unknown as { syncStudentAskControls?: () => void }).syncStudentAskControls;
    if (typeof syncAsk === 'function') syncAsk();
  }
  applyInteractionGates(gates);
  const syncAsk = (window as unknown as { syncStudentAskControls?: () => void }).syncStudentAskControls;
  if (typeof syncAsk === 'function') syncAsk();
}

export function applyInteractionGates(gates: InteractionGates) {
  if (window.__classroomBridge) {
    window.__classroomBridge.interactionGates = { ...gates };
  }
  const mount = document.getElementById('classroom-mount');
  if (!mount || window.__CLASSROOM_ROLE__ !== 'student') return;
  for (const type of Object.keys(defaultInteractionGates()) as InteractionType[]) {
    mount.classList.toggle(`${GATE_CLASS_PREFIX}${type}`, !!gates[type]);
  }
}

export function applySyncedPanel(panel: number) {
  if (typeof window.__classroomGoPanel === 'function') {
    window.__classroomGoPanel(panel, { fromSync: true });
  }
}

export function teardownClassroomBridge() {
  document.body.classList.remove('student-session');
  const mount = document.getElementById('classroom-mount');
  if (mount) {
    for (const el of mount.classList) {
      if (el.startsWith(GATE_CLASS_PREFIX)) mount.classList.remove(el);
    }
  }
  delete window.__CLASSROOM_ROLE__;
  delete window.__CLASSROOM_DISPLAY_ID__;
  delete window.__classroomBridge;
  delete window.__classroomGoPanel;
  delete window.__classroomOnGiftRevoked;
}