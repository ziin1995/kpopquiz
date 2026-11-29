'use client';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Play, { type Prompt } from '@/components/Play';
import Result from '@/components/Result';
import Countdown, { ResetNote } from '@/components/Countdown';
import { useLang } from '@/components/LangProvider';
import { sb, ensureUser } from '@/lib/supabase';

type Phase = 'loading' | 'intro' | 'playing' | 'done' | 'no_quiz' | 'error';
type Today = { status: string; quiz_date: string; title?: string | null; prompt_count?: number; players?: number; play_id?: string | null; finished?: boolean };

export default function Home() {
  const { t, te } = useLang();
  const [phase, setPhase] = useState<Phase>('loading');
  const [today, setToday] = useState<Today | null>(null);
  const [nickname, setNickname] = useState('');
  const [hasNick, setHasNick] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [playId, setPlayId] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<Prompt[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const user = await ensureUser();
        const s = sb();
        const [r, prof] = await Promise.all([
          s.rpc('kq_get_today'),
          s.from('kq_profiles').select('nickname').eq('user_id', user.id).maybeSingle(),
        ]);
        if (r.error) throw r.error;
        const d = r.data as Today;
        setToday(d);
        if (prof.data) { setNickname(prof.data.nickname); setHasNick(true); }
        if (d.status !== 'ok') return setPhase('no_quiz');
        if (d.finished && d.play_id) { setPlayId(d.play_id); return setPhase('done'); }
        setPhase('intro');
      } catch (e) {
        setErr(te(e));
        setPhase('error');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start() {
    setErr(''); setBusy(true);
    try {
      const s = sb();
      const nick = nickname.trim();
      if (!nick) throw new Error('invalid_nickname');
      const { error: ne } = await s.rpc('kq_set_nickname', { p_nickname: nick });
      if (ne) throw ne;
      setHasNick(true);
      const { data, error } = await s.rpc('kq_start_play');
      if (error) throw error;
      if (data.status !== 'ok') return setPhase('no_quiz');
      setPlayId(data.play_id);
      if (data.finished) return setPhase('done');
      setPrompts(data.prompts);
      setPhase('playing');
    } catch (e) {
      setErr(te(e));
    } finally { setBusy(false); }
  }

  return (
    <main className="wrap">
      <Header />
      {phase === 'loading' && <div className="mute">{t('common.loading')}</div>}

      {phase === 'error' && <div className="err">{err}</div>}

      {phase === 'no_quiz' && (
        <div>
          <div className="eyebrow">{today?.quiz_date} KST</div>
          <h1 className="h1 pre">{t('home.preparingTitle')}</h1>
          <p className="lead">{t('home.preparingLead')} <Countdown /><br /><ResetNote /></p>
        </div>
      )}

      {phase === 'intro' && today && (
        <div>
          <div className="eyebrow">{t('home.meta', { date: today.quiz_date, n: today.prompt_count ?? 0, p: today.players ?? 0 })}</div>
          <h1 className="h1">{today.title || t('home.defaultTitle')}</h1>
          <p className="lead pre">{t('home.lead')}</p>
          <div className="stack">
            <input
              className="field" placeholder={t('home.nick')} maxLength={16}
              value={nickname} onChange={(e) => setNickname(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') start(); }}
            />
            <button className="btn block" onClick={start} disabled={busy || !nickname.trim()}>
              {hasNick ? t('home.start') : t('home.startNick')}
            </button>
          </div>
          <div className="err">{err}</div>
        </div>
      )}

      {phase === 'playing' && playId && (
        <Play playId={playId} prompts={prompts} onDone={() => setPhase('done')} />
      )}

      {phase === 'done' && playId && today && <Result playId={playId} quizDate={today.quiz_date} />}
    </main>
  );
}
