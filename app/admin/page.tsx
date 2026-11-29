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
type Reserve = { id: string; category: string; text: string; answers: DbAnswer[]; note: string | null };
const CATS = ['그룹', '멤버 신상', '멤버 목록', '연도별 노래', '제목·노래 상식', '아티스트 곡', '확인 필요', '기타'];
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
  const [reserves, setReserves] = useState<Reserve[]>([]);
  const [pending, setPending] = useState<Record<number, string>>({});   // 문제 칸 → 가져온 예비 문제 id (저장 시 삭제)
  const [picker, setPicker] = useState<{ i: number; mode: 'pick' | 'send' } | null>(null);
  const [cat, setCat] = useState('전체');
  const [view, setView] = useState<'quiz' | 'reserve' | 'stats' | 'rejects'>('quiz');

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

  const loadReserves = useCallback(async () => {
    const { data } = await sb().from('kq_reserve').select('id,category,text,answers,note').order('category').order('created_at');
    setReserves((data as Reserve[]) ?? []);
  }, []);

  const loadDate = useCallback(async (date: string) => {
    setErr(''); setPending({});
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
  useEffect(() => { if (state === 'ok') { loadList(); loadReserves(); loadDate(todayKST()); } }, [state, loadList, loadDate, loadReserves]);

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
    const used = Object.values(pending);
    if (used.length) {
      const { error: e2 } = await sb().from('kq_reserve').delete().in('id', used);
      if (e2) setErr('퀴즈는 저장했지만 사용한 예비 문제 삭제에 실패했어요: ' + e2.message);
    }
    flash(used.length ? `저장했어요 · 예비 문제 ${used.length}개 사용(삭제)` : '저장했어요');
    loadList(); loadReserves(); loadDate(draft.quiz_date);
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

  function applyReserve(i: number, r: Reserve) {
    if (plays > 0 && !confirm('이미 플레이한 퀴즈예요. 문제를 바꾸면 기존 기록과 맞지 않게 됩니다. 계속할까요?')) return;
    setP(i, { text: r.text, raw: toRaw(r.answers ?? []), kind: 'text' });
    setPending((m) => ({ ...m, [i]: r.id }));
    setPicker(null); flash('바꿨어요 — 저장을 눌러야 반영되고, 그때 예비 문제에서 지워집니다');
  }

  async function sendToReserve(i: number, category: string) {
    const p = draft.prompts[i];
    const answers = parseRaw(p.raw);
    if (!p.text.trim() || !answers.length) return setErr('문제와 정답이 있어야 예비로 보낼 수 있어요');
    const { error } = await sb().from('kq_reserve').insert({ category, text: p.text.trim(), answers, note: `${draft.quiz_date} Q${i + 1}에서 보냄` });
    if (error) return setErr(error.message);
    await loadReserves();
    flash('예비 문제로 보냈어요 — 이 칸에 넣을 문제를 고르세요');
    setPicker({ i, mode: 'pick' });
  }

  async function deleteReserve(id: string) {
    if (!confirm('이 예비 문제를 삭제할까요?')) return;
    const { error } = await sb().from('kq_reserve').delete().eq('id', id);
    if (error) return setErr(error.message);
    loadReserves();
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
      <Alerts list={list} reserves={reserves.length} onReserve={() => setView('reserve')} onNew={() => { setView('quiz'); newNext(); }} />
      <div className="admin">
        <aside className="side">
          <button className="btn sm block" onClick={() => { setView('quiz'); newNext(); }} style={{ marginBottom: 8 }}>+ 다음 날짜 새 퀴즈</button>
          <button className={`btn ghost sm block`} onClick={() => setView(view === 'reserve' ? 'quiz' : 'reserve')} style={{ marginBottom: 14 }}>
            {view === 'reserve' ? '← 퀴즈 편집으로' : `예비 문제 ${reserves.length}개`}
          </button>
          <button className="btn ghost sm block" onClick={() => setView(view === 'stats' ? 'quiz' : 'stats')} style={{ marginBottom: 14, marginTop: -6 }}>
            {view === 'stats' ? '← 퀴즈 편집으로' : '접속 통계'}
          </button>
          <button className="btn ghost sm block" onClick={() => setView(view === 'rejects' ? 'quiz' : 'rejects')} style={{ marginBottom: 14, marginTop: -6 }}>
            {view === 'rejects' ? '← 퀴즈 편집으로' : '자주 나온 오답'}
          </button>
          {list.map((q) => (
            <button key={q.quiz_date} className={`link ${q.quiz_date === draft.quiz_date ? 'on' : ''}`} onClick={() => { setView('quiz'); loadDate(q.quiz_date); }}>
              <span><i className={`dot ${q.published ? 'pub' : ''}`} /><span className="mono">{q.quiz_date}</span>{q.quiz_date === today && ' ·오늘'}</span>
              <span className="mute mono">{q.plays?.[0]?.count ?? 0}</span>
            </button>
          ))}
        </aside>

        {view === 'rejects' ? <RejectsView onOpen={(d) => { setView('quiz'); loadDate(d); }} /> : view === 'stats' ? <StatsView /> : view === 'reserve' ? <ReserveView reserves={reserves} onDelete={deleteReserve} onChanged={loadReserves} setErr={setErr} /> : (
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
              {p.kind === 'text' && (
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <button className="btn ghost sm" onClick={() => setPicker({ i, mode: 'pick' })}>예비에서 교체</button>
                  <button className="btn ghost sm" onClick={() => setPicker({ i, mode: 'send' })}>이 문제를 예비로 보내기</button>
                  {pending[i] && <span className="mute" style={{ fontSize: 12 }}>예비 문제로 바꿈 · 저장하면 예비 목록에서 지워져요</span>}
                </div>
              )}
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
        )}
      </div>
      {picker && (
        <div className="modal-bg" onClick={() => setPicker(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            {picker.mode === 'send' ? (
              <>
                <div className="h2">Q{picker.i + 1}을 예비 문제로 보내기</div>
                <p className="mute" style={{ fontSize: 13 }}>카테고리를 고르세요. 보낸 뒤 이 칸에 넣을 예비 문제를 고르는 화면으로 넘어갑니다.</p>
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  {CATS.map((c) => <button key={c} className="btn ghost sm" onClick={() => sendToReserve(picker.i, c)}>{c}</button>)}
                </div>
              </>
            ) : (
              <>
                <div className="h2">Q{picker.i + 1}에 넣을 예비 문제</div>
                <div className="row" style={{ flexWrap: 'wrap', margin: '8px 0' }}>
                  {['전체', ...CATS].map((c) => {
                    const n = c === '전체' ? reserves.length : reserves.filter((r) => r.category === c).length;
                    return n ? <button key={c} className={`btn sm ${cat === c ? '' : 'ghost'}`} onClick={() => setCat(c)}>{c} {n}</button> : null;
                  })}
                </div>
                <div className="rlist">
                  {reserves.filter((r) => (cat === '전체' || r.category === cat) && !Object.values(pending).includes(r.id)).map((r) => (
                    <button key={r.id} className="ritem" onClick={() => applyReserve(picker.i, r)}>
                      <span className="chip">{r.category}</span> {r.text}
                      <span className="mute mono" style={{ fontSize: 12 }}> · 정답 {r.answers?.length ?? 0}개{r.note ? ` · ${r.note}` : ''}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="row" style={{ marginTop: 12 }}><span className="grow" /><button className="btn ghost sm" onClick={() => setPicker(null)}>닫기</button></div>
          </div>
        </div>
      )}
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

function ReserveView({ reserves, onDelete, onChanged, setErr }: { reserves: Reserve[]; onDelete: (id: string) => void; onChanged: () => void; setErr: (s: string) => void }) {
  const [cat, setCat] = useState('전체');
  const [nc, setNc] = useState(CATS[0]);
  const [text, setText] = useState('');
  const [raw, setRaw] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  async function add() {
    const answers = parseRaw(raw);
    if (!text.trim() || !answers.length) return setErr('문제와 정답을 입력하세요');
    const { error } = await sb().from('kq_reserve').insert({ category: nc, text: text.trim(), answers });
    if (error) return setErr(error.message);
    setText(''); setRaw(''); onChanged();
  }
  const cats = ['전체', ...Array.from(new Set([...CATS, ...reserves.map((r) => r.category)]))];
  return (
    <section className="stack">
      <h2 className="h2" style={{ margin: 0 }}>예비 문제 {reserves.length}개</h2>
      <p className="mute" style={{ fontSize: 13, margin: 0 }}>퀴즈 편집 화면의 &lsquo;예비에서 교체&rsquo;로 쓰면, 퀴즈를 저장할 때 여기서 자동으로 지워집니다.</p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {cats.map((c) => {
          const n = c === '전체' ? reserves.length : reserves.filter((r) => r.category === c).length;
          return n ? <button key={c} className={`btn sm ${cat === c ? '' : 'ghost'}`} onClick={() => setCat(c)}>{c} {n}</button> : null;
        })}
      </div>
      <div className="rlist">
        {reserves.filter((r) => cat === '전체' || r.category === cat).map((r) => (
          <div key={r.id} className="ritem">
            <div className="row">
              <span className="grow" style={{ cursor: 'pointer' }} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className="chip">{r.category}</span> {r.text}
                <span className="mute mono" style={{ fontSize: 12 }}> · 정답 {r.answers?.length ?? 0}개{r.note ? ` · ${r.note}` : ''}</span>
              </span>
              <button className="btn ghost sm" onClick={() => onDelete(r.id)}>삭제</button>
            </div>
            {open === r.id && <pre className="mono mute" style={{ fontSize: 12, whiteSpace: 'pre-wrap', margin: '8px 0 0' }}>{toRaw(r.answers ?? [])}</pre>}
          </div>
        ))}
      </div>
      <div className="pcard">
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <label>새 예비 문제</label>
          <select className="field sm" style={{ width: 150 }} value={nc} onChange={(e) => setNc(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
          <input className="field sm grow" placeholder="예) Name a member of IVE" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <textarea className="field" rows={5} placeholder={'Wonyoung = 원영, 장원영\nYujin = 유진, 안유진'} value={raw} onChange={(e) => setRaw(e.target.value)} />
        <div className="row"><span className="mute mono" style={{ fontSize: 12 }}>정답 {parseRaw(raw).length}개</span><span className="grow" /><button className="btn sm" onClick={add}>추가</button></div>
      </div>
    </section>
  );
}

type Day = { d: string; visitors: number; views: number; plays: number; finished: number };
type Top = { name: string; n: number };
type Stats = {
  from: string; to: string;
  totals: { visitors: number; views: number; plays: number; finished: number; players: number; today_visitors: number; today_plays: number; returning: number };
  daily: Day[]; top: Partial<Record<'pages' | 'refs' | 'countries' | 'devices' | 'langs', Top[]>>;
  quizzes: { quiz_date: string; plays: number; finished: number; avg_correct: number | null; avg_secs: number | null }[];
};

function StatsView() {
  const [days, setDays] = useState(30);
  const [st, setSt] = useState<Stats | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    setSt(null); setErr('');
    sb().rpc('kq_admin_stats', { p_days: days }).then(({ data, error }) => {
      if (error) setErr(errMsg(error.message)); else setSt(data as Stats);
    });
  }, [days]);
  const t = st?.totals;
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
  return (
    <section className="stack">
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <h2 className="h2 grow" style={{ margin: 0 }}>접속 통계</h2>
        {[7, 30, 90].map((n) => <button key={n} className={`btn sm ${days === n ? '' : 'ghost'}`} onClick={() => setDays(n)}>최근 {n}일</button>)}
      </div>
      <div className="err">{err}</div>
      {!st ? !err && <p className="mute">불러오는 중…</p> : (
        <>
          <p className="mute" style={{ fontSize: 12, margin: 0 }}>{st.from} ~ {st.to} (한국 시간) · 방문자는 브라우저 기준(같은 사람이 폰·PC로 오면 2명), 봇 제외, 관리자 화면 제외</p>
          <div className="kpis">
            <Kpi label="오늘 방문자" v={t!.today_visitors} />
            <Kpi label="오늘 플레이" v={t!.today_plays} />
            <Kpi label="기간 방문자" v={t!.visitors} sub={`재방문 ${t!.returning}명 (${pct(t!.returning, t!.visitors)})`} />
            <Kpi label="페이지뷰" v={t!.views} sub={t!.visitors ? `1인당 ${(t!.views / t!.visitors).toFixed(1)}` : ''} />
            <Kpi label="플레이 시작" v={t!.plays} sub={`참여 ${t!.players}명`} />
            <Kpi label="끝까지 푼 비율" v={pct(t!.finished, t!.plays)} sub={`완료 ${t!.finished}건`} />
          </div>
          <DayBars title="일별 방문자" rows={st.daily} pick={(d) => d.visitors} detail={(d) => `방문자 ${d.visitors} · 페이지뷰 ${d.views}`} />
          <DayBars title="일별 플레이 시작" rows={st.daily} pick={(d) => d.plays} detail={(d) => `시작 ${d.plays} · 완료 ${d.finished}`} />
          <div className="tops">
            <TopList title="많이 본 페이지 (조회수)" rows={st.top.pages} />
            <TopList title="유입처 (방문자)" rows={st.top.refs} />
            <TopList title="국가 (방문자)" rows={st.top.countries} />
            <TopList title="기기 (방문자)" rows={st.top.devices} />
            <TopList title="브라우저 언어 (방문자)" rows={st.top.langs} />
          </div>
          <div className="pcard">
            <div className="h2">날짜별 퀴즈 결과</div>
            <table className="stbl">
              <thead><tr><th>날짜</th><th>시작</th><th>완료</th><th>완료율</th><th>평균 정답</th><th>평균 시간</th></tr></thead>
              <tbody>
                {st.quizzes.map((q) => (
                  <tr key={q.quiz_date}><td className="mono">{q.quiz_date}</td><td>{q.plays}</td><td>{q.finished}</td><td>{pct(q.finished, q.plays)}</td>
                    <td>{q.avg_correct ?? '–'}{q.avg_correct !== null && ' / 7'}</td><td>{q.avg_secs !== null ? `${q.avg_secs}초` : '–'}</td></tr>
                ))}
                {!st.quizzes.length && <tr><td colSpan={6} className="mute">이 기간에 퀴즈가 없어요</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Kpi({ label, v, sub }: { label: string; v: number | string; sub?: string }) {
  return <div className="kpi"><div className="mute" style={{ fontSize: 12 }}>{label}</div><div className="kv">{typeof v === 'number' ? v.toLocaleString() : v}</div>{sub && <div className="mute" style={{ fontSize: 11 }}>{sub}</div>}</div>;
}

function DayBars({ title, rows, pick, detail }: { title: string; rows: Day[]; pick: (d: Day) => number; detail: (d: Day) => string }) {
  const [hover, setHover] = useState<Day | null>(null);
  const max = Math.max(1, ...rows.map(pick));
  return (
    <div className="pcard">
      <div className="row"><div className="h2 grow" style={{ margin: 0 }}>{title}</div>
        <span className="mute mono" style={{ fontSize: 12 }}>{hover ? `${hover.d} · ${detail(hover)}` : `최대 ${max.toLocaleString()}`}</span></div>
      <div className="daybars" onMouseLeave={() => setHover(null)}>
        {rows.map((d) => (
          <div key={d.d} className={`bcol ${hover?.d === d.d ? 'on' : ''}`} onMouseEnter={() => setHover(d)} title={`${d.d} · ${detail(d)}`}>
            <i style={{ height: `${(pick(d) / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="row mute mono" style={{ fontSize: 11 }}><span>{rows[0]?.d}</span><span className="grow" /><span>{rows[rows.length - 1]?.d}</span></div>
    </div>
  );
}

function TopList({ title, rows }: { title: string; rows?: Top[] }) {
  const max = Math.max(1, ...(rows ?? []).map((r) => r.n));
  return (
    <div className="pcard">
      <div className="h2">{title}</div>
      {!rows?.length ? <div className="mute" style={{ fontSize: 13 }}>아직 데이터가 없어요</div> : rows.map((r) => (
        <div key={r.name} className="trow">
          <span className="tname">{r.name}</span><span className="tbar"><i style={{ width: `${(r.n / max) * 100}%` }} /></span><span className="mono">{r.n.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

function Alerts({ list, reserves, onReserve, onNew }: { list: QuizItem[]; reserves: number; onReserve: () => void; onNew: () => void }) {
  const today = todayKST();
  const last = list.filter((q) => q.published).map((q) => q.quiz_date).sort().pop();
  const left = last ? Math.round((Date.parse(last) - Date.parse(today)) / 86_400_000) : -1;
  const msgs: React.ReactNode[] = [];
  if (left <= 5) msgs.push(
    <span key="q">{left < 0 ? '공개된 퀴즈가 없어요.' : left === 0 ? `오늘(${last})이 마지막 퀴즈예요.` : `퀴즈가 ${left}일치 남았어요 (마지막 ${last}).`}{' '}
      <button className="btn sm" onClick={onNew}>다음 날짜 만들기</button></span>);
  if (reserves <= 20) msgs.push(<span key="r">예비 문제가 {reserves}개 남았어요. <button className="btn ghost sm" onClick={onReserve}>예비 문제 보기</button></span>);
  if (!msgs.length) return null;
  return <div className="notice stack" style={{ marginBottom: 14 }}>{msgs}</div>;
}

type Reject = { prompt_id: string; quiz_date: string; position: number; text: string; norm: string; sample: string; players: number; last_at: string; labels: string[] | null };

function RejectsView({ onOpen }: { onOpen: (date: string) => void }) {
  const [days, setDays] = useState(14);
  const [rows, setRows] = useState<Reject[] | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [alias, setAlias] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    setErr('');
    const { data, error } = await sb().rpc('kq_admin_rejects', { p_days: days });
    if (error) setErr(errMsg(error.message)); else setRows(data as Reject[]);
  }, [days]);
  useEffect(() => { load(); }, [load]);

  async function accept(r: Reject, label: string | null) {
    const { data, error } = await sb().rpc('kq_admin_accept', { p_prompt: r.prompt_id, p_input: r.sample, p_label: label });
    if (error) return setErr(errMsg(error.message));
    setMsg(`"${r.sample}" → ${label ? `${data.label}의 별칭` : '새 정답'}으로 추가 · ${data.rescored}명 재채점`);
    load();
  }
  async function dismiss(r: Reject) {
    const { error } = await sb().rpc('kq_admin_dismiss', { p_prompt: r.prompt_id, p_norm: r.norm });
    if (error) return setErr(errMsg(error.message));
    load();
  }
  const key = (r: Reject) => r.prompt_id + r.norm;
  return (
    <section className="stack">
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <h2 className="h2 grow" style={{ margin: 0 }}>자주 나온 오답</h2>
        {[7, 14, 60].map((n) => <button key={n} className={`btn sm ${days === n ? '' : 'ghost'}`} onClick={() => setDays(n)}>최근 {n}일 퀴즈</button>)}
      </div>
      <p className="mute" style={{ fontSize: 13, margin: 0 }}>
        플레이어가 입력했지만 정답 목록에 없어 틀린 답이에요(입력한 사람 수 순). 맞는 답이면 &lsquo;새 정답&rsquo;이나 기존 정답의 &lsquo;별칭&rsquo;으로 추가하세요.
        추가하면 그 답을 25초 안에 입력했던 사람은 처음 입력한 시각 기준으로 자동 재채점됩니다. 틀린 답이면 &lsquo;무시&rsquo;로 목록에서 지우세요.
      </p>
      {msg && <div className="notice">{msg}</div>}
      <div className="err">{err}</div>
      {!rows ? <p className="mute">불러오는 중…</p> : !rows.length ? <p className="mute">처리할 오답이 없어요.</p> : (
        <div className="rlist">
          {rows.map((r) => (
            <div key={key(r)} className="ritem">
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <b className="mono" style={{ fontSize: 16 }}>&ldquo;{r.sample}&rdquo;</b>
                <span className="chip">{r.players}명</span>
                <span className="grow mute" style={{ fontSize: 12, cursor: 'pointer' }} onClick={() => onOpen(r.quiz_date)}>
                  {r.quiz_date} Q{r.position} · {r.text}
                </span>
              </div>
              <div className="row" style={{ flexWrap: 'wrap', marginTop: 6 }}>
                <button className="btn sm" onClick={() => accept(r, null)}>새 정답으로</button>
                <select className="field sm" style={{ width: 200 }} value={alias[key(r)] ?? ''} onChange={(e) => setAlias({ ...alias, [key(r)]: e.target.value })}>
                  <option value="">기존 정답 선택…</option>
                  {(r.labels ?? []).map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
                <button className="btn ghost sm" disabled={!alias[key(r)]} onClick={() => accept(r, alias[key(r)])}>별칭으로 추가</button>
                <span className="grow" />
                <button className="btn ghost sm" onClick={() => dismiss(r)}>무시</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
