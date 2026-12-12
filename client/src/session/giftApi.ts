import { clearSessionAuth, getSessionId, getTeacherToken } from './sessionStorage';

export type GiftCardRecord = {
  id: string;
  displayId: string;
  studentId: string;
  toName: string;
  fromName: string;
  message: string;
  itemName: string;
  artUrl?: string;
  poemLines?: string[];
  submittedAt: string;
};

function authHeaders() {
  const token = getTeacherToken();
  if (!token) throw new Error('missing_teacher_token');
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function fetchGiftCards(): Promise<GiftCardRecord[]> {
  const sessionId = getSessionId();
  if (!sessionId) return [];
  const res = await fetch(`/api/sessions/${sessionId}/gift-cards`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (res.status === 401) {
    clearSessionAuth();
    window.location.assign('/teacher');
    throw new Error('session_expired');
  }
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data.giftCards || [];
}

export async function deleteGiftCards(ids: string[]) {
  const sessionId = getSessionId();
  if (!sessionId) throw new Error('missing_session');
  const res = await fetch(`/api/sessions/${sessionId}/gift-cards`, {
    method: 'DELETE',
    headers: authHeaders(),
    body: JSON.stringify({ ids }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data as { deleted: string[]; displayIds: string[] };
}

export async function downloadGiftCardsPrint(ids?: string[]) {
  const sessionId = getSessionId();
  if (!sessionId) throw new Error('missing_session');
  const res = await fetch(`/api/sessions/${sessionId}/gift-cards/pdf`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(ids?.length ? { ids } : {}),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error || res.statusText);
  }
  const html = await res.text();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gift-cards-${sessionId}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function fetchSessionReport() {
  const sessionId = getSessionId();
  if (!sessionId) throw new Error('missing_session');
  const res = await fetch(`/api/sessions/${sessionId}/report`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}