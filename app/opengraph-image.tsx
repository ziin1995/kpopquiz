import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'KPQuizzle — Daily K-pop Quiz & Guess the Song Game';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OG() {
  const png = await readFile(join(process.cwd(), 'public/kpquizzle-logo.png'));
  const logo = `data:image/png;base64,${png.toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', background: '#faf6ee', fontFamily: 'sans-serif' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={984} height={324} alt="" style={{ imageRendering: 'pixelated' }} />
        <div style={{ display: 'flex', fontSize: 46, fontWeight: 800, color: '#3e3468', marginTop: 44, letterSpacing: -1 }}>
          Daily K-pop Quiz · Guess the Song
        </div>
        <div style={{ display: 'flex', fontSize: 30, color: '#8a7fae', marginTop: 14 }}>
          New quiz every day · Global leaderboard · kpquizzle.com
        </div>
      </div>
    ),
    size,
  );
}
