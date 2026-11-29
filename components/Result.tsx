'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { sb, errMsg } from '@/lib/supabase';
import { tierOf } from '@/lib/game';
import Countdown from './Countdown';

type Row = {
  position: number; text: string; input: string | null; label: string | null;
  pct: number | null; points: number; secs: number | null; total: number;
  top: { label: string; pct: number }[];
};
type Me = { rank: number; points: number; correct: number; secs: number } | null;

export default function Result({ playId, quizDate }: { playId: string; quizDate: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [me, setMe] = useState<Me>(null);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      const s = sb();
      const [r, l] = await Promise.all([
        s.rpc('kq_get_result', { p_play: playId }),
        s.rpc('kq_get_leaderboard', { p_date: quizDate, p_limit: 1 }),
      ]);
      if (r.error) setErr(errMsg(r.error.message)); else setRows(r.data);
      if (l.data) { setMe(l.data.me); setTotal(l.data.total); }
    })();
  }, [playId, quizDate]);

  if (err) return <div className="err">{err}</div>;
  if (!rows) return <div className="mute">결과 불러오는 중…</div>;

  const points = rows.reduce((a, r) => a + (r.points ?? 0), 0);
  const emojis = rows.map((r) => tierOf(r.label ? r.points : 0).emoji).join('');

  async function share() {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `KPOPQUIZ ${quizDate}\n${emojis}\n${points}점${me ? ` · ${me.rank}위/${total}명` : ''}\n${url}`;
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setToast('결과를 복사했어요'); setTimeout(() => setToast(''), 1800); }
    } catch { /* 사용자가 취소 */ }
  }

  return (
    <div>
      <div className="eyebrow">{quizDate} · 결과</div>
      <div className="center" style={{ marginTop: 18 }}>
        <div className="score-big">{points}</div>
        <div className="grid-emoji">{emojis}</div>
      </div>
      <div className="stats">
        <div><b>{me ? `#${me.rank}` : '-'}</b><span>순위</span></div>
        <div><b>{total}</b><span>참여자</span></div>
        <div><b>{rows.filter((r) => r.label).length}/{rows.length}</b><span>정답</span></div>
      </div>
      <div className="row" style={{ marginBottom: 28 }}>
        <button className="btn grow" onClick={share}>결과 공유</button>
        <Link className="btn ghost" href="/leaderboard">랭킹 보기</Link>
      </div>

      <div className="list">
        {rows.map((r) => {
          const t = tierOf(r.label ? r.points : 0);
          return (
            <div className="item" key={r.position}>
              <button className="item-hd" onClick={() => setOpen(open === r.position ? null : r.position)}>
                <span className={`chip ${t.cls}`}>{t.emoji}</span>
                <span className="q">
                  {r.text}
                  <span className="a">{r.label ?? (r.input ? r.input : '—')}{r.label && <span className="mute mono" style={{ fontWeight: 400, fontSize: 13 }}> · {r.pct}%</span>}</span>
                </span>
                <span className="p">{r.label ? r.points : 0}</span>
              </button>
              {open === r.position && (
                <div className="bars">
                  <div className="eyebrow">인기 답 TOP 5 · 응답 {r.total}개</div>
                  {r.top.map((b) => (
                    <div key={b.label} className={`bar ${b.label === r.label ? 'mine' : ''}`}>
                      <i style={{ width: `${b.pct}%` }} />
                      <span>{b.label}</span><span className="mono">{b.pct}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="center mute" style={{ marginTop: 32, fontSize: 14 }}>
        다음 문제까지 <Countdown /><br />
        <span style={{ fontSize: 12 }}>점수는 참여자가 늘수록 바뀔 수 있어요</span>
      </p>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
