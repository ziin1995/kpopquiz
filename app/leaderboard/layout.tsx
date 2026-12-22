import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'K-pop Quiz Leaderboard — Top Players',
  description: 'The best K-pop quiz scores this week and of all time on KPQuizzle, from fans around the world. Ranked by correct answers, then speed.',
  alternates: { canonical: '/leaderboard' },
  openGraph: { url: '/leaderboard' },
};
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
