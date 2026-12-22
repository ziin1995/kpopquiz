'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import { useLang } from '@/components/LangProvider';
import { sb, ensureUser } from '@/lib/supabase';
import { COUNTRIES, countryName, flag } from '@/lib/flag';

type Row = { rank: number; nickname: string; country: string | null; correct: number; secs: number; is_me: boolean };
type Board = { total: number; rows: Row[]; me: { rank: number; correct: number; secs: number } | null };
type Tab = 'week' | 'all';

/** 한 판 최고 기록 순위 */
export default function Leaderboard() {
  const { t, lang } = useLang();
  const [tab, setTab] = useState<Tab>('week');
  const [board, setBoard] = useState<Board | null>(null);
  const [mine, setMine] = useState<string | null>(null);   // 내 국기 (null: 아직 플레이 안 함)
  const [ver, setVer] = useState(0);

  useEffect(() => {
    let off = false;
    setBoard(null);
    (async () => {
      try {
        const u = await ensureUser();
        const { data } = await sb().from('kq_profiles').select('country').eq('user_id', u.id).maybeSingle();
        if (!off && data) setMine(data.country ?? '');
      } catch { /* 비로그인도 조회 가능 */ }
      const { data } = await sb().rpc('kq_get_board', { p_days: tab === 'week' ? 7 : null, p_limit: 100 });
      if (!off) setBoard((data as Board) ?? { total: 0, rows: [], me: null });
    })();
    return () => { off = true; };
  }, [tab, ver]);

  const names = useMemo(() => [...new Set([...COUNTRIES, ...(mine ? [mine] : [])])]
    .map((c) => [c, countryName(c, lang)] as const).sort((a, b) => a[1].localeCompare(b[1], lang)), [lang, mine]);

  async function changeFlag(c: string) {
    setMine(c);
    await sb().rpc('kq_set_country', { p_country: c, p_auto: false });
    setVer((v) => v + 1);
  }

  return (
    <main className="wrap">
      <Header />
      <h1 className="h1">{t('lb.title')}</h1>
      <div className="tabs" role="tablist">
        {(['week', 'all'] as Tab[]).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t(k === 'week' ? 'lb.week' : 'lb.all')}</button>
        ))}
      </div>
      {!board ? <div className="mute">{t('common.loading')}</div> : !board.rows.length ? (
        <div className="empty"><p>{t('lb.empty')}</p></div>
      ) : (
        <table className="lb">
          <thead><tr><th>#</th><th>{t('lb.player')}</th><th className="n">{t('lb.correct')}</th><th className="n">{t('lb.time')}</th></tr></thead>
          <tbody>
            {board.rows.map((r, i) => (
              <tr key={i} className={r.is_me ? 'me' : ''}>
                <td className="rk">{r.rank}</td>
                <td>{r.country && <span title={countryName(r.country, lang)}>{flag(r.country)} </span>}{r.nickname}</td>
                <td className="n"><b>{r.correct}</b>/7</td>
                <td className="n">{Number(r.secs).toFixed(2)}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Link className="btn block" href="/" style={{ marginTop: 24 }}>{t('lb.play')}</Link>
      {mine !== null && (
        <label className="flagpick">
          <span>{t('lb.flag')}</span>
          <select className="field sm" value={mine} onChange={(e) => changeFlag(e.target.value)}>
            <option value="">{t('lb.noFlag')}</option>
            {names.map(([c, n]) => <option key={c} value={c}>{flag(c)} {n}</option>)}
          </select>
        </label>
      )}
      <p className="mute" style={{ fontSize: 13, marginTop: 18 }}>{t('lb.note')}</p>
    </main>
  );
}
