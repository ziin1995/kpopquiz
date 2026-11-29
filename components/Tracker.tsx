'use client';
// 페이지를 볼 때마다 방문 기록 1건 (관리자 화면 제외). 방문자 ID는 이 브라우저에만 저장되는 무작위 값.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

function visitorId(): string {
  try {
    let v = localStorage.getItem('kq_vid');
    if (!v) { v = crypto.randomUUID(); localStorage.setItem('kq_vid', v); }
    return v;
  } catch { return crypto.randomUUID(); }
}

export default function Tracker() {
  const path = usePathname();
  useEffect(() => {
    if (!path || path.startsWith('/admin') || path.startsWith('/zz-')) return;
    const ref = document.referrer;
    fetch('/api/t', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vid: visitorId(), path, ref }),
    }).catch(() => {});
  }, [path]);
  return null;
}
