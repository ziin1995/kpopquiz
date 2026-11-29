import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import { getArchiveQuiz, longDate, quizNo } from '@/lib/archive';
import { SITE_URL, SITE_NAME } from '@/lib/site';

export const revalidate = 600; // 10분마다 갱신 (자정이 지나면 전날 페이지가 열림)

type Props = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  const quiz = await getArchiveQuiz(date);
  if (!quiz) return { title: 'Quiz not found', robots: { index: false } };
  const no = quizNo(quiz.title);
  const d = longDate(date);
  const title = `K-pop Quiz Answers for ${d}${no ? ` (#${no})` : ''}`;
  const song = quiz.prompts.find((p) => p.kind === 'audio');
  const description = `All questions and answers from the ${d} daily K-pop quiz on ${SITE_NAME}: ${quiz.prompts
    .filter((p) => p.kind !== 'audio').slice(0, 3).map((p) => p.text).join(', ')}${song ? ', and the song of the day' : ''}. See the most popular answers and play today's quiz.`;
  return {
    title, description,
    alternates: { canonical: `/quiz/${date}` },
    openGraph: { type: 'article', url: `/quiz/${date}`, title, description },
    twitter: { title, description },
  };
}

export default async function QuizArchivePage({ params }: Props) {
  const { date } = await params;
  const quiz = await getArchiveQuiz(date);
  if (!quiz) notFound();
  const d = longDate(date);
  const no = quizNo(quiz.title);

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Quiz', name: `${SITE_NAME} daily K-pop quiz — ${d}`, url: `${SITE_URL}/quiz/${date}`, about: 'K-pop',
        educationalLevel: 'beginner', datePublished: date, inLanguage: 'en',
        hasPart: quiz.prompts.map((p) => ({
          '@type': 'Question', name: p.text,
          acceptedAnswer: p.answers.slice(0, 20).map((a) => ({ '@type': 'Answer', text: a })),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Past quizzes', item: `${SITE_URL}/archive` },
          { '@type': 'ListItem', position: 3, name: d, item: `${SITE_URL}/quiz/${date}` },
        ],
      },
    ],
  };

  return (
    <main className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Header />
      <nav className="crumbs"><Link href="/archive">Past quizzes</Link> / <span>{d}</span></nav>
      <div className="eyebrow">{no ? `Daily K-pop Quiz #${no}` : 'Daily K-pop Quiz'}</div>
      <h1 className="h1">K-pop Quiz Answers<br />{d}</h1>
      <p className="lead">
        All 7 questions from the {d} quiz, with the most popular answers and every accepted answer.
        {quiz.players > 0 && <> {quiz.players.toLocaleString('en-US')} fans played this day.</>}
      </p>

      {quiz.players > 0 && (
        <div className="stats">
          <div><b>{quiz.players.toLocaleString('en-US')}</b><span>Players</span></div>
          <div><b>{quiz.avg_correct ?? '-'}/{quiz.prompts.length}</b><span>Avg. correct</span></div>
          <div><b>{quiz.best_secs !== null ? `${Number(quiz.best_secs).toFixed(1)}s` : '-'}</b><span>Best time</span></div>
        </div>
      )}

      <Link href="/" className="btn block" style={{ margin: '4px 0 32px' }}>Play today’s K-pop quiz →</Link>

      <ol className="arch">
        {quiz.prompts.map((p) => {
          const rate = quiz.players > 0 ? Math.round((100 * Number(p.correct)) / quiz.players) : null;
          return (
            <li key={p.position}>
              <h2><span className="mono mute">Q{p.position}</span> {p.text}</h2>
              {rate !== null && <div className="mute" style={{ fontSize: 13 }}>{rate}% of players got it right</div>}

              {p.kind === 'audio' && p.youtube_id ? (
                <div className="song">
                  <a href={`https://www.youtube.com/watch?v=${p.youtube_id}&t=${Math.floor(Number(p.start_sec))}s`} target="_blank" rel="noopener">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`https://i.ytimg.com/vi/${p.youtube_id}/hqdefault.jpg`} alt={`${p.answers[0]} music video`} width={160} height={120} loading="lazy" />
                  </a>
                  <div>
                    <div className="mute" style={{ fontSize: 13 }}>Answer</div>
                    <div className="song-title">{p.answers.join(' / ')}</div>
                    <a href={`https://www.youtube.com/watch?v=${p.youtube_id}&t=${Math.floor(Number(p.start_sec))}s`} target="_blank" rel="noopener">Listen on YouTube ↗</a>
                  </div>
                </div>
              ) : (
                <>
                  {p.top.length > 0 && Number(p.correct) >= 5 && (
                    <div className="bars">
                      <div className="eyebrow">Most popular answers</div>
                      {p.top.map((b) => (
                        <div key={b.label} className="bar"><i style={{ width: `${b.pct}%` }} /><span>{b.label}</span><span className="mono">{b.pct}%</span></div>
                      ))}
                    </div>
                  )}
                  <div className="eyebrow" style={{ marginTop: 14 }}>All accepted answers ({p.answers.length})</div>
                  <p className="answers">{p.answers.join(' · ')}</p>
                </>
              )}
            </li>
          );
        })}
      </ol>

      <nav className="pager">
        {quiz.prev ? <Link href={`/quiz/${quiz.prev}`}>← {longDate(quiz.prev)}</Link> : <span />}
        {quiz.next ? <Link href={`/quiz/${quiz.next}`}>{longDate(quiz.next)} →</Link> : <Link href="/">Today’s quiz →</Link>}
      </nav>
    </main>
  );
}
