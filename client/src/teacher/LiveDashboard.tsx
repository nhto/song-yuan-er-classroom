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

type QuizQuestionStats = { questionIndex: number; correct: number; wrong: number };

/** Latest attempt per student per question → counts only. */
function aggregateQuizStats(responses: StudentResponse[]): QuizQuestionStats[] {
  const latest = new Map<string, StudentResponse>();
  for (const r of responses) {
    if (r.type !== 'quiz') continue;
    const qi = Number(r.payload?.questionIndex);
    if (!Number.isFinite(qi)) continue;
    const key = `${r.displayId}:${qi}`;
    const prev = latest.get(key);
    if (!prev || r.createdAt.localeCompare(prev.createdAt) >= 0) {
      latest.set(key, r);
    }
  }
  const byQ = new Map<number, { correct: number; wrong: number }>();
  for (const r of latest.values()) {
    const qi = Number(r.payload.questionIndex);
    const row = byQ.get(qi) || { correct: 0, wrong: 0 };
    if (r.payload.correct) row.correct += 1;
    else row.wrong += 1;
    byQ.set(qi, row);
  }
  return [...byQ.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([questionIndex, counts]) => ({ questionIndex, ...counts }));
}

type MatchSummary = { allCorrect: number; withErrors: number };

function isMatchAllCorrect(r: StudentResponse): boolean {
  const p = r.payload;
  if (p.complete === true) return true;
  const n = Number(p.correctCount);
  return Number.isFinite(n) && n >= 4;
}

/** One row per student after finishing 4 pairings. */
function aggregateMatchStats(responses: StudentResponse[]): MatchSummary {
  const latest = new Map<string, StudentResponse>();
  for (const r of responses) {
    if (r.type !== 'match') continue;
    const prev = latest.get(r.displayId);
    if (!prev || r.createdAt.localeCompare(prev.createdAt) >= 0) {
      latest.set(r.displayId, r);
    }
  }
  let allCorrect = 0;
  let withErrors = 0;
  for (const r of latest.values()) {
    if (isMatchAllCorrect(r)) allCorrect += 1;
    else withErrors += 1;
  }
  return { allCorrect, withErrors };
}

function summarizeResponse(r: StudentResponse): string {
  const p = r.payload;
  switch (r.type) {
    case 'ask':
      return String(p.moodText || p.text || '—');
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

  const quizStats = useMemo(() => aggregateQuizStats(responses), [responses]);
  const matchStats = useMemo(() => aggregateMatchStats(responses), [responses]);
  const hasMatchStats = matchStats.allCorrect + matchStats.withErrors > 0;

  const listedResponses = useMemo(() => {
    const list = [...responses]
      .filter((r) => r.type !== 'quiz' && r.type !== 'match')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === 'all') return list;
    if (filter === 'quiz' || filter === 'match') return [];
    return list.filter((r) => r.type === filter);
  }, [responses, filter]);

  const showQuizStats = filter === 'all' || filter === 'quiz';
  const showMatchStats = filter === 'all' || filter === 'match';
  const showEmpty =
    (showQuizStats ? quizStats.length === 0 : true) &&
    (showMatchStats ? !hasMatchStats : true) &&
    listedResponses.length === 0;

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
          {showEmpty ? (
            <li className="live-dashboard__empty">尚無作答；開放互動後學生提交會即時顯示。</li>
          ) : (
            <>
              {showQuizStats && quizStats.length > 0 && (
                <>
                  <li className="live-dashboard__quiz-stats-head">字詞答題 · 各題統計（每位學生每題計一次）</li>
                  {quizStats.map((row) => (
                    <li key={row.questionIndex} className="live-dashboard__quiz-stat">
                      <span className="live-dashboard__quiz-stat-q">第 {row.questionIndex + 1} 題</span>
                      <span className="live-dashboard__quiz-stat-ok">答對 {row.correct}</span>
                      <span className="live-dashboard__quiz-stat-bad">答錯 {row.wrong}</span>
                    </li>
                  ))}
                </>
              )}
              {showMatchStats && hasMatchStats && (
                <>
                  <li className="live-dashboard__quiz-stats-head">看圖配詩 · 完成配對後統計（每位學生計一次）</li>
                  <li className="live-dashboard__quiz-stat">
                    <span className="live-dashboard__quiz-stat-q">全組正確</span>
                    <span className="live-dashboard__quiz-stat-ok">{matchStats.allCorrect} 人</span>
                    <span className="live-dashboard__quiz-stat-bad">有誤 {matchStats.withErrors} 人</span>
                  </li>
                </>
              )}
              {listedResponses.map((r) => (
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
              ))}
            </>
          )}
        </ul>
      </section>
    </aside>
  );
}