import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { joinSession, fetchSessionInfo } from '../session/sessionApi';
import { getSessionId, getStudentToken, saveStudentSession } from '../session/sessionStorage';

export function JoinPage() {
  const { sessionId = '' } = useParams();
  const navigate = useNavigate();
  const [studentNo, setStudentNo] = useState('');
  const [classLabel, setClassLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    const existing = getStudentToken();
    const storedSession = getSessionId();
    if (existing && storedSession === sessionId) {
      navigate('/student', { replace: true });
      return;
    }
    fetchSessionInfo(sessionId)
      .then((d) => {
        setClassLabel(d.classLabel || '');
        setInfo(
          `班別 ${d.classLabel || '—'} · 已有 ${d.studentCount} 位學生加入`,
        );
      })
      .catch((err) => {
        setInfo(null);
        const msg = err instanceof Error ? err.message : '';
        setError(
          msg === 'session_not_found' || msg.includes('session_not_found')
            ? '找不到此課堂（可能已結束或代碼錯誤）'
            : msg || '無法載入課堂資訊',
        );
      });
  }, [sessionId, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await joinSession(sessionId, studentNo.trim());
      saveStudentSession(data.sessionId, data.studentToken, data.displayId);
      navigate('/student', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(
        msg === 'session_ended' ? '此課堂已結束，無法再加入' : msg || '加入失敗',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas paper-tex px-4 py-10">
      <div className="max-w-md mx-auto card p-6 md:p-8">
        <h1 className="display text-[28px] font-bold">加入課堂</h1>
        <p className="text-[18px] text-[#6d6152] mt-2">課堂代碼：{sessionId}</p>
        {classLabel && (
          <p className="text-[20px] font-semibold text-[#4a4038] mt-2">班別：{classLabel}</p>
        )}
        {info && <p className="text-[16px] text-[#8a7a62] mt-1">{info}</p>}
        <form className="mt-6 space-y-4" onSubmit={(e) => void handleSubmit(e)}>
          <label className="block text-left">
            <span className="text-[18px] text-[#6d6152]">學號</span>
            <input
              className="mt-1 w-full rounded-xl border border-[rgba(120,96,60,.3)] px-4 py-3 text-[20px]"
              value={studentNo}
              onChange={(e) => setStudentNo(e.target.value)}
              required
              autoComplete="off"
              inputMode="numeric"
              placeholder="例如 12"
            />
          </label>
          <button type="submit" className="btn btn-primary w-full py-3 text-[20px]" disabled={loading}>
            {loading ? '加入中…' : '進入課堂'}
          </button>
        </form>
        {error && <p className="mt-4 text-[#b3402f] text-[18px]">{error}</p>}
        <p className="mt-6 text-[16px] text-[#8a7a62]">
          <Link to="/" className="underline">
            返回首頁
          </Link>
        </p>
      </div>
    </div>
  );
}