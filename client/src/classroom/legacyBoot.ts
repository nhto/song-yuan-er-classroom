/** Panels rendered as React components (legacy body.html omits these). */
export const REACT_PANEL_IDS = new Set<number>([0, 1, 2, 3, 4, 5, 6, 7]);

declare global {
  interface Window {
    __CLASSROOM_DEFER_INIT__?: boolean;
    __classroomInit?: () => void;
  }
}

export async function loadLegacyAppScript(): Promise<void> {
  window.__CLASSROOM_DEFER_INIT__ = true;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[data-legacy-app]');
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = '/legacy/app.js';
    script.async = false;
    script.dataset.legacyApp = '1';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load /legacy/app.js'));
    document.body.appendChild(script);
  });
  window.__classroomInit?.();
}

export async function fetchLegacyFragment(path: string): Promise<string> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
  return res.text();
}