import { useEffect, useRef, useState } from 'react';
import { Panel0, Panel1, Panel2, Panel3, Panel4, Panel5, Panel6, Panel7 } from '../panels';
import { fetchLegacyFragment, loadLegacyAppScript } from './legacyBoot';

const CHROME = '/legacy/body-chrome.html';
const TAIL = '/legacy/body-tail.html';

type ClassroomAppProps = {
  onLegacyReady?: () => void;
};

export function ClassroomApp({ onLegacyReady }: ClassroomAppProps) {
  const chromeRef = useRef<HTMLDivElement>(null);
  const tailRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const [chrome, tail] = await Promise.all([
          fetchLegacyFragment(CHROME),
          fetchLegacyFragment(TAIL),
        ]);
        if (cancelled) return;

        if (chromeRef.current) chromeRef.current.innerHTML = chrome;
        if (tailRef.current) tailRef.current.innerHTML = tail;

        await loadLegacyAppScript();
        onLegacyReady?.();
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="fixed inset-x-0 top-0 z-[9999] border-b border-[rgba(120,96,60,.2)] bg-[rgba(247,240,227,.95)] px-4 py-2 text-center text-[18px] text-[#6d6152]">
        <p className="font-semibold text-[#b3402f]">無法載入課堂</p>
        <p className="mt-2">{error}</p>
      </div>
    );
  }

  return (
    <div id="classroom-mount" className="bg-canvas paper-tex min-h-screen" aria-busy={loading}>
      {loading && (
        <div className="fixed inset-x-0 top-0 z-[9999] border-b border-[rgba(120,96,60,.2)] bg-[rgba(247,240,227,.95)] px-4 py-2 text-center text-[18px] text-[#6d6152] backdrop-blur">
          正在載入 AI 互動課堂……
        </div>
      )}
      <div ref={chromeRef} />
      <main className="max-w-6xl mx-auto px-4 md:px-8 py-7">
        <Panel0 />
        <Panel1 />
        <Panel2 />
        <Panel3 />
        <Panel4 />
        <Panel5 />
        <Panel6 />
        <Panel7 />
      </main>
      <div ref={tailRef} />
    </div>
  );
}