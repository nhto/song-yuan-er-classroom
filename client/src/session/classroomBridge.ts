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
  askReleased?: boolean;
  onTeacherReleaseAsk?: () => void;
  onTeacherImgStepChange?: (step: number) => void;
};

declare global {
  interface Window {
    __CLASSROOM_ROLE__?: ClassroomRole;
    __CLASSROOM_DISPLAY_ID__?: string;
    __classroomGoPanel?: (i: number, opts?: { fromSync?: boolean }) => void;
    __classroomBridge?: {
      interactionGates: InteractionGates;
      askReleased?: boolean;
      onPanelChange?: (panel: number) => void;
      onReleaseAsk?: () => void;
      onImgStepChange?: (step: number) => void;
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
    askReleased: !!options.askReleased,
    onPanelChange: options.role === 'teacher' ? options.onTeacherPanelChange : undefined,
    onReleaseAsk: options.role === 'teacher' ? options.onTeacherReleaseAsk : undefined,
    onImgStepChange: options.role === 'teacher' ? options.onTeacherImgStepChange : undefined,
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

  if (options.role === 'teacher' || options.role === 'student') {
    document.body.classList.add('classroom-synced');
  } else {
    document.body.classList.remove('classroom-synced');
  }
  if (options.role === 'student') {
    document.body.classList.add('student-session');
    document.body.classList.remove('teacher-session');
  } else if (options.role === 'teacher') {
    document.body.classList.add('teacher-session');
    document.body.classList.remove('student-session');
  } else {
    document.body.classList.remove('student-session', 'teacher-session');
  }
  applyInteractionGates(gates);
  applyAskReleased(!!options.askReleased);
  syncTeacherReleaseAskButton();
  syncTeacherNextStepButton();
}

export function applyAskReleased(released: boolean) {
  if (window.__classroomBridge) {
    window.__classroomBridge.askReleased = released;
  }
  const mount = document.getElementById('classroom-mount');
  if (!mount || window.__CLASSROOM_ROLE__ !== 'student') return;
  mount.classList.toggle('student-ask-released', released);
}

export function syncTeacherNextStepButton() {
  const fn = (window as unknown as { syncTeacherNextStepButton?: () => void }).syncTeacherNextStepButton;
  if (typeof fn === 'function') fn();
}

export function syncTeacherReleaseAskButton() {
  const btn = document.getElementById('btnTeacherReleaseAsk');
  if (!btn) return;
  if (window.__CLASSROOM_ROLE__ !== 'teacher') return;
  const released = !!window.__classroomBridge?.askReleased;
  btn.toggleAttribute('disabled', released);
  btn.textContent = released ? '已開放學生作答' : '開放學生作答';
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

export function applySyncedImgStep(step: number | undefined) {
  if (typeof step !== 'number') return;
  const fn = (window as unknown as { __classroomApplyImgStep?: (s: number) => void }).__classroomApplyImgStep;
  if (typeof fn === 'function') fn(step);
}

export function teardownClassroomBridge() {
  document.body.classList.remove('student-session', 'teacher-session', 'classroom-synced');
  const mount = document.getElementById('classroom-mount');
  if (mount) {
    mount.classList.remove('student-ask-released');
    for (const el of mount.classList) {
      if (el.startsWith(GATE_CLASS_PREFIX)) mount.classList.remove(el);
    }
  }
  delete window.__CLASSROOM_ROLE__;
  delete window.__CLASSROOM_DISPLAY_ID__;
  delete window.__classroomBridge;
  delete window.__classroomOnGiftRevoked;
}