import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  const sq = (bg: string) => <div style={{ width: 52, height: 52, borderRadius: 10, background: bg, margin: 6 }} />;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#111', display: 'flex', flexWrap: 'wrap',
        alignItems: 'center', justifyContent: 'center', padding: 22 }}>
        <div style={{ display: 'flex' }}>{sq('#1fa463')}{sq('#f5f4ef')}</div>
        <div style={{ display: 'flex' }}>{sq('#f5f4ef')}{sq('#1fa463')}</div>
      </div>
    ),
    size,
  );
}
