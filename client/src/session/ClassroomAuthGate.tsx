import { ReactNode, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { validateClassroomAuth } from './sessionApi';
import { clearSessionAuth, getStudentToken, getTeacherToken } from './sessionStorage';

type ClassroomAuthGateProps = {
  role: 'teacher' | 'student';
  children: (ctx: {
    token: string;
    studentCount: number;
    classLabel: string;
  }) => ReactNode;
};

export function ClassroomAuthGate({ role, children }: ClassroomAuthGateProps) {
  const token = role === 'teacher' ? getTeacherToken() : getStudentToken();
  const [status, setStatus] = useState<'loading' | 'ok' | 'invalid'>(token ? 'loading' : 'invalid');
  const [meta, setMeta] = useState<{ studentCount: number; classLabel: string } | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('invalid');
      return;
    }
    let cancelled = false;
    validateClassroomAuth(token)
      .then((data) => {
        if (cancelled) return;
        if (data.role !== role) {
          clearSessionAuth();
          setStatus('invalid');
          return;
        }
        setMeta({ studentCount: data.studentCount, classLabel: data.classLabel });
        setStatus('ok');
      })
      .catch(() => {
        if (cancelled) return;
        clearSessionAuth();
        setStatus('invalid');
      });
    return () => {
      cancelled = true;
    };
  }, [token, role]);

  if (status === 'invalid') {
    const to = role === 'teacher' ? '/teacher' : '/';
    return <Navigate to={to} replace state={{ sessionExpired: true }} />;
  }

  if (status === 'loading' || !token || !meta) {
    return (
      <div className="min-h-screen bg-canvas paper-tex flex items-center justify-center px-4">
        <p className="text-[20px] text-[#6d6152]">正在確認課堂連線…</p>
      </div>
    );
  }

  return <>{children({ token, studentCount: meta.studentCount, classLabel: meta.classLabel })}</>;
}