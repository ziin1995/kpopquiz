'use client';
import { useEffect, useState } from 'react';
import { fmtHMS, msToNextKST } from '@/lib/game';

export default function Countdown() {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    setMs(msToNextKST());
    const t = setInterval(() => setMs(msToNextKST()), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="mono">{ms === null ? '--:--:--' : fmtHMS(ms)}</span>;
}
