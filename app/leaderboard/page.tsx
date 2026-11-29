'use client';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { useLang } from '@/components/LangProvider';
import { sb, ensureUser } from '@/lib/supabase';
import { shiftDate, todayKST } from '@/lib/game';

type LRow = { rank: number; nickname: string; points: number; correct: number; secs: number; is_me: boolean };
type LB = { date: string; total: number; rows: LRow[]; me: { rank: number; points: number } | null };

export default function Leaderboard() {
  const { t } = useLang();
  const [date, setDate] = useState(todayKST());
  const [data, setData] = useState<LB | null>(null);
  const today = todayKST();

  useEffect(() => {
    let off = false;
    (async () => {
      setData(null);
      try { await ensureUser(); } catch { /* 비로그인도 조회 가능 */ }
      const { data } = await sb().rpc('kq_get_leaderboard', { p_date: date, p_limit: 100 });
      if (!off) setData(data as LB);
    })();
    return () => { off = true; };
  }, [date]);

  return (
    <main className="wrap">
      <Header />
      <div className="eyebrow">{t('lb.eyebrow')}</div>
      <h1 className="h1">{t('lb.title')}</h1>
      <div className="datebar">
        <button className="btn ghost sm" onClick={() => setDate(shiftDate(date, -1))}>{t('lb.prev')}</button>
        <span className="mono">{date}{date === today && ` · ${t('lb.today')}`}</span>
        <button className="btn ghost sm" disabled={date >= today} onClick={() => setDate(shiftDate(date, 1))}>{t('lb.next')}</button>
      </div>
      {!data ? <div className="mute">{t('common.loading')}</div> : data.rows.length === 0 ? (
        <div className="mute">{t('lb.empty')}</div>
      ) : (
        <>
          <p className="mute" style={{ fontSize: 13, margin: '0 0 10px' }}>
            {t('lb.summary', { n: data.total })}{data.me && t('lb.mine', { r: data.me.rank })}
          </p>
          <table className="lb">
            <thead><tr><th>#</th><th>{t('lb.player')}</th><th className="n">{t('lb.correct')}</th><th className="n">{t('lb.time')}</th><th className="n">{t('lb.points')}</th></tr></thead>
            <tbody>
              {data.rows.map((r, i) => (
                <tr key={i} className={r.is_me ? 'me' : ''}>
                  <td className="rk">{r.rank}</td>
                  <td>{r.nickname}</td>
                  <td className="n">{r.correct}</td>
                  <td className="n">{Number(r.secs).toFixed(1)}s</td>
                  <td className="n"><b>{r.points}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}
