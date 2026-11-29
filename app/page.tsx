'use client';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Play, { type Prompt } from '@/components/Play';
import Result from '@/components/Result';
import Countdown from '@/components/Countdown';
import { sb, ensureUser, errMsg } from '@/lib/supabase';

type Phase = 'loading' | 'intro' | 'playing' | 'done' | 'no_quiz' | 'error';
type Today = { status: string; quiz_date: string; title?: string | null; prompt_count?: number; players?: number; play_id?: string | null; finished?: boolean };

export default function Home() {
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
        const [t, prof] = await Promise.all([
          s.rpc('kq_get_today'),
          s.from('kq_profiles').select('nickname').eq('user_id', user.id).maybeSingle(),
        ]);
        if (t.error) throw t.error;
        const d = t.data as Today;
        setToday(d);
        if (prof.data) { setNickname(prof.data.nickname); setHasNick(true); }
        if (d.status !== 'ok') return setPhase('no_quiz');
        if (d.finished && d.play_id) { setPlayId(d.play_id); return setPhase('done'); }
        setPhase('intro');
      } catch (e) {
        setErr(errMsg(e instanceof Error ? e.message : String(e)));
        setPhase('error');
      }
    })();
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
      setErr(errMsg(e instanceof Error ? e.message : String(e)));
    } finally { setBusy(false); }
  }

  return (
    <main className="wrap">
      <Header />
      {phase === 'loading' && <div className="mute">불러오는 중…</div>}

      {phase === 'error' && <div className="err">{err}</div>}

      {phase === 'no_quiz' && (
        <div>
          <div className="eyebrow">{today?.quiz_date}</div>
          <h1 className="h1">오늘의 퀴즈를<br />준비 중이에요</h1>
          <p className="lead">곧 열립니다. 다음 퀴즈까지 <Countdown /></p>
        </div>
      )}

      {phase === 'intro' && today && (
        <div>
          <div className="eyebrow">{today.quiz_date} · {today.prompt_count}문제 · {today.players ?? 0}명 참여</div>
          <h1 className="h1">{today.title || '오늘의 케이팝 퀴즈'}</h1>
          <p className="lead">문제당 25초. 조건에 맞는 답을 하나 입력하세요.<br />남들이 덜 떠올린 답일수록 점수가 높아요.</p>
          <div className="stack">
            <input
              className="field" placeholder="닉네임 (랭킹에 표시)" maxLength={16}
              value={nickname} onChange={(e) => setNickname(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') start(); }}
            />
            <button className="btn block" onClick={start} disabled={busy || !nickname.trim()}>
              {hasNick ? '시작하기' : '닉네임 정하고 시작'}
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
