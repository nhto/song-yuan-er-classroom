import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  adminDownloadLessonJpegZip,
  adminDownloadLessonPdf,
  clearStoredAdminPasskey,
  fetchAdminLessons,
  getStoredAdminPasskey,
  setStoredAdminPasskey,
  verifyAdminPasskey,
  type AdminLessonRow,
} from '../session/adminApi';

function formatWhen(iso: string | null) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('zh-Hant', { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

export function AdminPage() {
  const [unlocked, setUnlocked] = useState(() => Boolean(getStoredAdminPasskey()));
  const [passkey, setPasskey] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [lessons, setLessons] = useState<AdminLessonRow[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [busySession, setBusySession] = useState<string | null>(null);

  const reloadLessons = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      setLessons(await fetchAdminLessons());
    } catch (e) {
      const msg = e instanceof Error ? e.message : '載入失敗';
      if (msg === 'admin_forbidden') {
        clearStoredAdminPasskey();
        setUnlocked(false);
      }
      setListError(msg);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    void reloadLessons();
  }, [unlocked, reloadLessons]);

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    const key = passkey.trim();
    if (!key) {
      setAuthError('請輸入通行碼');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      await verifyAdminPasskey(key);
      setStoredAdminPasskey(key);
      setUnlocked(true);
      setPasskey('');
    } catch {
      setAuthError('通行碼錯誤');
    } finally {
      setAuthLoading(false);
    }
  }

  function handleSignOut() {
    clearStoredAdminPasskey();
    setUnlocked(false);
    setLessons([]);
  }

  async function runExport(
    sessionId: string,
    kind: 'pdf' | 'zip',
  ) {
    setBusySession(`${sessionId}:${kind}`);
    try {
      if (kind === 'pdf') await adminDownloadLessonPdf(sessionId);
      else await adminDownloadLessonJpegZip(sessionId);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : '下載失敗');
    } finally {
      setBusySession(null);
    }
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-canvas paper-tex flex items-center justify-center px-4">
        <div className="card max-w-md w-full p-8">
          <h1 className="display text-[28px] font-bold">管理後台</h1>
          <p className="text-[#6d6152] mt-2">輸入通行碼以檢視各課堂贈言卡並下載。</p>
          <form className="mt-6 flex flex-col gap-3" onSubmit={handleUnlock}>
            <label className="text-left text-[#8a7a62] text-sm">通行碼</label>
            <input
              type="password"
              className="w-full rounded-xl border border-[rgba(120,96,60,.3)] px-4 py-3 text-[20px]"
              value={passkey}
              onChange={(ev) => setPasskey(ev.target.value)}
              autoComplete="current-password"
            />
            {authError ? <p className="text-red-700 text-sm">{authError}</p> : null}
            <button type="submit" className="btn btn-primary mt-2" disabled={authLoading}>
              {authLoading ? '驗證中…' : '進入'}
            </button>
          </form>
          <p className="mt-6 text-center text-sm">
            <Link to="/" className="text-[#8a7a62] underline">
              返回首頁
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas paper-tex px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <ButtonRow onSignOut={handleSignOut} onReload={reloadLessons} listLoading={listLoading} />

        {listError ? <p className="text-red-700 mb-4">{listError}</p> : null}

        <div className="card overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead>
              <tr className="border-b border-[#e5dcc8] text-[#8a7a62]">
                <th className="py-3 pr-3">課堂代碼</th>
                <th className="py-3 pr-3">班別</th>
                <th className="py-3 pr-3">建立／更新</th>
                <th className="py-3 pr-3">贈言卡</th>
                <th className="py-3">下載</th>
              </tr>
            </thead>
            <tbody>
              {lessons.length === 0 && !listLoading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#8a7a62]">
                    尚無課堂資料或贈言卡
                  </td>
                </tr>
              ) : null}
              {lessons.map((row) => (
                <tr key={row.sessionId} className="border-b border-[#ede5d4]">
                  <td className="py-3 pr-3 font-mono">{row.sessionId}</td>
                  <td className="py-3 pr-3">{row.classLabel || '—'}</td>
                  <td className="py-3 pr-3">{formatWhen(row.createdAt)}</td>
                  <td className="py-3 pr-3">
                    {row.giftCardCount}
                    {row.active ? (
                      <span className="ml-2 text-xs text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                        進行中
                      </span>
                    ) : null}
                  </td>
                  <td className="py-3">
                    {row.giftCardCount > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        <ExportButton
                          label="PDF"
                          busy={busySession === `${row.sessionId}:pdf`}
                          blocked={busySession !== null && busySession !== `${row.sessionId}:pdf`}
                          onClick={() => void runExport(row.sessionId, 'pdf')}
                        />
                        <ExportButton
                          label="JPEG ZIP"
                          busy={busySession === `${row.sessionId}:zip`}
                          blocked={busySession !== null && busySession !== `${row.sessionId}:zip`}
                          onClick={() => void runExport(row.sessionId, 'zip')}
                        />
                      </div>
                    ) : (
                      <span className="text-[#8a7a62]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ExportButton({
  label,
  busy,
  blocked,
  onClick,
}: {
  label: string;
  busy: boolean;
  blocked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="btn btn-secondary admin-dl-btn text-sm py-1.5 px-3"
      disabled={busy || blocked}
      aria-busy={busy}
      onClick={onClick}
    >
      {busy ? (
        <>
          <span className="admin-dl-spinner" aria-hidden="true" />
          下載中…
        </>
      ) : (
        label
      )}
    </button>
  );
}

function ButtonRow({
  onSignOut,
  onReload,
  listLoading,
}: {
  onSignOut: () => void;
  onReload: () => void;
  listLoading: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div>
        <h1 className="display text-[32px] font-bold">贈言卡管理</h1>
        <p className="text-[#6d6152] mt-1">依課堂下載全部學生贈言卡（PDF 或 JPEG ZIP）。</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-secondary" onClick={onReload} disabled={listLoading}>
          {listLoading ? '更新中…' : '重新整理'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onSignOut}>
          登出
        </button>
        <Link to="/" className="btn btn-secondary">
          首頁
        </Link>
      </div>
    </div>
  );
}