'use client';
import { useEffect, useRef, useState } from 'react';
import { sb } from '@/lib/supabase';
import { TIME_LIMIT } from '@/lib/game';
import { useLang } from './LangProvider';
import { useClip } from './AudioClip';
import { ClipButton, Faces } from './Stage';

export type Prompt = {
  id: string; position: number; text: string; answered: boolean; shown?: boolean;
  options?: string[] | null; kind?: 'text' | 'audio'; youtube_id?: string | null; start_sec?: number; clip_sec?: number;
};
const LIMIT_MS = TIME_LIMIT * 1000;
/** 사람들이 고른 답의 비율. 5명 이상부터 items 가 채워짐 */
export type Dist = { n: number; items: { label: string; pct: number }[] };
type Reveal = { kind: 'ok' | 'wrong' | 'timeout' | 'skipped'; label?: string; secs?: number; dist?: Dist; right?: string[]; single?: boolean; examples?: string[] };
type Submit = { status: string; label?: string; secs?: number; dist?: Dist; right?: string[]; single?: boolean; examples?: string[]; suggest?: string | null };

/** 시간은 서버가 잰다 */
export type Driver = {
  show(p: Prompt): Promise<{ answered: boolean; remaining_ms: number }>;
  submit(p: Prompt, value: string): Promise<Submit>;
};
export function serverDriver(playId: string): Driver {
  return {
    async show(p) {
      const { data, error } = await sb().rpc('kq_show_prompt', { p_play: playId, p_prompt: p.id });
      if (error) throw error; return data;
    },
    async submit(p, value) {
      const { data, error } = await sb().rpc('kq_submit_guess', { p_play: playId, p_prompt: p.id, p_input: value });
      if (error) throw error; return data;
    },
  };
}
type Clip = ReturnType<typeof useClip>;

/** intro: 첫 화면에서 이미 재생을 시작한 1번 곡 플레이어 (이어서 사용) */
export default function Play({ driver, prompts, onDone, intro, autoStart }: {
  driver: Driver; prompts: Prompt[]; onDone: () => void; intro?: Clip; autoStart?: boolean;
}) {
  const { t, te } = useLang();
  const firstOpen = prompts.findIndex((p) => !p.answered);
  const [idx, setIdx] = useState(firstOpen < 0 ? prompts.length - 1 : firstOpen);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(LIMIT_MS);
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState('');
  const [shake, setShake] = useState(false);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [suggest, setSuggest] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const lock = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const prompt = prompts[idx];
  const choice = (prompt?.options?.length ?? 0) > 0;
  const isAudio = prompt?.kind === 'audio' && !!prompt.youtube_id;
  const useIntro = !!intro && idx === 0 && isAudio;
  const own = useClip(isAudio && !useIntro ? prompt.youtube_id ?? null : null, Number(prompt?.start_sec ?? 0), Number(prompt?.clip_sec ?? 2));
  const clip = useIntro ? intro! : own;

  function advance() {
    if (idx + 1 >= prompts.length) onDone();
    else setIdx(idx + 1);
  }

  // "문제를 띄운 시각" 기록 → 남은 시간 받기 (서버 기준)
  async function showPrompt() {
    if (!prompt) return;
    setStarted(true);
    let data: { answered: boolean; remaining_ms: number };
    try { data = await driver.show(prompt); } catch (e) { setMsg(te(e)); return; }
    if (data.answered) { advance(); return; }
    const rem = Number(data.remaining_ms);
    setRemaining(rem);
    setDeadline(performance.now() + rem);
    if (!choice) setTimeout(() => inputRef.current?.focus(), 30);
  }

  // 문제가 바뀌면 초기화. 텍스트 문제는 바로 시작, 음원 문제는 재생 버튼을 누를 때 시작
  useEffect(() => {
    if (!prompt) return;
    lock.current = false;
    setReveal(null); setInput(''); setMsg(''); setSuggest(null); setPicked(null); setDeadline(null); setRemaining(LIMIT_MS); setStarted(false);
    if (!isAudio || prompt.shown || (useIntro && autoStart)) showPrompt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  function startAudio() {
    clip.play();            // 클릭 핸들러 안에서 바로 재생 (모바일 자동재생 제한 대응)
    if (!started) showPrompt();
  }

  const sendRef = useRef<(v: string) => void>(() => {});

  async function send(value: string) {
    if (lock.current || !prompt) return;
    lock.current = true;
    if (choice && value) setPicked(value);
    let data: Submit;
    try { data = await driver.submit(prompt, value); }
    catch (e) { lock.current = false; setPicked(null); setMsg(te(e)); return; }
    if (data.status === 'invalid') {
      lock.current = false;
      if (data.suggest) { setSuggest(data.suggest); setMsg(''); return; }
      setSuggest(null);
      setMsg(t('play.notInList', { v: value }));
      setShake(true); setTimeout(() => setShake(false), 360);
      setInput('');
      inputRef.current?.focus();
      return;
    }
    setDeadline(null);
    setSuggest(null);
    if (data.status === 'already_answered') { advance(); return; }
    const kind = data.status as Reveal['kind'];
    setReveal({ kind, label: data.label, secs: Number(data.secs), dist: data.dist, right: data.right, single: data.single, examples: data.examples });
    setTimeout(advance, (data.dist?.items.length ? 1400 : 0) + (kind === 'ok' ? 1700 : 2600));
  }
  sendRef.current = send;

  // 타이머
  useEffect(() => {
    if (deadline === null) return;
    const id = setInterval(() => {
      const r = Math.max(0, deadline - performance.now());
      setRemaining(r);
      if (r <= 0) sendRef.current('');
    }, 100);
    return () => clearInterval(id);
  }, [deadline]);

  // 타이머 바: 매 프레임 갱신해서 부드럽게 줄어들고, 30% 이하에서 펄스
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const track = bar.parentElement;
    if (deadline === null) {
      bar.style.transform = 'scaleX(1)';
      track?.classList.remove('low', 'critical');
      return;
    }
    let raf = 0;
    const frame = () => {
      const ratio = Math.max(0, deadline - performance.now()) / LIMIT_MS;
      bar.style.transform = `scaleX(${ratio})`;
      track?.classList.toggle('low', ratio <= 0.3);
      track?.classList.toggle('critical', ratio <= 0.1);
      if (ratio > 0) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [deadline, reveal]);

  if (!prompt) return null;
  const low = deadline !== null && remaining <= LIMIT_MS * 0.3;
  const waitingForPlay = isAudio && !started;

  return (
    <div>
      {own.Host}
      <div className="progress">
        {prompts.map((p, i) => <i key={p.id} className={i < idx ? 'done' : i === idx ? 'now' : ''} />)}
      </div>
      <div className="qnum"><span>Q{String(idx + 1).padStart(2, '0')} / {String(prompts.length).padStart(2, '0')}</span><span className={low ? 'sec-low' : ''}>{Math.ceil(remaining / 1000)}s</span></div>
      <div className="tag">{isAudio ? '♪ ' : ''}{t(choice ? (isAudio ? 'play.tagChoice' : 'play.tagBoard') : isAudio ? 'play.tagSong' : 'play.tagOpen')}</div>
      <div className="prompt">{prompt.text}</div>

      {isAudio && (!reveal || choice) && (
        <ClipButton
          playing={clip.playing}
          disabled={(!clip.ready && clip.error === null) || !!reveal}
          mood={reveal ? (reveal.kind === 'ok' ? 'happy' : 'sad') : undefined}
          onClick={startAudio}
          label={clip.error !== null ? t('play.noClip') : !clip.ready ? t('play.loadingClip') : clip.playing ? t('play.playing') : waitingForPlay ? t('play.listen') : t('play.replay')}
          sub={clip.error !== null ? t('play.clipError') : waitingForPlay ? t('play.timerNote') : undefined}
        />
      )}

      {(!reveal || choice) && <div className="timer"><div ref={barRef} /></div>}

      {choice ? (
        <>
          <div className={`opts ${prompt.options!.length > 4 ? 'two' : ''}`}>
            {prompt.options!.map((o) => {
              const right = !!reveal?.right?.includes(o);
              const pct = reveal?.dist?.items.length ? reveal.dist.items.find((d) => d.label === o)?.pct ?? 0 : null;
              const cls = right ? `right${o === picked ? ' mine' : ''}` : reveal ? (o === picked ? 'miss' : 'dim') : o === picked ? 'wait' : '';
              return (
                <button key={o} type="button" className={`opt ${cls}`} disabled={deadline === null || !!picked || !!reveal} onClick={() => send(o)}>
                  {pct !== null && <i style={{ width: `${pct}%` }} />}
                  <span>{o}</span><b>{pct !== null ? `${pct}%` : ''}{right ? ' ✓' : cls === 'miss' ? ' ✗' : ''}</b>
                </button>
              );
            })}
          </div>
          <div className="opt-note" aria-live="polite">
            {reveal ? (
              <>
                <b className={reveal.kind === 'ok' ? 'ok-mark' : 'x-mark'}>
                  {reveal.kind === 'ok' ? t('play.correct') : reveal.kind === 'wrong' ? t('play.wrong') : reveal.kind === 'timeout' ? t('play.timeout') : t('play.skipped')}
                </b>
                {reveal.kind === 'ok' && <> · {t('play.inSecs', { s: (reveal.secs ?? 0).toFixed(2) })}</>}
                {!!reveal.dist && <> · {reveal.dist.items.length ? t('play.voters', { n: reveal.dist.n }) : t('play.pctSoon')}</>}
              </>
            ) : msg ? <span className="x-mark">{msg}</span> : null}
          </div>
        </>
      ) : reveal ? (
        <div className="reveal">
          <Faces mood={reveal.kind === 'ok' ? 'happy' : 'sad'} />
          {reveal.kind === 'ok' ? (
            <>
              <div className="eyebrow ok-mark">✓ {t('play.correct')}</div>
              <div className="ans">{reveal.label}</div>
              <div className="pts">{t('play.inSecs', { s: (reveal.secs ?? 0).toFixed(2) })}</div>
            </>
          ) : (
            <>
              <div className="eyebrow x-mark">{reveal.kind === 'timeout' ? t('play.timeout') : t('play.skipped')}</div>
              {!!reveal.examples?.length && (
                <>
                  <div className="mute" style={{ fontSize: 13, marginTop: 10 }}>{t(isAudio ? 'play.itWas' : 'play.couldBe')}</div>
                  <div className="ans" style={{ fontSize: 20 }}>{reveal.examples.join(' · ')}</div>
                </>
              )}
            </>
          )}
          {!reveal.single && reveal.dist && <DistBars dist={reveal.dist} mine={reveal.label} />}
        </div>
      ) : (
        <>
          <form
            className={shake ? 'shake' : ''}
            onSubmit={(e) => {
              e.preventDefault();
              const v = (inputRef.current?.value ?? input).trim();
              if (v) send(v); else inputRef.current?.focus();
            }}
          >
            <input
              ref={inputRef}
              className="field"
              value={input}
              onChange={(e) => { setInput(e.target.value); if (msg) setMsg(''); if (suggest) setSuggest(null); }}
              placeholder={t('play.placeholder')}
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send"
              disabled={deadline === null}
            />
            {suggest ? (
              <div className="suggest">
                <span>{t('play.dymPre')} <b>{suggest}</b>{t('play.dymPost')}</span>
                <div className="row">
                  <button type="button" className="btn sm" onPointerDown={(e) => e.preventDefault()} onClick={() => send(suggest)}>{t('play.yes')}</button>
                  <button type="button" className="btn ghost sm" onClick={() => { setSuggest(null); setInput(''); inputRef.current?.focus(); }}>{t('play.no')}</button>
                </div>
              </div>
            ) : (
              <div className="err">{msg}</div>
            )}
            <div className="row" style={{ marginTop: 8 }}>
              <button type="submit" className="btn grow" onPointerDown={(e) => e.preventDefault()} disabled={deadline === null}>{t('play.submit')}</button>
              <button type="button" className="btn ghost" onPointerDown={(e) => e.preventDefault()} onClick={() => send('')} disabled={deadline === null}>{t('play.pass')}</button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

/** 다른 사람들은 뭐라고 답했나 */
export function DistBars({ dist, mine }: { dist: Dist; mine?: string | null }) {
  const { t } = useLang();
  if (!dist.items.length) return <div className="mute dist-soon">{t('play.pctSoon')}</div>;
  const my = dist.items.find((d) => d.label === mine);
  return (
    <div className="dist">
      <div className="dist-hd">{my ? <>{my.pct <= 5 && <b>{t('play.rare')} </b>}{t('play.sameAs', { p: my.pct })}</> : t('play.others')}</div>
      {dist.items.map((d) => (
        <div key={d.label} className={`bar ${d.label === mine ? 'mine' : ''}`}><i style={{ width: `${d.pct}%` }} /><span>{d.label}</span><span>{d.pct}%</span></div>
      ))}
    </div>
  );
}
