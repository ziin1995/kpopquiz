import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import { getArchiveList, longDate, quizNo } from '@/lib/archive';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Past K-pop Quizzes & Answers — Daily Archive',
  description: 'Browse every past KPQuizzle daily K-pop quiz with all questions and answers: idol trivia, group facts and guess-the-song rounds.',
  alternates: { canonical: '/archive' },
  openGraph: { url: '/archive' },
};

export default async function ArchivePage() {
  const list = await getArchiveList();
  const byMonth = new Map<string, typeof list>();
  for (const q of list) {
    const m = new Date(q.date + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long' });
    byMonth.set(m, [...(byMonth.get(m) ?? []), q]);
  }
  return (
    <main className="wrap">
      <Header />
      <div className="eyebrow">Archive</div>
      <h1 className="h1">Past K-pop quizzes<br />& answers</h1>
      <p className="lead">Every daily quiz after it closes, with all questions and accepted answers. Today’s quiz stays hidden until midnight KST.</p>
      <Link href="/" className="btn block" style={{ marginBottom: 28 }}>Play today’s quiz →</Link>
      {list.length === 0 && <p className="mute">Past quizzes will appear here after the first day.</p>}
      {[...byMonth.entries()].map(([month, items]) => (
        <section key={month} style={{ marginBottom: 24 }}>
          <h2 className="month">{month}</h2>
          <ul className="arch-list">
            {items.map((q) => (
              <li key={q.date}>
                <Link href={`/quiz/${q.date}`}>
                  <span>{longDate(q.date)}{quizNo(q.title) ? <span className="mute"> · #{quizNo(q.title)}</span> : null}</span>
                  <span className="mute mono">{q.players > 0 ? `${q.players} played` : ''}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
