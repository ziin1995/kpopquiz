'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { sb } from '@/lib/supabase';
import { useLang } from './LangProvider';
import { ordinal } from '@/lib/share';
import { DistBars, type Dist } from './Play';
import { flag } from '@/lib/flag';

type Row = {
  position: number; text: string; kind: 'text' | 'audio'; youtube_id: string | null; start_sec: number;
  input: string | null; label: string | null; correct: boolean; secs: number;
  answers: number; examples: string[]; right: string[]; dist: Dist;
};
type Streak = { current: number; best: number; days: number; played_today: boolean };
type Rank = { ranked: boolean; week: { rank: number; total: number; is_best: boolean } | null;
  same: { nickname: string; country: string | null; correct: number; secs: number; is_me: boolean }[] };

export default function Result({ playId, again }: { playId: string; again: React.ReactNode }) {
  const { t, te, lang } = useLang();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [rank, setRank] = useState<Rank | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');
  const [streak, setStreak] = useState<Streak | null>(null);

  useEffect(() => {
    (async () => {
      const s = sb();
      const [r, l, k] = await Promise.all([
        s.rpc('kq_get_result', { p_play: playId }),
        s.rpc('kq_play_rank', { p_play: playId }),
        s.rpc('kq_my_streak'),
      ]);
      if (k.data) setStreak(k.data as Streak);
      if (r.error) setErr(te(r.error)); else setRows(r.data);
      if (l.data) setRank(l.data as Rank);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playId]);

  if (err) return <div className="err">{err}</div>;
  if (!rows) return <div className="mute">{t('common.loading')}</div>;

  const correct = rows.filter((r) => r.correct).length;
  const secs = rows.reduce((a, r) => a + Number(r.secs ?? 25), 0);
  const emojis = rows.map((r) => (r.correct ? '🟩' : '⬛')).join('');

  const week = rank?.ranked && rank.week && rank.week.total >= 5 ? rank.week : null;
  const showSame = (rank?.same.length ?? 0) >= 2;

  async function share() {
    const host = typeof window !== 'undefined' ? window.location.host : 'www.kpquizzle.com';
    const score = t('result.shareScore', { c: correct, n: rows!.length, s: secs.toFixed(2) });
    const st = streak && streak.current >= 2 ? `\n${t('result.shareStreak', { n: streak.current })}` : '';
    const text = `KPQuizzle ${emojis}\n${score}${st}\n${t('result.shareAsk')}\n${host}/s/${playId.slice(0, 8)}`;
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setToast(t('result.copied')); setTimeout(() => setToast(''), 1800); }
    } catch { /* 사용자가 취소 */ }
  }

  return (
    <div>
      <div className="center" style={{ marginTop: 18 }}>
        <div className="score-big">{correct}/{rows.length}</div>
        <div className="grid-emoji">{emojis}</div>
      </div>
      <p className="center result-meta">
        {correct === rows.length && <><b className="streak">{t('result.perfect')}</b> · </>}
        <span className="mono">{secs.toFixed(2)}s</span>
        {streak && streak.current >= 2 && <> · <b className="streak">🔥 {t('result.streak', { n: streak.current })}</b></>}
      </p>
      {week && (
        <p className="center result-meta"><Link href="/leaderboard">{week.is_best ? t('result.weekRank', { r: lang === 'ko' ? week.rank : ordinal(week.rank), t: week.total }) : t('result.notBest')}</Link></p>
      )}
      {rank && !rank.ranked && <p className="center mute" style={{ fontSize: 13 }}>{t('result.unranked')}</p>}

      {showSame && (
        <div className="same">
          <div className="dist-hd">{t('result.same')}</div>
          <table className="lb"><tbody>
            {rank!.same.map((r, i) => (
              <tr key={i} className={r.is_me ? 'me' : ''}><td className="rk">{i + 1}</td><td>{flag(r.country)} {r.nickname}</td><td className="n"><b>{r.correct}</b>/{rows.length}</td><td className="n">{Number(r.secs).toFixed(2)}s</td></tr>
            ))}
          </tbody></table>
        </div>
      )}

      {again}
      <button className="btn ghost block" onClick={share}>{t('result.challenge')}</button>

      <div className="list" style={{ marginTop: 26 }}>
        {rows.map((r) => (
          <div className="item" key={r.position}>
            <button className="item-hd" onClick={() => setOpen(open === r.position ? null : r.position)}>
              <span className={r.correct ? 'ok-mark' : 'x-mark'} style={{ fontWeight: 800, width: 18 }}>{r.correct ? '✓' : '✗'}</span>
              <span className="q">
                {r.kind === 'audio' ? '♪ ' : ''}{r.text}
                <span className="a">{r.correct ? r.label : r.input && r.right.length ? r.input : '—'}</span>
                {!r.correct && r.examples.length > 0 && (
                  <span className="could">{t(r.answers === 1 ? 'result.answerWas' : 'result.could', { a: r.examples.join(' · ') })}</span>
                )}
                {r.answers > 1 && r.correct && r.dist.items.length > 0 && (
                  <span className="could">{t('play.sameAs', { p: r.dist.items.find((d) => d.label === r.label)?.pct ?? 0 })}</span>
                )}
              </span>
              <span className="p">{Number(r.secs).toFixed(1)}s</span>
            </button>
            {open === r.position && (
              <div style={{ marginTop: 12 }}>
                {r.kind === 'audio' && r.youtube_id && (
                  <a className="btn ghost sm" style={{ alignSelf: 'flex-start' }} target="_blank" rel="noreferrer"
                     href={`https://www.youtube.com/watch?v=${r.youtube_id}&t=${Math.floor(Number(r.start_sec))}s`}>
                    ▶ {t('result.listen')}
                  </a>
                )}
                <DistBars dist={r.dist} mine={r.label ?? r.input} />
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="center mute" style={{ marginTop: 26, fontSize: 12 }}>{t('result.note')}</p>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
