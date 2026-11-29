import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import { getShareCard } from '@/lib/share';
import { SITE_NAME } from '@/lib/site';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const c = await getShareCard(id);
  if (!c) return { title: 'Result not found', robots: { index: false } };
  const title = `${c.nickname ?? 'A player'} scored ${c.correct}/${c.n} on ${SITE_NAME} (${c.date})`;
  const description = `Rank #${c.rank} of ${c.total} · ${Number(c.secs).toFixed(2)}s${c.streak >= 2 ? ` · ${c.streak}-day streak` : ''}. Can you beat it? Play today's daily K-pop quiz.`;
  return { title, description, robots: { index: false, follow: true },
    openGraph: { title, description, url: `/s/${id}` }, twitter: { card: 'summary_large_image', title, description } };
}

export default async function SharePage({ params }: Props) {
  const { id } = await params;
  const c = await getShareCard(id);
  if (!c) notFound();
  return (
    <main className="wrap">
      <Header />
      <div className="center" style={{ marginTop: 28 }}>
        <div className="eyebrow">KPQuizzle · {c.date}</div>
        <p className="mute" style={{ margin: '10px 0 4px' }}>{c.nickname ?? 'A player'}</p>
        <div className="score-big">{c.correct}/{c.n}</div>
        <div className="grid-emoji">{c.grid.split('').map((g) => (g === 'G' ? '🟩' : '⬛')).join('')}</div>
      </div>
      <div className="stats">
        <div><b>#{c.rank}</b><span>of {c.total}</span></div>
        <div><b>{Number(c.secs).toFixed(2)}s</b><span>time</span></div>
        <div><b>{c.streak >= 1 ? `🔥${c.streak}` : '-'}</b><span>streak</span></div>
      </div>
      <Link className="btn block" href="/" style={{ marginTop: 8 }}>Play today&apos;s quiz</Link>
      <p className="center mute" style={{ fontSize: 13, marginTop: 18 }}>A new K-pop quiz every day · 6 questions + 1 song clip</p>
    </main>
  );
}
