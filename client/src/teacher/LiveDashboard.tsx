import { useMemo, useState } from 'react';
import type { InteractionGates, InteractionType, SessionState, StudentResponse } from '../session/types';
import { INTERACTION_DEFS } from '../session/interactions';
import { GiftCardManager } from './GiftCardManager';

type LiveDashboardProps = {
  sessionState: SessionState | null;
  responses: StudentResponse[];
  studentCount: number;
  onToggleGate: (type: InteractionType, open: boolean) => void;
  giftCardsEnabled?: boolean;
};

function summarizeResponse(r: StudentResponse): string {
  const p = r.payload;
  switch (r.type) {
    case 'ask':
      return String(p.moodText || p.text || '—');
    case 'quiz':
      return `第 ${Number(p.questionIndex) + 1} 題 · ${p.correct ? '✓' : '✗'} ${String(p.choiceLabel || '')}`;
    case 'match':
      return `配對 ${p.correctCount ?? '?'}/4`;
    case 'gift_card':
      return String(p.message || p.toName || '贈言卡');
    default:
      return '—';
  }
}

export function LiveDashboard({
  sessionState,
  responses,
  studentCount,
  onToggleGate,
  giftCardsEnabled = true,
}: LiveDashboardProps) {
  const [open, setOpen] = useState(true);
  const [filter, setFilter] = useState<InteractionType | 'all'>('all');

  const gates = sessionState?.interactionGates;
  const panel = sessionState?.panel ?? 0;

  const filtered = useMemo(() => {
    const list = [...responses].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === 'all') return list;
    return list.filter((r) => r.type === filter);
  }, [responses, filter]);

  if (!open) {
    return (
      <button
        type="button"
        className="live-dash-fab"
        onClick={() => setOpen(true)}
        aria-label="開啟老師監控面板"
      >
        監控 {responses.length > 0 ? `(${responses.length})` : ''}
      </button>
    );
  }

  return (
    <aside className="live-dashboard" aria-label="老師即時監控">
      <header className="live-dashboard__head">
        <div>
          <p className="live-dashboard__title">即時課堂</p>
          <p className="live-dashboard__meta">
            關卡 {panel + 1}/8 · 在線學生約 {studentCount} 人
          </p>
        </div>
        <button type="button" className="live-dashboard__close" onClick={() => setOpen(false)} aria-label="收合">
          −
        </button>
      </header>

      <section className="live-dashboard__section">
        <p className="live-dashboard__section-title">互動開放</p>
        <ul className="live-dashboard__gates">
          {INTERACTION_DEFS.map((def) => {
            const isOpen = gates?.[def.type] ?? false;
            const onCurrentPanel = panel === def.panel;
            return (
              <li key={def.type}>
                <label className="live-dashboard__gate-row">
                  <input
                    type="checkbox"
                    checked={isOpen}
                    onChange={(e) => onToggleGate(def.type, e.target.checked)}
                  />
                  <span>
                    {def.gateLabel}
                    {onCurrentPanel && <em className="live-dashboard__here"> · 目前關卡</em>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <GiftCardManager enabled={giftCardsEnabled} />

      <section className="live-dashboard__section live-dashboard__section--grow">
        <div className="live-dashboard__filters">
          <p className="live-dashboard__section-title">學生作答</p>
          <select
            className="live-dashboard__select"
            value={filter}
            onChange={(e) => setFilter(e.target.value as InteractionType | 'all')}
          >
            <option value="all">全部</option>
            {INTERACTION_DEFS.map((d) => (
              <option key={d.type} value={d.type}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <ul className="live-dashboard__responses">
          {filtered.length === 0 ? (
            <li className="live-dashboard__empty">尚無作答；開放互動後學生提交會即時顯示。</li>
          ) : (
            filtered.map((r) => (
              <li key={r.id} className="live-dashboard__response">
                <div className="live-dashboard__response-head">
                  <span className="live-dashboard__display-id">{r.displayId}</span>
                  <span className="live-dashboard__type">
                    {INTERACTION_DEFS.find((d) => d.type === r.type)?.label || r.type}
                  </span>
                </div>
                <p className="live-dashboard__summary">{summarizeResponse(r)}</p>
                <time className="live-dashboard__time" dateTime={r.createdAt}>
                  {new Date(r.createdAt).toLocaleTimeString('zh-Hant', { hour: '2-digit', minute: '2-digit' })}
                </time>
              </li>
            ))
          )}
        </ul>
      </section>
    </aside>
  );
}