export type ClassroomRole = 'teacher' | 'student' | 'solo';

export type InteractionType = 'ask' | 'quiz' | 'match' | 'gift_card';

export type InteractionGates = Record<InteractionType, boolean>;

export type SessionState = {
  panel: number;
  visited: number[];
  interactionGates: InteractionGates;
  /** Teacher pressed「開放學生作答」on panel 1 */
  askReleased?: boolean;
  /** 品析詩情（關卡 6）子步驟 1–4，由老師操控 */
  imgStep?: number;
  /** 字詞·詩句（關卡 4）第二步問答，老師按下「開始字詞問答」後全班同步 */
  quizStage?: boolean;
};

export type StudentResponse = {
  id: string;
  sessionId: string;
  classLabel: string;
  studentNo: string;
  displayId: string;
  panel: number;
  type: InteractionType;
  payload: Record<string, unknown>;
  createdAt: string;
  likeCount?: number;
  likedByMe?: boolean;
};

export type WallLikeUpdate = {
  responseId: string;
  likeCount: number;
  likedByMe?: boolean;
  actorDisplayId?: string;
};

export type SubmitPayload = {
  type: InteractionType;
  panel: number;
  payload: Record<string, unknown>;
};

export type CreateSessionResponse = {
  sessionId: string;
  teacherToken: string;
  classLabel: string;
  joinUrl: string;
  joinPath: string;
};

export type JoinSessionResponse = {
  studentToken: string;
  displayId: string;
  sessionId: string;
  state: SessionState;
};