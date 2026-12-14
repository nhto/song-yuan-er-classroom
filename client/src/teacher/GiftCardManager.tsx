import { useCallback, useEffect, useState } from 'react';
import {
  deleteGiftCards,
  downloadGiftCardsJpegZip,
  downloadGiftCardsPrint,
  fetchGiftCards,
  fetchSessionReport,
  type GiftCardRecord,
} from '../session/giftApi';

type GiftCardManagerProps = {
  /** Wait until session socket is connected to avoid 401 from stale tokens */
  enabled?: boolean;
};

export function GiftCardManager({ enabled = true }: GiftCardManagerProps) {
  const [cards, setCards] = useState<GiftCardRecord[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCards(await fetchGiftCards());
    } catch (e) {
      setError(e instanceof Error ? e.message : '載入失敗');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void reload();
  }, [reload, enabled]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const pickAll = () => setSelected(new Set(cards.map((c) => c.id)));

  async function handleDelete() {
    const ids = [...selected];
    if (!ids.length) return;
    setLoading(true);
    setError(null);
    try {
      await deleteGiftCards(ids);
      setSelected(new Set());
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : '刪除失敗');
    } finally {
      setLoading(false);
    }
  }

  async function handlePrint() {
    const ids = selected.size ? [...selected] : undefined;
    setError(null);
    try {
      await downloadGiftCardsPrint(ids);
    } catch (e) {
      setError(e instanceof Error ? e.message : '下載失敗');
    }
  }

  async function handleJpegZip() {
    const ids = selected.size ? [...selected] : undefined;
    setLoading(true);
    setError(null);
    try {
      await downloadGiftCardsJpegZip(ids);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'JPEG 壓縮下載失敗');
    } finally {
      setLoading(false);
    }
  }

  async function handleReport() {
    setError(null);
    try {
      const report = await fetchSessionReport();
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `session-report-${report.sessionId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : '報表失敗');
    }
  }

  return (
    <section className="live-dashboard__section">
      <p className="live-dashboard__section-title">贈言卡管理</p>
      <div className="gift-mgr-actions">
        <button type="button" className="gift-mgr-btn" disabled={loading} onClick={() => void reload()}>
          重新整理
        </button>
        <button type="button" className="gift-mgr-btn" onClick={pickAll}>
          全選
        </button>
        <button
          type="button"
          className="gift-mgr-btn"
          disabled={!selected.size || loading}
          onClick={() => void handleDelete()}
        >
          刪除選取
        </button>
        <button type="button" className="gift-mgr-btn gift-mgr-btn--primary" onClick={() => void handlePrint()}>
          下載 PDF（橫向 A4 · 3 張／頁）
        </button>
        <button
          type="button"
          className="gift-mgr-btn gift-mgr-btn--primary"
          disabled={loading || cards.length === 0}
          onClick={() => void handleJpegZip()}
        >
          下載 JPEG ZIP（共享牆格式）
        </button>
        <button type="button" className="gift-mgr-btn" onClick={() => void handleReport()}>
          課後報表 JSON
        </button>
      </div>
      {error && <p className="gift-mgr-error">{error}</p>}
      <ul className="gift-mgr-list">
        {cards.length === 0 ? (
          <li className="live-dashboard__empty">尚無已提交贈言卡</li>
        ) : (
          cards.map((c) => (
            <li key={c.id}>
              <label className="gift-mgr-row">
                <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
                <span className="live-dashboard__display-id">{c.displayId}</span>
                <span className="gift-mgr-summary">{c.message?.slice(0, 40) || c.itemName}</span>
              </label>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}