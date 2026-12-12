import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { joinSession, fetchSessionInfo } from '../session/sessionApi';
import { getSessionId, getStudentToken, saveStudentSession } from '../session/sessionStorage';

export function JoinPage() {
  const { sessionId = '' } = useParams();
  const navigate = useNavigate();
  const [classLabel, setClassLabel] = useState('');
  const [studentNo, setStudentNo] = useState('');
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
      .then((d) => setInfo(`已有 ${d.studentCount} 位學生加入`))
      .catch(() => setInfo(null));
  }, [sessionId, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await joinSession(sessionId, classLabel.trim(), studentNo.trim());
      saveStudentSession(data.sessionId, data.studentToken, data.displayId);
      navigate('/student', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '加入失敗');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas paper-tex px-4 py-10">
      <div className="max-w-md mx-auto card p-6 md:p-8">
        <h1 className="display text-[28px] font-bold">加入課堂</h1>
        <p className="text-[18px] text-[#6d6152] mt-2">課堂代碼：{sessionId}</p>
        {info && <p className="text-[16px] text-[#8a7a62] mt-1">{info}</p>}
        <form className="mt-6 space-y-4" onSubmit={(e) => void handleSubmit(e)}>
          <label className="block text-left">
            <span className="text-[18px] text-[#6d6152]">班別（例如 5A）</span>
            <input
              className="mt-1 w-full rounded-xl border border-[rgba(120,96,60,.3)] px-4 py-3 text-[20px]"
              value={classLabel}
              onChange={(e) => setClassLabel(e.target.value)}
              required
              autoComplete="off"
            />
          </label>
          <label className="block text-left">
            <span className="text-[18px] text-[#6d6152]">學號</span>
            <input
              className="mt-1 w-full rounded-xl border border-[rgba(120,96,60,.3)] px-4 py-3 text-[20px]"
              value={studentNo}
              onChange={(e) => setStudentNo(e.target.value)}
              required
              autoComplete="off"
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