import { ImageResponse } from 'next/og';

export const alt = 'KPQuizzle — Daily K-pop Quiz & Guess the Song Game';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const GRID = ['#1fa463', '#1fa463', '#2b2b2b', '#1fa463', '#1fa463', '#1fa463', '#1fa463'];

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        background: '#f5f4ef', color: '#111', padding: '72px 84px', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', fontSize: 30, letterSpacing: 6, fontWeight: 800 }}>
          KPQUIZZLE<span style={{ color: '#8a8880', marginLeft: 14, fontWeight: 500 }}>DAILY</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -3, lineHeight: 1.05 }}>Daily K-pop Quiz</div>
          <div style={{ fontSize: 40, color: '#555', marginTop: 22 }}>6 questions + guess the song from 2 seconds</div>
          <div style={{ display: 'flex', marginTop: 40 }}>
            {GRID.map((c, i) => (
              <div key={i} style={{ width: 64, height: 64, borderRadius: 10, background: c, marginRight: 14 }} />
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, color: '#8a8880' }}>
          <span>kpquizzle.com</span><span>New quiz every day · Global leaderboard</span>
        </div>
      </div>
    ),
    size,
  );
}
