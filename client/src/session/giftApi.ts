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

async function fetchPrintHtml(
  endpoint: 'pdf' | 'wall-jpeg',
  ids?: string[],
): Promise<{ sessionId: string; html: string }> {
  const sessionId = getSessionId();
  if (!sessionId) throw new Error('missing_session');
  const res = await fetch(`/api/sessions/${sessionId}/gift-cards/${endpoint}`, {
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

function absolutizeImages(doc: Document) {
  const origin = window.location.origin;
  doc.querySelectorAll('img[src^="/"]').forEach((img) => {
    const src = img.getAttribute('src');
    if (src) img.setAttribute('src', `${origin}${src}`);
  });
}

async function loadExportFrame(html: string): Promise<{ doc: Document; iframe: HTMLIFrameElement }> {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('title', '贈言卡匯出');
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:560px;height:2400px;border:0;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    iframe.remove();
    throw new Error('print_frame_failed');
  }

  doc.open();
  doc.write(html);
  doc.close();
  absolutizeImages(doc);
  await waitForImages(doc);
  await new Promise((r) => window.setTimeout(r, 150));

  return { doc, iframe };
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

export async function downloadGiftCardsPrintFromHtml(sessionId: string, html: string) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('title', '贈言卡列印');
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:1123px;height:794px;border:0;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    iframe.remove();
    throw new Error('print_frame_failed');
  }

  doc.open();
  doc.write(html);
  doc.close();
  absolutizeImages(doc);
  await waitForImages(doc);
  await new Promise((r) => window.setTimeout(r, 120));

  try {
    const [canvasMod, jspdfMod] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);
    const html2canvas = canvasMod.default;
    const { jsPDF } = jspdfMod;
    const pages = Array.from(doc.querySelectorAll<HTMLElement>('.page'));
    if (!pages.length) throw new Error('print_no_pages');

    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
    const pageW = 297;
    const pageH = 210;

    for (let i = 0; i < pages.length; i++) {
      if (i > 0) pdf.addPage();
      const canvas = await html2canvas(pages[i], {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#f7f0e3',
        width: pages[i].offsetWidth,
        height: pages[i].offsetHeight,
        windowWidth: pages[i].offsetWidth,
        windowHeight: pages[i].offsetHeight,
      });
      const img = canvas.toDataURL('image/jpeg', 0.92);
      pdf.addImage(img, 'JPEG', 0, 0, pageW, pageH);
    }

    pdf.save(`gift-cards-${sessionId}.pdf`);
  } finally {
    iframe.remove();
  }
}

export async function downloadGiftCardsPrint(ids?: string[]) {
  const { sessionId, html } = await fetchPrintHtml('pdf', ids);
  await downloadGiftCardsPrintFromHtml(sessionId, html);
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('jpeg_encode_failed'))),
      'image/jpeg',
      quality,
    );
  });
}

export async function downloadGiftCardsJpegZipFromHtml(sessionId: string, html: string) {
  const { doc, iframe } = await loadExportFrame(html);

  try {
    const [html2canvasMod, jszipMod] = await Promise.all([
      import('html2canvas'),
      import('jszip'),
    ]);
    const html2canvas = html2canvasMod.default;
    const JSZip = jszipMod.default;
    const zip = new JSZip();
    const items = Array.from(doc.querySelectorAll<HTMLElement>('.gift-wall-export'));
    if (!items.length) throw new Error('export_no_cards');

    const usedNames = new Set<string>();

    for (let i = 0; i < items.length; i++) {
      const el = items[i];
      let stem = el.getAttribute('data-file-stem') || `card-${i + 1}`;
      stem = stem.replace(/[/\\?%*:|"<>]/g, '-').slice(0, 48) || `card-${i + 1}`;
      let name = `gift-card-${stem}.jpg`;
      let n = 2;
      while (usedNames.has(name)) {
        name = `gift-card-${stem}-${n}.jpg`;
        n += 1;
      }
      usedNames.add(name);

      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#f7f0e3',
      });
      const blob = await canvasToJpegBlob(canvas);
      zip.file(name, blob);
    }

    const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gift-cards-${sessionId}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    iframe.remove();
  }
}

export async function downloadGiftCardsJpegZip(ids?: string[]) {
  const { sessionId, html } = await fetchPrintHtml('wall-jpeg', ids);
  await downloadGiftCardsJpegZipFromHtml(sessionId, html);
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