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
  htmlSnapshot?: string | null;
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

async function fetchPrintHtml(ids?: string[]): Promise<{ sessionId: string; html: string }> {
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
  return { sessionId, html };
}

function waitForImages(doc: Document, timeoutMs = 12000): Promise<void> {
  return new Promise((resolve) => {
    const imgs = Array.from(doc.querySelectorAll('img'));
    if (!imgs.length) {
      resolve();
      return;
    }
    let pending = 0;
    const done = () => {
      pending -= 1;
      if (pending <= 0) resolve();
    };
    const timer = window.setTimeout(resolve, timeoutMs);
    imgs.forEach((img) => {
      if (img.complete) return;
      pending += 1;
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
    if (pending === 0) {
      window.clearTimeout(timer);
      resolve();
    }
  });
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
  const { sessionId, html } = await fetchPrintHtml(ids);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('title', '贈言卡列印');
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    throw new Error('print_frame_failed');
  }

  doc.open();
  doc.write(html);
  doc.close();

  await waitForImages(doc);

  try {
    const mod = await import('html2pdf.js');
    const html2pdf = mod.default;
    const root = doc.body.querySelector('.print-root') || doc.body;
    await html2pdf()
      .set({
        margin: [0, 0, 0, 0],
        filename: `gift-cards-${sessionId}.pdf`,
        image: { type: 'jpeg', quality: 0.92 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          logging: false,
          windowWidth: root.scrollWidth,
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'], before: '.page', avoid: '.cell' },
      })
      .from(root)
      .save();
  } finally {
    iframe.remove();
  }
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