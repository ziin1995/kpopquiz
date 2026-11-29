import { ImageResponse } from 'next/og';
import { getShareCard, ordinal, shortDate } from '@/lib/share';

export const runtime = 'edge';   // 로고를 함께 번들 (서버리스 함수에서 public/ 파일을 못 읽는 문제 방지)

export const alt = 'KPQuizzle result';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OG({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getShareCard(id);
  const buf = await fetch(new URL('./og-logo.png', import.meta.url)).then((r) => r.arrayBuffer());
  let bin = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const logo = `data:image/png;base64,${btoa(bin)}`;
  const ink = '#3e3468', mute = '#8a7fae', pink = '#f0689f';
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', background: '#faf6ee', fontFamily: 'sans-serif', color: ink }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={492} height={162} alt="" style={{ imageRendering: 'pixelated' }} />
        {c ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ display: 'flex', fontSize: 30, color: mute, marginTop: 18 }}>{shortDate(c.date)}{c.nickname ? ` · ${c.nickname}` : ''}</div>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 18 }}>
              <div style={{ display: 'flex', fontSize: 120, fontWeight: 800, letterSpacing: -4 }}>{c.correct}/{c.n}</div>
              <div style={{ display: 'flex', marginLeft: 48, gap: 12 }}>
                {c.grid.split('').map((g, i) => (
                  <div key={i} style={{ width: 56, height: 56, borderRadius: 8, background: g === 'G' ? '#4caf6d' : '#3a3550' }} />
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', fontSize: 38, marginTop: 22, gap: 40 }}>
              <span>{ordinal(c.rank)} of {c.total}</span>
              <span>{Number(c.secs).toFixed(2)}s</span>
              {c.streak >= 2 && <span style={{ color: pink }}>{c.streak}-day streak</span>}
            </div>
            <div style={{ display: 'flex', fontSize: 30, color: mute, marginTop: 26 }}>Can you beat it? · kpquizzle.com</div>
          </div>
        ) : (
          <div style={{ display: 'flex', fontSize: 46, fontWeight: 800, marginTop: 40 }}>Daily K-pop Quiz · Guess the Song</div>
        )}
      </div>
    ),
    size,
  );
}
