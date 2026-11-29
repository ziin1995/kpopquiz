'use client';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { sb, ensureUser } from '@/lib/supabase';
import { shiftDate, todayKST } from '@/lib/game';

type LRow = { rank: number; nickname: string; points: number; correct: number; secs: number; is_me: boolean };
type LB = { date: string; total: number; rows: LRow[]; me: { rank: number; points: number } | null };

export default function Leaderboard() {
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
      <div className="eyebrow">Leaderboard</div>
      <h1 className="h1">랭킹</h1>
      <div className="datebar">
        <button className="btn ghost sm" onClick={() => setDate(shiftDate(date, -1))}>← 이전</button>
        <span className="mono">{date}{date === today && ' · 오늘'}</span>
        <button className="btn ghost sm" disabled={date >= today} onClick={() => setDate(shiftDate(date, 1))}>다음 →</button>
      </div>
      {!data ? <div className="mute">불러오는 중…</div> : data.rows.length === 0 ? (
        <div className="mute">이 날은 아직 기록이 없어요.</div>
      ) : (
        <>
          <p className="mute" style={{ fontSize: 13, margin: '0 0 10px' }}>
            {data.total}명 참여{data.me && ` · 내 순위 #${data.me.rank}`}
          </p>
          <table className="lb">
            <thead><tr><th>#</th><th>닉네임</th><th className="n">정답</th><th className="n">시간</th><th className="n">점수</th></tr></thead>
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
