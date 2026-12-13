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

function absolutizeAssetUrls(doc: Document) {
  const origin = window.location.origin;
  doc.querySelectorAll('img[src]').forEach((node) => {
    const img = node as HTMLImageElement;
    const raw = img.getAttribute('src') || '';
    if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) return;
    try {
      img.src = new URL(raw, origin).href;
    } catch {
      /* keep original */
    }
  });
}

function waitForImages(doc: Document, timeoutMs = 15000): Promise<void> {
  return new Promise((resolve) => {
    const imgs = Array.from(doc.querySelectorAll('img'));
    if (!imgs.length) {
      resolve();
      return;
    }
    let pending = 0;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const done = () => {
      pending -= 1;
      if (pending <= 0) finish();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    imgs.forEach((img) => {
      if (img.complete && img.naturalWidth > 0) return;
      pending += 1;
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
    if (pending === 0) finish();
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

/**
 * Render print HTML to PDF page-by-page (avoids html2pdf blank pages).
 */
export async function downloadGiftCardsPrint(ids?: string[]) {
  const { sessionId, html } = await fetchPrintHtml(ids);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('title', '贈言卡列印');
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    iframe.remove();
    throw new Error('print_frame_failed');
  }

  const withBase = html.replace(
    '<head>',
    `<head><base href="${window.location.origin}/" />`,
  );
  doc.open();
  doc.write(withBase);
  doc.close();

  absolutizeAssetUrls(doc);
  await waitForImages(doc);

  try {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);

    const pages = Array.from(doc.querySelectorAll('.page')) as HTMLElement[];
    if (!pages.length) throw new Error('print_pages_missing');

    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const canvas = await html2canvas(page, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: page.offsetWidth,
        height: page.offsetHeight,
        windowWidth: page.scrollWidth,
        windowHeight: page.scrollHeight,
      });
      const img = canvas.toDataURL('image/jpeg', 0.93);
      if (i > 0) pdf.addPage();
      pdf.addImage(img, 'JPEG', 0, 0, pageW, pageH);
    }

    pdf.save(`gift-cards-${sessionId}.pdf`);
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
