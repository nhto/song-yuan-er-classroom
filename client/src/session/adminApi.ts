import {
  downloadGiftCardsJpegZipFromHtml,
  downloadGiftCardsPrintFromHtml,
} from './giftApi';

const STORAGE_KEY = 'classroom.admin.passkey';

export type AdminLessonRow = {
  sessionId: string;
  classLabel: string | null;
  createdAt: string | null;
  giftCardCount: number;
  active: boolean;
};

export function getStoredAdminPasskey(): string {
  return sessionStorage.getItem(STORAGE_KEY) || '';
}

export function setStoredAdminPasskey(passkey: string) {
  sessionStorage.setItem(STORAGE_KEY, passkey);
}

export function clearStoredAdminPasskey() {
  sessionStorage.removeItem(STORAGE_KEY);
}

function adminHeaders(passkey?: string) {
  const key = (passkey ?? getStoredAdminPasskey()).trim();
  if (!key) throw new Error('missing_admin_passkey');
  return {
    'Content-Type': 'application/json',
    'X-Admin-Passkey': key,
  };
}

export async function verifyAdminPasskey(passkey: string): Promise<void> {
  const res = await fetch('/api/admin/verify', {
    method: 'POST',
    headers: adminHeaders(passkey),
    body: JSON.stringify({ passkey }),
  });
  if (res.status === 401) throw new Error('admin_forbidden');
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error || res.statusText);
  }
}

export async function fetchAdminLessons(passkey?: string): Promise<AdminLessonRow[]> {
  const res = await fetch('/api/admin/lessons', {
    headers: adminHeaders(passkey),
  });
  if (res.status === 401) throw new Error('admin_forbidden');
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText);
  return (data as { lessons?: AdminLessonRow[] }).lessons || [];
}

async function fetchAdminExportHtml(
  sessionId: string,
  endpoint: 'pdf' | 'wall-jpeg',
): Promise<string> {
  const res = await fetch(`/api/admin/lessons/${encodeURIComponent(sessionId)}/gift-cards/${endpoint}`, {
    method: 'POST',
    headers: adminHeaders(),
    body: '{}',
  });
  if (res.status === 401) throw new Error('admin_forbidden');
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error || res.statusText);
  }
  return res.text();
}

export async function adminDownloadLessonPdf(sessionId: string) {
  const html = await fetchAdminExportHtml(sessionId, 'pdf');
  await downloadGiftCardsPrintFromHtml(sessionId, html);
}

export async function adminDownloadLessonJpegZip(sessionId: string) {
  const html = await fetchAdminExportHtml(sessionId, 'wall-jpeg');
  await downloadGiftCardsJpegZipFromHtml(sessionId, html);
}