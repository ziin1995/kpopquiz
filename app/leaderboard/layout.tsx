import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'K-pop Quiz Leaderboard — Today’s Top Players',
  description: 'See who answered today’s K-pop quiz fastest. Daily global leaderboard for KPQuizzle, ranked by correct answers and total time.',
  alternates: { canonical: '/leaderboard' },
  openGraph: { url: '/leaderboard' },
};
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
