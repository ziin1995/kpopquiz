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
      <h2>{ko ? '매일 하는 K-pop 퀴즈 게임' : 'A daily K-pop trivia game'}</h2>
      <p>
        {ko
          ? 'KPQuizzle은 전 세계 K-pop 팬을 위한 데일리 퀴즈예요. BTS, BLACKPINK, TWICE, Stray Kids, SEVENTEEN, aespa, IVE, NewJeans 등 아이돌과 그룹, 노래에 관한 문제가 매일 새로 나오고, 마지막에는 2초 음원으로 노래 제목을 맞혀요.'
          : 'KPQuizzle is a daily quiz for K-pop fans around the world. Every day brings new questions about idols, groups and songs, from BTS, BLACKPINK, TWICE and Stray Kids to SEVENTEEN, aespa, IVE and NewJeans, and ends with a guess-the-song round from a 2-second clip.'}
      </p>
      <p>
        {ko
          ? '빨리, 정확하게 맞힐수록 글로벌 랭킹에서 위로 올라갑니다. 결과는 이모지로 공유해 친구와 비교해 보세요.'
          : 'Answer fast and correctly to climb the global K-pop leaderboard, then share your emoji result and challenge your friends.'}{' '}
        <Link href="/how">{ko ? '게임 방법 보기' : 'See how to play'}</Link>
      </p>
      <p><Link href="/archive">{t('about.archive' as Key)}</Link></p>
      <h2>{ko ? '자주 묻는 질문' : 'FAQ'}</h2>
      <dl className="faq">
        {faq.map(([q, a]) => (
          <div key={q}><dt>{q}</dt><dd>{a}</dd></div>
        ))}
      </dl>
    </section>
  );
}
