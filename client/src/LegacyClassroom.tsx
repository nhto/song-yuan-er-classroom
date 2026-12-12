import { useEffect, useRef, useState } from 'react';

const LEGACY_BODY = '/legacy/body.html';
const LEGACY_SCRIPTS = ['/legacy/presetGiftArt.js', '/legacy/app.js'] as const;

/**
 * Mounts the extracted original classroom markup and boots its vanilla JS.
 */
export function LegacyClassroom() {
  const shellRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;

    const scriptEls: HTMLScriptElement[] = [];
    let cancelled = false;

    function loadScript(src: string): Promise<void> {
      return new Promise<void>((resolve, reject) => {
        const scriptEl = document.createElement('script');
        scriptEl.src = src;
        scriptEl.async = false;
        scriptEl.onload = () => resolve();
        scriptEl.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.body.appendChild(scriptEl);
        scriptEls.push(scriptEl);
      });
    }

    async function boot() {
      try {
        const res = await fetch(LEGACY_BODY);
        if (!res.ok) throw new Error(`Failed to load ${LEGACY_BODY} (${res.status})`);
        const html = await res.text();
        if (cancelled) return;

        shell.innerHTML = html;
        shell.className = 'bg-canvas paper-tex min-h-screen';

        for (const src of LEGACY_SCRIPTS) {
          if (cancelled) return;
          await loadScript(src);
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (!cancelled) setError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void boot();

    return () => {
      cancelled = true;
      for (const scriptEl of scriptEls) {
        if (scriptEl.parentNode) scriptEl.parentNode.removeChild(scriptEl);
      }
      shell.innerHTML = '';
    };
  }, []);

  if (error) {
    return (
      <StatusBanner>
        <p className="font-semibold text-[#b3402f]">無法載入課堂</p>
        <p className="mt-2 text-[#6d6152]">{error}</p>
        <p className="mt-4 text-[#8a7a62]">
          請在專案根目錄執行：<code className="rounded bg-[#f2e9d7] px-1">npm run extract</code>
        </p>
      </StatusBanner>
    );
  }

  return (
    <>
      {loading && (
        <StatusBanner aria-live="polite">正在載入 AI 互動課堂……</StatusBanner>
      )}
      <div ref={shellRef} className="bg-canvas paper-tex min-h-screen" aria-busy={loading} />
    </>
  );
}

function StatusBanner({ children, ...rest }: React.PropsWithChildren<React.HTMLAttributes<HTMLDivElement>>) {
  return (
    <div
      className="fixed inset-x-0 top-0 z-[9999] border-b border-[rgba(120,96,60,.2)] bg-[rgba(247,240,227,.95)] px-4 py-2 text-center text-[18px] text-[#6d6152] backdrop-blur"
      {...rest}
    >
      {children}
    </div>
  );
}