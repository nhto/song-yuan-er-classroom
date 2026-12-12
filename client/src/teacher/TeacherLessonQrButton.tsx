import { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { getClassLabel, getSessionId } from '../session/sessionStorage';

export function TeacherLessonQrButton() {
  const [open, setOpen] = useState(false);
  const sessionId = getSessionId();
  const classLabel = getClassLabel();

  const joinUrl = useMemo(() => {
    if (!sessionId) return '';
    return `${window.location.origin}/join/${sessionId}`;
  }, [sessionId]);

  if (!sessionId) return null;

  return (
    <>
      <button
        type="button"
        className="session-qr-btn"
        onClick={() => setOpen(true)}
      >
        顯示入班 QR
      </button>

      {open && (
        <div
          className="session-qr-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-qr-title"
          onClick={() => setOpen(false)}
        >
          <div className="session-qr-modal" onClick={(e) => e.stopPropagation()}>
            <header className="session-qr-modal__head">
              <h2 id="session-qr-title" className="session-qr-modal__title">
                學生掃描入班
              </h2>
              <button
                type="button"
                className="session-qr-modal__close"
                aria-label="關閉"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </header>
            <div className="session-qr-modal__body">
              <div className="session-qr-modal__qr-wrap">
                <QRCodeSVG value={joinUrl} size={240} level="M" />
              </div>
              {classLabel && (
                <p className="session-qr-modal__code">
                  班別：<span className="font-bold">{classLabel}</span>
                </p>
              )}
              <p className="session-qr-modal__code">
                課堂代碼：<span className="font-mono font-bold">{sessionId}</span>
              </p>
              <p className="session-qr-modal__hint">
                學生也可在首頁或老師頁輸入課堂代碼，再填學號即可。
              </p>
              <p className="session-qr-modal__url break-all">{joinUrl}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}