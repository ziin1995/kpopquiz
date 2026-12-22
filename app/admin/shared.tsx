'use client';
import { parseTime, parseYouTube, fmtTime } from '@/lib/youtube';
import { useClip } from '@/components/AudioClip';

export type DbAnswer = { label: string; aliases: string[] };
export function toRaw(ans: DbAnswer[]): string {
  return ans.map((a) => (a.aliases.length ? `${a.label} = ${a.aliases.join(', ')}` : a.label)).join('\n');
}
export function parseRaw(raw: string): DbAnswer[] {
  return raw.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [label, rest] = l.split('=');
    return { label: label.trim(), aliases: (rest ?? '').split(',').map((s) => s.trim()).filter(Boolean) };
  }).filter((a) => a.label);
}
const YT_ERR: Record<number, string> = {
  2: '잘못된 영상 ID', 5: '재생 오류', 100: '영상을 찾을 수 없음(삭제·비공개)',
  101: '퍼가기 금지 영상 — 다른 업로드(공식 오디오·Topic 채널 등)를 쓰세요', 150: '퍼가기 금지 영상 — 다른 업로드(공식 오디오·Topic 채널 등)를 쓰세요',
};

export function ClipPreview({ url, start }: { url: string; start: string }) {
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

