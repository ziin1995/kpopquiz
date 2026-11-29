'use client';
import { useEffect, useState } from 'react';
import { fmtHMS, msToNextKST } from '@/lib/game';
import { useLang } from './LangProvider';

export default function Countdown() {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    setMs(msToNextKST());
    const t = setInterval(() => setMs(msToNextKST()), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="mono">{ms === null ? '--:--:--' : fmtHMS(ms)}</span>;
}

/** KST 자정을 보는 사람의 현지 시각으로 함께 표시 */
export function ResetNote() {
  const { t, lang } = useLang();
  const [local, setLocal] = useState('');
  useEffect(() => {
    const d = new Date(Date.now() + msToNextKST());
    setLocal(d.toLocaleTimeString(lang === 'ko' ? 'ko-KR' : undefined, { hour: 'numeric', minute: '2-digit' }));
  }, [lang]);
  if (!local) return null;
  return <span>{t('reset.note', { local })}</span>;
}
