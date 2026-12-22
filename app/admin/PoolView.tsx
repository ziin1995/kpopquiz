'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { sb, errMsg } from '@/lib/supabase';
import { fmtTime, parseTime, parseYouTube } from '@/lib/youtube';
import { ClipPreview, parseRaw, toRaw, type DbAnswer } from './shared';

export const SLOTS = [
  { k: 'clip', l: '노래 듣고 고르기' }, { k: 'board', l: '보기 8개 중 고르기' }, { k: 'members', l: '멤버 이름' },
  { k: 'facts', l: '상식·신상' }, { k: 'songs', l: '노래 제목' }, { k: 'title', l: '노래 듣고 쓰기' },
] as const;
type Slot = (typeof SLOTS)[number]['k'];
type Item = { id: string; slot: Slot; text: string; kind: 'text' | 'audio'; options: string[] | null; youtube_id: string | null; start_sec: number; clip_sec: number;
  active: boolean; checked: boolean; n: number; ok: number; answers: DbAnswer[] };
type Draft = { id: string | null; slot: Slot; text: string; yt: string; start: string; opts: string; raw: string; active: boolean; checked: boolean };
const isAudio = (s: Slot) => s === 'clip' || s === 'title';
const hasOpts = (s: Slot) => s === 'clip' || s === 'board';
const slotName = (s: Slot) => SLOTS.find((x) => x.k === s)!.l;
const lines = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean);
const blank = (slot: Slot): Draft => ({ id: null, slot, text: slot === 'clip' ? 'Which song is this?' : slot === 'title' ? 'Name this song' : '', yt: '', start: '', opts: '', raw: '', active: true, checked: false });
const toDraft = (p: Item): Draft => ({ id: p.id, slot: p.slot, text: p.text, yt: p.youtube_id ? `https://youtu.be/${p.youtube_id}` : '', start: p.youtube_id ? fmtTime(Number(p.start_sec)) : '',
  opts: (p.options ?? []).join('\n'), raw: toRaw(p.answers), active: p.active, checked: p.checked });

/** 문제은행: 랜덤 출제 대상. 음원 구간 점검, 수정, 추가, 출제 중지 */
export default function PoolView({ openId, flash }: { openId: string | null; flash: (m: string) => void }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [tab, setTab] = useState<Slot | 'todo' | 'all'>(openId ? 'all' : 'todo');
  const [q, setQ] = useState('');
  const [d, setD] = useState<Draft | null>(null);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb().rpc('kq_admin_pool');
    if (error) { setErr(errMsg(error.message)); return [] as Item[]; }
    setItems(data as Item[]); return data as Item[];
  }, []);
  useEffect(() => { load().then((l) => { const p = openId && l.find((x) => x.id === openId); if (p) setD(toDraft(p)); }); }, [load, openId]);

  const todo = useMemo(() => (items ?? []).filter((p) => p.active && p.kind === 'audio' && !p.checked), [items]);
  const shown = (tab === 'todo' ? todo : (items ?? []).filter((p) => tab === 'all' || p.slot === tab))
    .filter((p) => !q.trim() || `${p.text} ${p.answers.map((a) => a.label).join(' ')} ${(p.options ?? []).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()));

  async function save(x: Draft, next = false) {
    setErr('');
    const answers = parseRaw(x.raw), options = hasOpts(x.slot) ? lines(x.opts) : [];
    const yt = isAudio(x.slot) ? parseYouTube(x.yt).id : null;
    if (!x.text.trim()) return setErr('문제를 입력하세요');
    if (!answers.length) return setErr('정답을 입력하세요');
    if (isAudio(x.slot) && !yt) return setErr('유튜브 주소를 확인하세요');
    if (hasOpts(x.slot)) {
      const miss = answers.find((a) => !options.includes(a.label));
      if (options.length < 4) return setErr('보기를 4개 이상 입력하세요');
      if (miss) return setErr(`정답 “${miss.label}”이 보기에 없어요. 보기와 똑같이 적어 주세요`);
    }
    setSaving(true);
    const { error } = await sb().rpc('kq_admin_save_pool', { p: { id: x.id ?? '', slot: x.slot, text: x.text.trim(), kind: isAudio(x.slot) ? 'audio' : 'text', options,
      youtube_id: yt ?? '', start_sec: parseTime(x.start) ?? 0, clip_sec: 2, active: x.active, checked: x.checked, answers } });
    setSaving(false);
    if (error) return setErr(errMsg(error.message));
    flash('저장했어요');
    const after = next ? todo.filter((p) => p.id !== x.id) : [];
    await load();
    setD(after.length ? toDraft(after[0]) : null);
  }

  if (!items) return <section className="stack"><p className="mute">{err || '불러오는 중…'}</p></section>;
  const cur = d?.id ? items.find((p) => p.id === d.id) : null;
  return (
    <section className="stack">
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <h2 className="h2 grow" style={{ margin: 0 }}>문제은행 {items.filter((p) => p.active).length}개</h2>
        <button className="btn sm" onClick={() => { setErr(''); setD(blank(tab === 'todo' || tab === 'all' ? 'board' : tab)); }}>+ 새 문제</button>
      </div>
      {todo.length > 0 && <div className="notice">음원 {todo.length}곡은 아직 구간을 확인하지 않았어요. 시작 시간이 대부분 0:55로 잡혀 있으니 들어 보고 후렴 쪽으로 맞춰 주세요. 목록 위쪽 곡이 먼저 출제됩니다.</div>}

      {d && (
        <div className="pcard" key={d.id ?? 'new'}>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <select className="field sm" style={{ width: 170 }} value={d.slot} onChange={(e) => setD({ ...d, slot: e.target.value as Slot })}>{SLOTS.map((s) => <option key={s.k} value={s.k}>{s.l}</option>)}</select>
            <input className="field sm grow" value={d.text} placeholder="예) Pick a K-pop song that came out in 2016" onChange={(e) => setD({ ...d, text: e.target.value })} />
          </div>
          {isAudio(d.slot) && (
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <input className="field sm grow" placeholder="유튜브 주소" value={d.yt} onChange={(e) => setD({ ...d, yt: e.target.value })} />
              <input className="field sm" style={{ width: 90 }} placeholder="시작 0:47" value={d.start} onChange={(e) => setD({ ...d, start: e.target.value })} />
              {[-5, -1, 1, 5].map((n) => <button key={n} className="btn ghost sm" onClick={() => setD({ ...d, start: fmtTime(Math.max(0, (parseTime(d.start) ?? 0) + n)) })}>{n > 0 ? `+${n}` : n}초</button>)}
              <ClipPreview url={d.yt} start={d.start} />
            </div>
          )}
          {hasOpts(d.slot) && <>
            <label className="mute" style={{ fontSize: 13 }}>보기 (한 줄에 하나)</label>
            <textarea className="field" rows={d.slot === 'clip' ? 4 : 8} value={d.opts} onChange={(e) => setD({ ...d, opts: e.target.value })} />
          </>}
          <label className="mute" style={{ fontSize: 13 }}>{hasOpts(d.slot) ? '정답 (보기와 똑같이, 한 줄에 하나)' : '정답 (한 줄에 하나: 영문 라벨 = 한글, 본명)'}</label>
          <textarea className="field" rows={Math.min(12, Math.max(3, lines(d.raw).length + 1))} value={d.raw} onChange={(e) => setD({ ...d, raw: e.target.value })} />
          <div className="row" style={{ flexWrap: 'wrap', fontSize: 14 }}>
            <label className="row"><input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} /> 출제함</label>
            {isAudio(d.slot) && <label className="row"><input type="checkbox" checked={d.checked} onChange={(e) => setD({ ...d, checked: e.target.checked })} /> 구간 확인함</label>}
            {!!cur && <span className="mute">답한 사람 {cur.n}명 · 정답 {cur.n ? Math.round((100 * cur.ok) / cur.n) : 0}%</span>}
          </div>
          <div className="err">{err}</div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            {isAudio(d.slot) && !cur?.checked && d.id
              ? <button className="btn sm" disabled={saving} onClick={() => save({ ...d, checked: true }, true)}>확인 완료하고 다음 곡</button> : null}
            <button className={`btn sm ${isAudio(d.slot) && !cur?.checked && d.id ? 'ghost' : ''}`} disabled={saving} onClick={() => save(d)}>저장</button>
            <button className="btn ghost sm" onClick={() => { setErr(''); setD(null); }}>닫기</button>
          </div>
        </div>
      )}
      {!d && err && <div className="err">{err}</div>}

      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button className={`btn sm ${tab === 'todo' ? '' : 'ghost'}`} onClick={() => setTab('todo')}>확인할 음원 {todo.length}</button>
        <button className={`btn sm ${tab === 'all' ? '' : 'ghost'}`} onClick={() => setTab('all')}>전체 {items.length}</button>
        {SLOTS.map((s) => <button key={s.k} className={`btn sm ${tab === s.k ? '' : 'ghost'}`} onClick={() => setTab(s.k)}>{s.l} {items.filter((p) => p.slot === s.k).length}</button>)}
      </div>
      <input className="field sm" placeholder="문제·정답 검색" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="rlist">
        {shown.map((p) => (
          <button key={p.id} className="ritem" style={{ opacity: p.active ? 1 : .5 }} onClick={() => { setErr(''); setD(toDraft(p)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <span className="chip">{slotName(p.slot)}</span> {p.kind === 'audio' ? p.answers[0]?.label : p.text}
            <span className="mute mono" style={{ fontSize: 12 }}>{p.kind === 'audio' ? ` · ${fmtTime(Number(p.start_sec))}${p.checked ? ' · 확인함' : ''}` : ` · 정답 ${p.answers.length}개`}{p.n > 0 && ` · ${p.n}명 중 ${Math.round((100 * p.ok) / p.n)}% 정답`}{!p.active && ' · 출제 중지'}</span>
          </button>
        ))}
        {!shown.length && <p className="mute">{tab === 'todo' ? '확인할 음원이 없어요' : '문제가 없어요'}</p>}
      </div>
    </section>
  );
}
