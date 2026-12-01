'use client';
import { useEffect, useRef, useState } from 'react';
import { sb } from '@/lib/supabase';
import { TIME_LIMIT } from '@/lib/game';
import { useLang } from './LangProvider';
import { useClip } from './AudioClip';

export type Prompt = {
  id: string; position: number; text: string; answered: boolean; shown?: boolean;
  kind?: 'text' | 'audio'; youtube_id?: string | null; start_sec?: number; clip_sec?: number;
};
type Reveal = { kind: 'ok'; label: string; secs: number; stat: { pct: number; n: number } | null } | { kind: 'timeout' | 'skipped' };

const LIMIT_MS = TIME_LIMIT * 1000;

export default function Play({ playId, prompts, onDone }: { playId: string; prompts: Prompt[]; onDone: () => void }) {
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
  const lock = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const prompt = prompts[idx];
  const isAudio = prompt?.kind === 'audio' && !!prompt.youtube_id;
  const clip = useClip(isAudio ? prompt.youtube_id ?? null : null, Number(prompt?.start_sec ?? 0), Number(prompt?.clip_sec ?? 2));

  function advance() {
    if (idx + 1 >= prompts.length) onDone();
    else setIdx(idx + 1);
  }

  // 서버에 "문제를 띄운 시각" 기록 → 남은 시간 받기
  async function showPrompt() {
    if (!prompt) return;
    setStarted(true);
    const { data, error } = await sb().rpc('kq_show_prompt', { p_play: playId, p_prompt: prompt.id });
    if (error) { setMsg(te(error)); return; }
    if (data.answered) { advance(); return; }
    const rem = Number(data.remaining_ms);
    setRemaining(rem);
    setDeadline(performance.now() + rem);
    setTimeout(() => inputRef.current?.focus(), 30);
  }

  // 문제가 바뀌면 초기화. 텍스트 문제는 바로 시작, 음원 문제는 재생 버튼을 누를 때 시작
  useEffect(() => {
    if (!prompt) return;
    lock.current = false;
    setReveal(null); setInput(''); setMsg(''); setSuggest(null); setDeadline(null); setRemaining(LIMIT_MS); setStarted(false);
    if (!isAudio || prompt.shown) showPrompt();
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
    const { data, error } = await sb().rpc('kq_submit_guess', { p_play: playId, p_prompt: prompt.id, p_input: value });
    if (error) { lock.current = false; setMsg(te(error)); return; }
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
    if (data.status === 'ok') setReveal({ kind: 'ok', label: data.label, secs: Number(data.secs), stat: data.stat ?? null });
    else if (data.status === 'already_answered') { advance(); return; }
    else setReveal({ kind: data.status === 'timeout' ? 'timeout' : 'skipped' });
    setTimeout(advance, data.status === 'ok' ? 2200 : 1400);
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
      {clip.Host}
      <div className="progress">
        {prompts.map((p, i) => <i key={p.id} className={i < idx ? 'done' : i === idx ? 'now' : ''} />)}
      </div>
      <div className="qnum"><span>Q{String(idx + 1).padStart(2, '0')} / {String(prompts.length).padStart(2, '0')}</span><span className={low ? 'sec-low' : ''}>{Math.ceil(remaining / 1000)}s</span></div>
      <div className="prompt">{prompt.text}</div>

      {isAudio && !reveal && (
        <div className="disc-wrap">
          <button
            type="button"
            className={`disc ${clip.playing ? 'spin' : ''}`}
            onClick={startAudio}
            disabled={!clip.ready && clip.error === null}
            aria-label={t('play.listen')}
          >
            {clip.playing ? '♪' : '▶'}
          </button>
          <div className="disc-hint">
            {clip.error !== null ? t('play.clipError')
              : !clip.ready ? t('play.loadingClip')
              : waitingForPlay ? <>{t('play.listen')}<br />{t('play.timerNote')}</>
              : <button type="button" className="btn ghost sm" onClick={startAudio}>{t('play.replay')}</button>}
          </div>
        </div>
      )}

      {reveal ? (
        <div className="reveal">
          {reveal.kind === 'ok' ? (
            <>
              <div className="eyebrow ok-mark">✓ {t('play.correct')}</div>
              <div className="ans">{reveal.label}</div>
              <div className="pts">{t('play.inSecs', { s: reveal.secs.toFixed(2) })}</div>
              {reveal.stat ? (
                <div className="pct-line">
                  <span className="pct-bar"><i style={{ width: `${Math.max(2, reveal.stat.pct)}%` }} /></span>
                  <span>{reveal.stat.pct <= 5 && <b>{t('play.rare')} </b>}{t('play.pct', { p: reveal.stat.pct, n: reveal.stat.n })}</span>
                </div>
              ) : <div className="mute" style={{ fontSize: 12, marginTop: 6 }}>{t('play.pctSoon')}</div>}
            </>
          ) : (
            <>
              <div className="eyebrow x-mark">✗</div>
              <div className="ans">{reveal.kind === 'timeout' ? t('play.timeout') : t('play.skipped')}</div>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="timer"><div ref={barRef} /></div>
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
