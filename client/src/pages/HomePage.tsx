import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchSessionInfo } from '../session/sessionApi';
import { normalizeClassroomCode } from '../session/classroomCode';

export function HomePage() {
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleJoinByCode(e: FormEvent) {
    e.preventDefault();
    const code = normalizeClassroomCode(joinCode);
    if (!code) {
      setError('請輸入課堂代碼');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await fetchSessionInfo(code);
      navigate(`/join/${code}`);
    } catch {
      setError('找不到此課堂，請向老師確認代碼');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas paper-tex flex items-center justify-center px-4">
      <div className="card max-w-lg w-full p-8 md:p-10 text-center">
        <p className="text-[16px] tracking-widest text-[#8a7a62]">Tang Poetry · AI Classroom</p>
        <h1 className="display text-[36px] md:text-[44px] font-bold mt-2">送元二使安西</h1>
        <p className="text-[20px] text-[#6d6152] mt-4 leading-relaxed">
          選擇身份進入課堂：老師建立課堂時設定班別並同步關卡；學生掃描 QR 或輸入課堂代碼後只需填寫學號。
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/teacher" className="btn btn-primary px-6 py-3 text-[20px]">
            我是老師
          </Link>
          <Link to="/solo" className="btn btn-ghost px-6 py-3 text-[20px]">
            單機預覽（不同步）
          </Link>
        </div>
        <div className="mt-8 pt-6 border-t border-[rgba(120,96,60,.18)] text-left">
          <p className="text-[18px] font-semibold text-[#4a4038]">我有課堂代碼</p>
          <form className="mt-3 flex flex-col sm:flex-row gap-2" onSubmit={(e) => void handleJoinByCode(e)}>
            <input
              className="flex-1 rounded-xl border border-[rgba(120,96,60,.3)] px-4 py-2.5 text-[20px] font-mono"
              placeholder="輸入課堂代碼"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              maxLength={16}
            />
            <button type="submit" className="btn btn-primary px-5 py-2.5 text-[19px]" disabled={loading}>
              {loading ? '確認中…' : '加入課堂'}
            </button>
          </form>
          {error && <p className="mt-2 text-[#b3402f] text-[16px]">{error}</p>}
        </div>
      </div>
    </div>
  );
}