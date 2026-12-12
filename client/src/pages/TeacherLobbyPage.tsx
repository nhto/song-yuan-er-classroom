import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { createSession } from '../session/sessionApi';
import { getTeacherToken, saveTeacherSession } from '../session/sessionStorage';

export function TeacherLobbyPage() {
  const navigate = useNavigate();
  const [joinUrl, setJoinUrl] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const existing = getTeacherToken();
    if (existing) {
      navigate('/teacher/classroom', { replace: true });
    }
  }, [navigate]);

  async function handleCreate() {
    setLoading(true);
    setError(null);
    try {
      const data = await createSession();
      saveTeacherSession(data.sessionId, data.teacherToken);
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
        <p className="text-[19px] text-[#6d6152] mt-2">
          建立後顯示 QR，學生掃描並輸入班別與學號。你切換關卡時，全班 iPad 會同步跟隨。
        </p>

        {!joinUrl ? (
          <button
            type="button"
            className="btn btn-primary mt-6 px-6 py-3 text-[20px]"
            disabled={loading}
            onClick={() => void handleCreate()}
          >
            {loading ? '建立中…' : '建立新課堂'}
          </button>
        ) : (
          <div className="mt-6 flex flex-col items-center gap-4">
            <div className="bg-white rounded-2xl p-4 border border-[rgba(120,96,60,.2)] shadow-sm">
              <QRCodeSVG value={joinUrl} size={220} level="M" />
            </div>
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