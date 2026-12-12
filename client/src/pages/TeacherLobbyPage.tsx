import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { createSession, fetchSessionInfo, validateClassroomAuth } from '../session/sessionApi';
import { clearSessionAuth, getTeacherToken, saveTeacherSession } from '../session/sessionStorage';
import { normalizeClassroomCode } from '../session/classroomCode';

export function TeacherLobbyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const sessionExpired = (location.state as { sessionExpired?: boolean } | null)?.sessionExpired;
  const [joinUrl, setJoinUrl] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [joinCodeLoading, setJoinCodeLoading] = useState(false);
  const [joinCodeError, setJoinCodeError] = useState<string | null>(null);
  const [classLabel, setClassLabel] = useState('');

  useEffect(() => {
    const existing = getTeacherToken();
    if (!existing) return;
    validateClassroomAuth(existing)
      .then((data) => {
        if (data.role === 'teacher') {
          navigate('/teacher/classroom', { replace: true });
        }
      })
      .catch(() => {
        clearSessionAuth();
      });
  }, [navigate]);

  async function handleJoinByCode(e: FormEvent) {
    e.preventDefault();
    const code = normalizeClassroomCode(joinCode);
    if (!code) {
      setJoinCodeError('請輸入課堂代碼');
      return;
    }
    setJoinCodeLoading(true);
    setJoinCodeError(null);
    try {
      await fetchSessionInfo(code);
      navigate(`/join/${code}`);
    } catch {
      setJoinCodeError('找不到此課堂，請確認代碼或向老師索取 QR');
    } finally {
      setJoinCodeLoading(false);
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const cls = classLabel.trim();
    if (!cls) {
      setError('請設定班別（例如 5A）');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await createSession(cls);
      saveTeacherSession(data.sessionId, data.teacherToken, data.classLabel);
      setSessionId(data.sessionId);
      setJoinUrl(`${window.location.origin}/join/${data.sessionId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '建立課堂失敗');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas paper-tex px-4 py-10">
      <div className="max-w-2xl mx-auto card p-6 md:p-8">
        <h1 className="display text-[32px] font-bold">老師 · 建立課堂</h1>
        {sessionExpired && (
          <p className="mt-3 text-[17px] text-[#b3402f]">
            先前的課堂已失效（伺服器可能已重啟）。請重新建立課堂。
          </p>
        )}
        <p className="text-[19px] text-[#6d6152] mt-2">
          先設定班別，建立後顯示 QR；學生掃描後只需輸入學號。你切換關卡時，全班 iPad 會同步跟隨。
        </p>

        {!joinUrl ? (
          <>
            <form className="mt-6 space-y-4 max-w-sm" onSubmit={(e) => void handleCreate(e)}>
              <label className="block text-left">
                <span className="text-[18px] text-[#6d6152]">班別</span>
                <input
                  className="mt-1 w-full rounded-xl border border-[rgba(120,96,60,.3)] px-4 py-3 text-[20px]"
                  value={classLabel}
                  onChange={(e) => setClassLabel(e.target.value)}
                  required
                  autoComplete="off"
                  placeholder="例如 5A"
                />
              </label>
              <button type="submit" className="btn btn-primary px-6 py-3 text-[20px]" disabled={loading}>
                {loading ? '建立中…' : '建立新課堂'}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-[rgba(120,96,60,.18)]">
              <p className="text-[18px] font-semibold text-[#4a4038]">學生 · 輸入課堂代碼加入</p>
              <p className="text-[16px] text-[#8a7a62] mt-1">
                無法掃 QR 時，向老師索取 8 位課堂代碼，在此輸入後只需填寫學號。
              </p>
              <form className="mt-3 flex flex-col sm:flex-row gap-2" onSubmit={(e) => void handleJoinByCode(e)}>
                <input
                  className="flex-1 rounded-xl border border-[rgba(120,96,60,.3)] px-4 py-3 text-[20px] font-mono tracking-wide"
                  placeholder="例如 a1b2c3d4"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={16}
                />
                <button
                  type="submit"
                  className="btn btn-ghost px-6 py-3 text-[19px] shrink-0"
                  disabled={joinCodeLoading}
                >
                  {joinCodeLoading ? '確認中…' : '前往加入'}
                </button>
              </form>
              {joinCodeError && <p className="mt-2 text-[#b3402f] text-[16px]">{joinCodeError}</p>}
            </div>
          </>
        ) : (
          <div className="mt-6 flex flex-col items-center gap-4">
            <div className="bg-white rounded-2xl p-4 border border-[rgba(120,96,60,.2)] shadow-sm">
              <QRCodeSVG value={joinUrl} size={220} level="M" />
            </div>
            <p className="text-[18px] text-[#6d6152]">
              班別：<span className="font-bold">{classLabel.trim()}</span>
            </p>
            <p className="text-[18px] text-[#6d6152]">課堂代碼：<span className="font-mono font-bold">{sessionId}</span></p>
            <p className="text-[16px] text-[#8a7a62] break-all text-center">{joinUrl}</p>
            <Link to="/teacher/classroom" className="btn btn-primary px-6 py-3 text-[20px]">
              進入課堂（老師操控）
            </Link>
          </div>
        )}

        {error && <p className="mt-4 text-[#b3402f] text-[18px]">{error}</p>}
        <p className="mt-6 text-[16px] text-[#8a7a62]">
          <Link to="/" className="underline">返回首頁</Link>
        </p>
      </div>
    </div>
  );
}