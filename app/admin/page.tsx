'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { sb, errMsg } from '@/lib/supabase';
import { shiftDate, todayKST } from '@/lib/game';
import { parseTime, parseYouTube, fmtTime } from '@/lib/youtube';
import { useClip } from '@/components/AudioClip';

type Kind = 'text' | 'audio';
// raw: "라벨 = 별칭1, 별칭2" 한 줄에 하나 / yt: 유튜브 URL 또는 ID / start: "47" 또는 "0:47"
type DraftPrompt = { text: string; raw: string; kind: Kind; yt: string; start: string };
type Draft = { quiz_date: string; title: string; published: boolean; prompts: DraftPrompt[] };
type QuizItem = { quiz_date: string; title: string | null; published: boolean; plays: { count: number }[] };
type DbAnswer = { label: string; aliases: string[] };
type DbPrompt = { position: number; text: string; kind: Kind; youtube_id: string | null; start_sec: number; answers: DbAnswer[] };

const blank = (kind: Kind = 'text'): DraftPrompt => ({ text: kind === 'audio' ? 'Name this song' : '', raw: '', kind, yt: '', start: '' });
const EMPTY = (): DraftPrompt[] => [...Array.from({ length: 6 }, () => blank()), blank('audio')];

function toRaw(ans: DbAnswer[]): string {
  return ans.map((a) => (a.aliases.length ? `${a.label} = ${a.aliases.join(', ')}` : a.label)).join('\n');
}
function parseRaw(raw: string): DbAnswer[] {
  return raw.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [label, rest] = l.split('=');
    return { label: label.trim(), aliases: (rest ?? '').split(',').map((s) => s.trim()).filter(Boolean) };
  }).filter((a) => a.label);
}
function toPayload(d: Draft) {
  return {
    quiz_date: d.quiz_date, title: d.title, published: d.published,
    prompts: d.prompts.filter((p) => p.text.trim()).map((p) => ({
      text: p.text.trim(), kind: p.kind,
      ...(p.kind === 'audio' ? { youtube_id: parseYouTube(p.yt).id ?? '', start_sec: parseTime(p.start) ?? 0, clip_sec: 2 } : {}),
      answers: parseRaw(p.raw),
    })),
  };
}

export default function Admin() {
  const [state, setState] = useState<'loading' | 'login' | 'denied' | 'ok'>('loading');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [list, setList] = useState<QuizItem[]>([]);
  const [draft, setDraft] = useState<Draft>({ quiz_date: todayKST(), title: '', published: false, prompts: EMPTY() });
  const [plays, setPlays] = useState(0);
  const [json, setJson] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [saving, setSaving] = useState(false);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2000); };

  const check = useCallback(async () => {
    const s = sb();
    const { data } = await s.auth.getSession();
    const u = data.session?.user;
    if (!u || u.is_anonymous) return setState('login');
    const { data: ok } = await s.rpc('kq_is_admin');
    setState(ok ? 'ok' : 'denied');
  }, []);

  const loadList = useCallback(async () => {
    const { data } = await sb().from('kq_quizzes').select('quiz_date,title,published,plays:kq_plays(count)').order('quiz_date', { ascending: false }).limit(90);
    setList((data as QuizItem[]) ?? []);
  }, []);

  const loadDate = useCallback(async (date: string) => {
    setErr('');
    const { data } = await sb().from('kq_quizzes')
      .select('quiz_date,title,published,plays:kq_plays(count),prompts:kq_prompts(position,text,kind,youtube_id,start_sec,answers:kq_answers(label,aliases))')
      .eq('quiz_date', date).maybeSingle();
    if (!data) { setDraft({ quiz_date: date, title: '', published: false, prompts: EMPTY() }); setPlays(0); return; }
    const ps = ((data.prompts as DbPrompt[]) ?? []).sort((a, b) => a.position - b.position);
    setDraft({
      quiz_date: data.quiz_date, title: data.title ?? '', published: data.published,
      prompts: ps.length ? ps.map((p) => ({
        text: p.text, raw: toRaw(p.answers ?? []), kind: p.kind ?? 'text',
        yt: p.youtube_id ? `https://youtu.be/${p.youtube_id}` : '', start: p.youtube_id ? fmtTime(Number(p.start_sec)) : '',
      })) : EMPTY(),
    });
    setPlays((data.plays as { count: number }[])?.[0]?.count ?? 0);
  }, []);

  useEffect(() => { check(); }, [check]);
  useEffect(() => { if (state === 'ok') { loadList(); loadDate(todayKST()); } }, [state, loadList, loadDate]);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    const { error } = await sb().auth.signInWithPassword({ email, password: pw });
    if (error) return setErr(error.message);
    check();
  }

  async function save() {
    setSaving(true); setErr('');
    const payload = toPayload(draft);
    if (!payload.prompts.length) { setSaving(false); return setErr('문제를 하나 이상 입력하세요'); }
    const empty = payload.prompts.findIndex((p) => p.answers.length === 0);
    if (empty >= 0) { setSaving(false); return setErr(`Q${empty + 1}에 정답이 없습니다`); }
    const noYt = payload.prompts.findIndex((p) => p.kind === 'audio' && !p.youtube_id);
    if (noYt >= 0) { setSaving(false); return setErr(`Q${noYt + 1}: 유튜브 주소를 확인하세요`); }
    const { error } = await sb().rpc('kq_admin_save_quiz', { p: payload });
    setSaving(false);
    if (error) return setErr(errMsg(error.message));
    flash('저장했어요'); loadList(); loadDate(draft.quiz_date);
  }

  async function remove() {
    if (!confirm(`${draft.quiz_date} 퀴즈와 플레이 기록 ${plays}건을 영구 삭제합니다. 계속할까요?`)) return;
    const { error } = await sb().from('kq_quizzes').delete().eq('quiz_date', draft.quiz_date);
    if (error) return setErr(error.message);
    flash('삭제했어요'); loadList(); loadDate(draft.quiz_date);
  }

  function newNext() {
    const latest = list[0]?.quiz_date;
    const base = latest && latest >= todayKST() ? shiftDate(latest, 1) : todayKST();
    loadDate(base);
  }

  function applyJson() {
    try {
      const j = JSON.parse(json ?? '');
      setDraft({
        quiz_date: j.quiz_date ?? draft.quiz_date, title: j.title ?? '', published: !!j.published,
        prompts: (j.prompts ?? []).map((p: { text: string; kind?: Kind; youtube_id?: string; youtube_url?: string; start_sec?: number | string; answers: (DbAnswer | string)[] }) => ({
          text: p.text,
          kind: p.kind === 'audio' ? 'audio' : 'text',
          yt: p.youtube_url || (p.youtube_id ? `https://youtu.be/${p.youtube_id}` : ''),
          start: p.start_sec !== undefined && p.start_sec !== '' ? fmtTime(typeof p.start_sec === 'number' ? p.start_sec : parseTime(String(p.start_sec)) ?? 0) : '',
          raw: toRaw((p.answers ?? []).map((a) => (typeof a === 'string' ? { label: a, aliases: [] } : { label: a.label, aliases: a.aliases ?? [] }))),
        })),
      });
      setJson(null); flash('불러왔어요 — 저장을 눌러야 반영됩니다');
    } catch { setErr('JSON 형식이 올바르지 않습니다'); }
  }

  const setP = (i: number, patch: Partial<DraftPrompt>) =>
    setDraft((d) => ({ ...d, prompts: d.prompts.map((p, j) => (j === i ? { ...p, ...patch } : p)) }));

  if (state === 'loading') return <main className="wrap"><p className="mute">확인 중…</p></main>;

  if (state === 'login' || state === 'denied') return (
    <main className="wrap">
      <header className="hd"><Link href="/" className="logo">KPQUIZZLE <span>ADMIN</span></Link></header>
      <h1 className="h1">관리자 로그인</h1>
      {state === 'denied' && <p className="notice">이 계정은 관리자 권한이 없어요. admins 테이블에 등록하세요.</p>}
      <form className="stack" onSubmit={login} style={{ marginTop: 16 }}>
        <input className="field" type="email" placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" type="password" placeholder="비밀번호" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="btn block">로그인</button>
      </form>
      <div className="err">{err}</div>
    </main>
  );

  const today = todayKST();
  return (
    <main className="wrap wide">
      <header className="hd">
        <Link href="/" className="logo">KPQUIZZLE <span>ADMIN</span></Link>
        <button className="btn ghost sm" onClick={async () => { await sb().auth.signOut(); setState('login'); }}>로그아웃</button>
      </header>
      <div className="admin">
        <aside className="side">
          <button className="btn sm block" onClick={newNext} style={{ marginBottom: 14 }}>+ 다음 날짜 새 퀴즈</button>
          {list.map((q) => (
            <button key={q.quiz_date} className={`link ${q.quiz_date === draft.quiz_date ? 'on' : ''}`} onClick={() => loadDate(q.quiz_date)}>
              <span><i className={`dot ${q.published ? 'pub' : ''}`} /><span className="mono">{q.quiz_date}</span>{q.quiz_date === today && ' ·오늘'}</span>
              <span className="mute mono">{q.plays?.[0]?.count ?? 0}</span>
            </button>
          ))}
        </aside>

        <section className="stack">
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <input className="field sm" type="date" style={{ width: 170 }} value={draft.quiz_date} onChange={(e) => loadDate(e.target.value)} />
            <input className="field sm grow" placeholder="퀴즈 제목 (선택)" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <label className="row" style={{ fontSize: 14 }}>
              <input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} /> 공개
            </label>
          </div>
          {plays > 0 && <div className="notice">이미 {plays}명이 플레이했어요. 정답을 지우거나 라벨을 바꾸면 기존 점수가 달라집니다. 별칭 추가는 안전해요.</div>}
          <p className="mute" style={{ fontSize: 13, margin: 0 }}>
            정답은 한 줄에 하나씩 <code>영문 라벨 = 한글, 본명</code> (라벨이 화면에 표시됨). 음원 문제는 곡 제목을 정답으로 넣고 미리듣기로 구간을 확인하세요. 대소문자·띄어쓰기·특수문자는 무시하고 비교합니다. 공개 + 해당 날짜(KST 자정)가 되면 열립니다.
          </p>

          {draft.prompts.map((p, i) => (
            <div className="pcard" key={i}>
              <div className="row">
                <label>Q{String(i + 1).padStart(2, '0')}</label>
                <select className="field sm" style={{ width: 110 }} value={p.kind} onChange={(e) => setP(i, { kind: e.target.value as Kind, ...(e.target.value === 'audio' && !p.text ? { text: 'Name this song' } : {}) })}>
                  <option value="text">텍스트</option>
                  <option value="audio">음원(2초)</option>
                </select>
                <input className="field sm grow" placeholder={p.kind === 'audio' ? 'Name this song' : '예) Name a member of BTS'} value={p.text} onChange={(e) => setP(i, { text: e.target.value })} />
                <button className="btn ghost sm" onClick={() => setDraft((d) => ({ ...d, prompts: d.prompts.filter((_, j) => j !== i) }))}>삭제</button>
              </div>
              {p.kind === 'audio' && (
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <input className="field sm grow" placeholder="유튜브 주소 (공유 링크의 ?t=47 도 인식)" value={p.yt}
                    onChange={(e) => {
                      const v = e.target.value; const { start } = parseYouTube(v);
                      setP(i, { yt: v, ...(start !== null && !p.start ? { start: fmtTime(start) } : {}) });
                    }} />
                  <input className="field sm" style={{ width: 110 }} placeholder="시작 0:47" value={p.start} onChange={(e) => setP(i, { start: e.target.value })} />
                  <ClipPreview url={p.yt} start={p.start} />
                </div>
              )}
              <textarea className="field" rows={p.kind === 'audio' ? 2 : 5} placeholder={p.kind === 'audio' ? 'Dynamite = 다이너마이트' : 'Jungkook = 정국, 전정국\nJimin = 지민, 박지민'} value={p.raw} onChange={(e) => setP(i, { raw: e.target.value })} />
              <div className="mute mono" style={{ fontSize: 12 }}>정답 {parseRaw(p.raw).length}개</div>
            </div>
          ))}
          <button className="btn ghost" onClick={() => setDraft((d) => ({ ...d, prompts: [...d.prompts, blank()] }))}>+ 문제 추가</button>

          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn" onClick={save} disabled={saving}>{saving ? '저장 중…' : '저장'}</button>
            <button className="btn ghost" onClick={() => setJson(JSON.stringify(toPayload(draft), null, 2))}>JSON 보기/붙여넣기</button>
            <span className="grow" />
            <button className="btn ghost" onClick={remove}>퀴즈 삭제</button>
          </div>
          <div className="err">{err}</div>

          {json !== null && (
            <div className="pcard">
              <div className="mute" style={{ fontSize: 13 }}>AI나 스프레드시트로 만든 문제를 이 형식으로 붙여넣고 &lsquo;적용&rsquo; → &lsquo;저장&rsquo;. answers는 문자열 배열도 됩니다.</div>
              <textarea className="field mono" rows={16} value={json} onChange={(e) => setJson(e.target.value)} />
              <div className="row"><button className="btn sm" onClick={applyJson}>적용</button><button className="btn ghost sm" onClick={() => setJson(null)}>닫기</button></div>
            </div>
          )}
        </section>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}

const YT_ERR: Record<number, string> = {
  2: '잘못된 영상 ID', 5: '재생 오류', 100: '영상을 찾을 수 없음(삭제·비공개)',
  101: '퍼가기 금지 영상 — 다른 업로드(공식 오디오·Topic 채널 등)를 쓰세요', 150: '퍼가기 금지 영상 — 다른 업로드(공식 오디오·Topic 채널 등)를 쓰세요',
};

function ClipPreview({ url, start }: { url: string; start: string }) {
  const id = parseYouTube(url).id;
  const sec = parseTime(start) ?? 0;
  const clip = useClip(id, sec, 2);
  if (!url.trim()) return null;
  if (!id) return <span className="err" style={{ margin: 0 }}>유튜브 주소를 인식하지 못했어요</span>;
  return (
    <>
      {clip.Host}
      <button type="button" className="btn sm" onClick={clip.play} disabled={!clip.ready}>
        {clip.playing ? '♪ 재생 중' : clip.ready ? `▶ 2초 미리듣기 (${fmtTime(sec)})` : '불러오는 중…'}
      </button>
      {clip.error !== null && <span className="err" style={{ margin: 0 }}>{YT_ERR[clip.error] ?? `오류 ${clip.error}`}</span>}
    </>
  );
}
