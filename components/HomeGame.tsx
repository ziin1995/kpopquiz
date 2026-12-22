'use client';
import { useEffect, useMemo, useState } from 'react';
import Play, { serverDriver, type Prompt } from '@/components/Play';
import { ClipButton, Faces } from '@/components/Stage';
import { useClip } from '@/components/AudioClip';
import Result from '@/components/Result';
import { useLang } from '@/components/LangProvider';
import { sb, ensureUser } from '@/lib/supabase';
import { randomNickname } from '@/lib/nickname';
import { flag } from '@/lib/flag';

type Phase = 'loading' | 'intro' | 'playing' | 'done' | 'no_quiz' | 'error';
type Challenge = { nickname: string; country: string | null; correct: number; secs: number };
type Next = { status: string; set_id: string; started: boolean; play_id?: string; challenge: Challenge | null;
  first: { youtube_id: string; start_sec: number; clip_sec: number } | null };

/** 랜덤 7문제. 끝나면 결과 화면에서 바로 다음 7문제로 이어짐. ?c=코드 면 친구와 같은 문제 */
export default function HomeGame() {
  const { t, te } = useLang();
  const [phase, setPhase] = useState<Phase>('loading');
  const [next, setNext] = useState<Next | null>(null);
  const [hasNick, setHasNick] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [playId, setPlayId] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [streak, setStreak] = useState(0);
  const [autoStart, setAutoStart] = useState(false);
  const [slow, setSlow] = useState(false);          // 유튜브가 늦으면 음원 없이도 시작할 수 있게
  // 다음 판의 1번 곡을 미리 불러와, 누르는 순간 바로 재생
  const first = next && !next.started ? next.first : null;
  const clip = useClip(first?.youtube_id ?? null, Number(first?.start_sec ?? 0), Number(first?.clip_sec ?? 2));
  const driver = useMemo(() => (playId ? serverDriver(playId) : null), [playId]);
  useEffect(() => {
    if (!first || clip.ready) return;
    setSlow(false);
    const id = setTimeout(() => setSlow(true), 7000);
    return () => clearTimeout(id);
  }, [first, clip.ready]);

  async function loadNext(code: string | null) {
    const { data, error } = await sb().rpc('kq_next_set', { p_code: code });
    if (error) throw error;
    return data as Next;
  }

  useEffect(() => {
    (async () => {
      try {
        const user = await ensureUser();
        const s = sb();
        const code = new URLSearchParams(window.location.search).get('c')?.match(/^[0-9a-f]{8}$/i)?.[0] ?? null;
        const [n, prof, st] = await Promise.all([
          loadNext(code),
          s.from('kq_profiles').select('nickname').eq('user_id', user.id).maybeSingle(),
          s.rpc('kq_my_streak'),
        ]);
        if (st.data) setStreak(Number(st.data.current) || 0);
        if (prof.data) setHasNick(true);
        if (n.status === 'done' && n.play_id) {      // 이미 푼 대결: 결과부터 보여주고 새 문제 준비
          setPlayId(n.play_id); setPhase('done');
          setNext(await loadNext(null));
          return;
        }
        if (n.status !== 'ok') return setPhase('no_quiz');
        setNext(n); setPhase('intro');
      } catch (e) { setErr(te(e)); setPhase('error'); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start() {
    if (busy || !next) return;
    const withClip = !!first && clip.ready;
    if (withClip) clip.play();            // 클릭 안에서 바로 재생해야 모바일에서 소리가 남
    setAutoStart(withClip); setErr(''); setBusy(true);
    try {
      const s = sb();
      if (!hasNick) {
        // 닉네임 입력 없이 바로 시작: 랭킹용 이름과 국기 자동 설정
        const { error: ne } = await s.rpc('kq_set_nickname', { p_nickname: randomNickname() });
        if (ne) throw ne;
        setHasNick(true);
      }
      fetch('/api/geo').then((r) => r.json()).then((g) => g.country && s.rpc('kq_set_country', { p_country: g.country, p_auto: true }).then(() => null)).catch(() => null);
      const { data, error } = await s.rpc('kq_start_set', { p_set: next.set_id });
      if (error) throw error;
      setPlayId(data.play_id);
      if (window.location.search) window.history.replaceState(null, '', '/');
      window.scrollTo(0, 0);
      if (data.finished) return setPhase('done');
      setPrompts(data.prompts); setPhase('playing');
    } catch (e) { setErr(te(e)); } finally { setBusy(false); }
  }

  async function finish() {
    setPhase('done'); window.scrollTo(0, 0);
    try { setNext(await loadNext(null)); } catch { setNext(null); }
  }

  const waiting = !next || (!!first && !clip.ready && clip.error === null && !slow);
  const startButton = (label: string) => (first || !next ? (
    <ClipButton playing={clip.playing || busy} disabled={waiting || busy} onClick={start}
      label={busy || clip.playing ? t('home.playing') : waiting ? t('common.loading') : label} />
  ) : (
    <div className="clipbtn"><Faces /><button className="btn block big" onClick={start} disabled={busy}>{next.started ? t('home.continue') : t('home.start')}</button></div>
  ));
  const ch = next?.challenge;

  return (
    <section className="game" aria-label="K-pop quiz">
      {clip.Host}
      {phase === 'error' && <div className="err">{err}</div>}
      {phase === 'no_quiz' && <div><h1 className="h1 pre">{t('home.preparingTitle')}</h1></div>}

      {(phase === 'loading' || phase === 'intro') && (
        <div className="hero">
          {ch ? (
            <>
              <div className="eyebrow">{t('home.challenge')}</div>
              <h1 className="h1">{t('home.chTitle', { nick: `${flag(ch.country)} ${ch.nickname}`.trim(), c: ch.correct })}</h1>
              <p className="lead">{t('home.chLead', { s: Number(ch.secs).toFixed(2) })}</p>
            </>
          ) : (
            <>
              <h1 className="h1 pre">{t('home.heroTitle')}</h1>
              <p className="lead">{t('home.heroLead')}</p>
            </>
          )}
          {startButton(t('home.play'))}
          {!ch && <p className="hero-foot">{t('home.foot')}</p>}
          {streak > 0 && <p className="streak center">{t('home.streak', { n: streak })}</p>}
          <div className="err center">{err}</div>
        </div>
      )}

      {phase === 'playing' && driver && (
        <Play key={playId} driver={driver} prompts={prompts} onDone={finish} intro={first ? clip : undefined} autoStart={autoStart} />
      )}

      {phase === 'done' && playId && (
        <Result key={playId} playId={playId} again={<>{startButton(t('result.again'))}<div className="err center">{err}</div></>} />
      )}
    </section>
  );
}
