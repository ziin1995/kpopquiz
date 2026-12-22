'use client';
import Link from 'next/link';
import { useLang } from './LangProvider';
import type { Key } from '@/lib/i18n';
import { FAQ_EN, FAQ_KO } from '@/lib/faq';

export default function About() {
  const { lang, t } = useLang();
  const ko = lang === 'ko';
  const faq = ko ? FAQ_KO : FAQ_EN;
  return (
    <section className="about">
      <h2>{ko ? 'K-pop 퀴즈 게임' : 'A K-pop quiz with more than one right answer'}</h2>
      <p>
        {ko
          ? 'KPQuizzle은 전 세계 K-pop 팬을 위한 퀴즈예요. 할 때마다 랜덤 7문제가 나와요. 대부분의 문제는 정답이 여러 개예요. TWICE 노래 하나, SEVENTEEN 멤버 한 명처럼 하나만 답하면 몇 %의 팬이 같은 답을 했는지 보여줘요. 2초 음원으로 노래 맞히기도 두 문제 있어요.'
          : 'KPQuizzle is a quiz for K-pop fans around the world, with 7 random questions every time you play. Most questions have many right answers: name one TWICE song, one SEVENTEEN member, one group from 2016. Then see what percentage of fans gave the same answer as you, and guess two songs from a 2-second clip.'}
      </p>
      <p>
        {ko
          ? '빨리, 정확하게 맞힐수록 글로벌 랭킹에서 위로 올라갑니다. 결과 링크를 보내면 친구도 똑같은 7문제로 겨룰 수 있어요.'
          : 'Answer fast and correctly to climb the global K-pop leaderboard, then send your result link so a friend can try the same 7 questions.'}{' '}
        <Link href="/how">{ko ? '게임 방법 보기' : 'See how to play'}</Link>
      </p>
      <p><Link href="/archive">{t('about.archive' as Key)}</Link></p>
      <h2>{ko ? '자주 묻는 질문' : 'FAQ'}</h2>
      <div className="faq">
        {faq.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </div>
    </section>
  );
}
