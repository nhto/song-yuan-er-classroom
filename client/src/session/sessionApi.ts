import type { CreateSessionResponse, JoinSessionResponse } from './types';

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    const d = data as { message?: string; error?: string };
    const msg = d.message || d.error || res.statusText;
    throw new Error(msg);
  }
  return data as T;
}

export async function createSession(classLabel: string): Promise<CreateSessionResponse> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ classLabel: classLabel.trim() }),
  });
  return parseJson(res);
}

export async function joinSession(
  sessionId: string,
  studentNo: string,
): Promise<JoinSessionResponse> {
  const res = await fetch(`/api/sessions/${sessionId}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentNo }),
  });
  return parseJson(res);
}

export async function fetchSessionInfo(sessionId: string) {
  const res = await fetch(`/api/sessions/${sessionId}`);
  return parseJson<{ sessionId: string; classLabel: string; studentCount: number }>(res);
}