import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'How to Play — Rules of the K-pop Quiz',
  description:
    'How KPQuizzle works: 7 random K-pop questions per game, 25 seconds each, many right answers, and the % of fans who said the same as you.',
  alternates: { canonical: '/how' },
  openGraph: { url: '/how' },
};
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
