import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'KPOPQUIZ — 매일 케이팝 퀴즈',
  description: '하루 7문제. 남들이 떠올리지 못한 답일수록 높은 점수.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f5f4ef' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
