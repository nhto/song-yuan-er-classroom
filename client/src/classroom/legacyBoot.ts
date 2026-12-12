/** Panels rendered as React components (legacy body.html omits these). */
export const REACT_PANEL_IDS = new Set<number>([0, 1, 2, 3, 4, 5, 6, 7]);

declare global {
  interface Window {
    __CLASSROOM_DEFER_INIT__?: boolean;
    __classroomInit?: () => void;
  }
}

function loadLegacyScript(src: string, markerAttr: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[${markerAttr}]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.setAttribute(markerAttr, '1');
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.body.appendChild(script);
  });
}

export async function loadLegacyAppScript(): Promise<void> {
  window.__CLASSROOM_DEFER_INIT__ = true;
  await loadLegacyScript('/legacy/presetGiftArt.js', 'data-legacy-preset-art');
  await loadLegacyScript('/legacy/app.js', 'data-legacy-app');
  window.__classroomInit?.();
}

export async function fetchLegacyFragment(path: string): Promise<string> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
  return res.text();
}