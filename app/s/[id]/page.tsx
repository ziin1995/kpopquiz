import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import { Faces } from '@/components/Stage';
import { getShareCard } from '@/lib/share';
import { flag } from '@/lib/flag';
import { SITE_NAME } from '@/lib/site';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const c = await getShareCard(id);
  if (!c) return { title: 'Result not found', robots: { index: false } };
  const grid = c.grid.split('').map((g) => (g === 'G' ? '🟩' : '⬛')).join('');
  const title = `${c.nickname ?? 'A player'} got ${c.correct}/${c.n} ${grid} · ${SITE_NAME}`;
  const description = `Same ${c.n} K-pop questions, ${Number(c.secs).toFixed(2)}s. Can you beat it?`;
  return { title: { absolute: title }, description, robots: { index: false, follow: true },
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
        <Faces mood="happy" />
        <p style={{ margin: '14px 0 4px' }}>{flag(c.country)} {c.nickname ?? 'A player'}</p>
        <div className="score-big">{c.correct}/{c.n}</div>
        <div className="grid-emoji">{c.grid.split('').map((g) => (g === 'G' ? '🟩' : '⬛')).join('')}</div>
        <p className="mute mono">{Number(c.secs).toFixed(2)}s</p>
      </div>
      <Link className="btn block big" href={c.same ? `/?c=${id.slice(0, 8)}` : '/'} style={{ marginTop: 20 }}>{c.same ? `Play the same ${c.n} questions` : 'Play 7 K-pop questions'}</Link>
      <p className="center mute" style={{ fontSize: 13, marginTop: 18 }}>Free K-pop quiz · no sign-up</p>
    </main>
  );
}
