'use client';
import { useEffect, useRef, useState } from 'react';
import { sb, errMsg } from '@/lib/supabase';
import { TIME_LIMIT, tierOf } from '@/lib/game';

export type Prompt = { id: string; position: number; text: string; answered: boolean };
type Reveal =
  | { kind: 'ok'; label: string; pct: number; points: number }
  | { kind: 'timeout' | 'skipped' };

const LIMIT_MS = TIME_LIMIT * 1000;

export default function Play({ playId, prompts, onDone }: { playId: string; prompts: Prompt[]; onDone: () => void }) {
  const firstOpen = prompts.findIndex((p) => !p.answered);
  const [idx, setIdx] = useState(firstOpen < 0 ? prompts.length - 1 : firstOpen);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(LIMIT_MS);
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState('');
  const [shake, setShake] = useState(false);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [suggest, setSuggest] = useState<string | null>(null);
  const lock = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const prompt = prompts[idx];

  function advance() {
    if (idx + 1 >= prompts.length) onDone();
    else setIdx(idx + 1);
  }

  // 문제 표시 → 서버에 시작 시각 기록, 남은 시간 받기
  useEffect(() => {
    if (!prompt) return;
    let cancelled = false;
    lock.current = false;
    setReveal(null); setInput(''); setMsg(''); setSuggest(null); setDeadline(null); setRemaining(LIMIT_MS);
    (async () => {
      const { data, error } = await sb().rpc('kq_show_prompt', { p_play: playId, p_prompt: prompt.id });
      if (cancelled) return;
      if (error) { setMsg(errMsg(error.message)); return; }
      if (data.answered) { advance(); return; }
      const rem = Number(data.remaining_ms);
      setRemaining(rem);
      setDeadline(performance.now() + rem);
      setTimeout(() => inputRef.current?.focus(), 30);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const sendRef = useRef<(v: string) => void>(() => {});

  async function send(value: string) {
    if (lock.current || !prompt) return;
    lock.current = true;
    const { data, error } = await sb().rpc('kq_submit_guess', { p_play: playId, p_prompt: prompt.id, p_input: value });
    if (error) { lock.current = false; setMsg(errMsg(error.message)); return; }
    if (data.status === 'invalid') {
      lock.current = false;
      if (data.suggest) {
        setSuggest(data.suggest);
        setMsg('');
        return;
      }
      setSuggest(null);
      setMsg(`'${value}' — 목록에 없는 답이에요`);
      setShake(true); setTimeout(() => setShake(false), 360);
      setInput('');
      inputRef.current?.focus();
      return;
    }
    setDeadline(null);
    setSuggest(null);
    if (data.status === 'ok') setReveal({ kind: 'ok', label: data.label, pct: Number(data.pct), points: data.points });
    else if (data.status === 'already_answered') { advance(); return; }
    else setReveal({ kind: data.status === 'timeout' ? 'timeout' : 'skipped' });
    setTimeout(advance, 1700);
  }
  sendRef.current = send;

  // 타이머
  useEffect(() => {
    if (deadline === null) return;
    const t = setInterval(() => {
      const r = Math.max(0, deadline - performance.now());
      setRemaining(r);
      if (r <= 0) sendRef.current('');
    }, 100);
    return () => clearInterval(t);
  }, [deadline]);

  if (!prompt) return null;
  const pct = Math.max(0, Math.min(100, (remaining / LIMIT_MS) * 100));
  const tier = reveal?.kind === 'ok' ? tierOf(reveal.points) : tierOf(0);

  return (
    <div>
      <div className="progress">
        {prompts.map((p, i) => <i key={p.id} className={i < idx ? 'done' : i === idx ? 'now' : ''} />)}
      </div>
      <div className="qnum"><span>Q{String(idx + 1).padStart(2, '0')} / {String(prompts.length).padStart(2, '0')}</span><span>{Math.ceil(remaining / 1000)}s</span></div>
      <div className="prompt">{prompt.text}</div>

      {reveal ? (
        <div className="reveal">
          <span className={`chip ${tier.cls}`}>{tier.emoji} {tier.name}</span>
          {reveal.kind === 'ok' ? (
            <>
              <div className="ans">{reveal.label}</div>
              <div className="mute">지금까지 {reveal.pct}%가 같은 답</div>
              <div className="pts">+{reveal.points}</div>
            </>
          ) : (
            <div className="ans">{reveal.kind === 'timeout' ? '시간 초과' : '패스'}</div>
          )}
        </div>
      ) : (
        <>
          <div className={`timer ${remaining < 6000 ? 'low' : ''}`}><div style={{ width: `${pct}%` }} /></div>
          <form
            className={shake ? 'shake' : ''}
            onSubmit={(e) => { e.preventDefault(); if (input.trim()) send(input.trim()); }}
          >
            <input
              ref={inputRef}
              className="field"
              value={input}
              onChange={(e) => { setInput(e.target.value); if (msg) setMsg(''); if (suggest) setSuggest(null); }}
              placeholder="답을 입력하고 Enter"
              autoComplete="off" autoCorrect="off" spellCheck={false}
              disabled={deadline === null}
            />
            {suggest ? (
              <div className="suggest">
                <span>혹시 <b>{suggest}</b> 말인가요?</span>
                <div className="row">
                  <button type="button" className="btn sm" onClick={() => send(suggest)}>맞아요</button>
                  <button type="button" className="btn ghost sm" onClick={() => { setSuggest(null); setInput(''); inputRef.current?.focus(); }}>아니요</button>
                </div>
              </div>
            ) : (
              <div className="err">{msg}</div>
            )}
            <div className="row" style={{ marginTop: 8 }}>
              <button type="submit" className="btn grow" disabled={!input.trim() || deadline === null}>제출</button>
              <button type="button" className="btn ghost" onClick={() => send('')} disabled={deadline === null}>패스</button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
