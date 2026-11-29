'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { sb } from '@/lib/supabase';
import Countdown, { ResetNote } from './Countdown';
import { useLang } from './LangProvider';
import { ordinal, shortDate } from '@/lib/share';

type Row = {
  position: number; text: string; kind: 'text' | 'audio'; youtube_id: string | null; start_sec: number;
  input: string | null; label: string | null; correct: boolean; secs: number; total: number;
  top: { label: string; pct: number }[];
};
type Streak = { current: number; best: number; days: number; played_today: boolean };
type Me = { rank: number; correct: number; secs: number } | null;

export default function Result({ playId, quizDate }: { playId: string; quizDate: string }) {
  const { t, te, lang } = useLang();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [me, setMe] = useState<Me>(null);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');
  const [streak, setStreak] = useState<Streak | null>(null);

  useEffect(() => {
    (async () => {
      const s = sb();
      const [r, l, k] = await Promise.all([
        s.rpc('kq_get_result', { p_play: playId }),
        s.rpc('kq_get_leaderboard', { p_date: quizDate, p_limit: 1 }),
        s.rpc('kq_my_streak'),
      ]);
      if (k.data) setStreak(k.data as Streak);
      if (r.error) setErr(te(r.error)); else setRows(r.data);
      if (l.data) { setMe(l.data.me); setTotal(l.data.total); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playId, quizDate]);

  if (err) return <div className="err">{err}</div>;
  if (!rows) return <div className="mute">{t('common.loading')}</div>;

  const correct = rows.filter((r) => r.correct).length;
  const secs = rows.reduce((a, r) => a + Number(r.secs ?? 25), 0);
  const emojis = rows.map((r) => (r.correct ? '🟩' : '⬛')).join('');

  async function share() {
    const host = typeof window !== 'undefined' ? window.location.host : 'www.kpquizzle.com';
    const ko = lang === 'ko';
    const score = t('result.shareScore', { c: correct, n: rows!.length, s: secs.toFixed(2) })
      + (me ? t('result.shareRank', { r: ko ? me.rank : ordinal(me.rank), t: total }) : '');
    const st = streak && streak.current >= 2 ? `\n${t('result.shareStreak', { n: streak.current })}` : '';
    const text = `KPQuizzle · ${shortDate(quizDate, ko ? 'ko' : 'en')}\n${emojis}\n${score}${st}\n${host}/s/${playId.slice(0, 8)}`;
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setToast(t('result.copied')); setTimeout(() => setToast(''), 1800); }
    } catch { /* 사용자가 취소 */ }
  }

  return (
    <div>
      <div className="eyebrow">{t('result.eyebrow', { date: quizDate })}</div>
      <div className="center" style={{ marginTop: 18 }}>
        <div className="score-big">{correct}/{rows.length}</div>
        <div className="grid-emoji">{emojis}</div>
      </div>
      <div className="stats">
        <div><b>{me ? `#${me.rank}` : '-'}</b><span>{t('result.rank')}</span></div>
        <div><b>{correct}/{rows.length}</b><span>{t('result.correct')}</span></div>
        <div><b>{secs.toFixed(2)}s</b><span>{t('result.time')}</span></div>
      </div>
      <p className="center mute" style={{ fontSize: 13, margin: '-8px 0 18px' }}>
        {t('result.players', { n: total })}
        {streak && streak.current >= 1 && <> · <b className="streak">🔥 {t('result.streak', { n: streak.current })}</b> · {t('result.best', { n: streak.best })}</>}
      </p>
      <div className="row" style={{ marginBottom: 28 }}>
        <button className="btn grow" onClick={share}>{t('result.share')}</button>
        <Link className="btn ghost" href="/leaderboard">{t('result.viewLb')}</Link>
      </div>

      <div className="list">
        {rows.map((r) => (
          <div className="item" key={r.position}>
            <button className="item-hd" onClick={() => setOpen(open === r.position ? null : r.position)}>
              <span className={r.correct ? 'ok-mark' : 'x-mark'} style={{ fontWeight: 800, width: 18 }}>{r.correct ? '✓' : '✗'}</span>
              <span className="q">
                {r.kind === 'audio' ? '♪ ' : ''}{r.text}
                <span className="a">{r.label ?? (r.input ? r.input : '—')}</span>
              </span>
              <span className="p">{Number(r.secs).toFixed(1)}s</span>
            </button>
            {open === r.position && (
              <div className="bars">
                {r.kind === 'audio' && r.youtube_id && (
                  <a className="btn ghost sm" style={{ alignSelf: 'flex-start' }} target="_blank" rel="noreferrer"
                     href={`https://www.youtube.com/watch?v=${r.youtube_id}&t=${Math.floor(Number(r.start_sec))}s`}>
                    ▶ {t('result.listen')}
                  </a>
                )}
                {r.total >= 5 ? <div className="eyebrow">{t('result.top', { n: r.total })}</div>
                  : <div className="mute" style={{ fontSize: 13 }}>{t('result.statsSoon', { n: r.total })}</div>}
                {r.correct && r.label && r.top.find((b) => b.label === r.label) && (
                  <div className="mute" style={{ fontSize: 13 }}>{t('result.yourPct', { p: r.top.find((b) => b.label === r.label)!.pct })}</div>
                )}
                {r.top.map((b) => (
                  <div key={b.label} className={`bar ${b.label === r.label ? 'mine' : ''}`}>
                    <i style={{ width: `${b.pct}%` }} />
                    <span>{b.label}</span><span className="mono">{b.pct}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="center mute" style={{ marginTop: 32, fontSize: 14, lineHeight: 1.7 }}>
        {t('result.next')} <Countdown /><br />
        <span style={{ fontSize: 12 }}><ResetNote /></span><br />
        <span style={{ fontSize: 12 }}>{t('result.note')}</span><br />
        <Link href="/archive" style={{ fontSize: 13 }}>{t('result.archive')}</Link>
      </p>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
