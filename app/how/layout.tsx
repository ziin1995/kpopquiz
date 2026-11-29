import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'How to Play — Rules of the Daily K-pop Quiz',
  description:
    'How KPQuizzle works: 7 K-pop questions a day, 25 seconds each, guess the song from a 2-second clip, and climb the global leaderboard with the fastest correct answers.',
  alternates: { canonical: '/how' },
  openGraph: { url: '/how' },
};
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
