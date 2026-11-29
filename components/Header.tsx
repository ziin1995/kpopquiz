'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLang } from './LangProvider';
import ThemeToggle from './ThemeToggle';

export default function Header() {
  const path = usePathname();
  const { t, lang, setLang } = useLang();
  return (
    <header className="hd">
      <Link href="/" className="logo" aria-label="KPQuizzle home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kpquizzle-logo-header.png" width={164} height={54} alt="KPQuizzle" className="pix" />
      </Link>
      <nav className="nav">
        <Link href="/" className={path === '/' ? 'on' : ''}>{t('nav.today')}</Link>
        <Link href="/leaderboard" className={path === '/leaderboard' ? 'on' : ''}>{t('nav.ranking')}</Link>
        <Link href="/archive" className={path.startsWith('/archive') || path.startsWith('/quiz') ? 'on' : ''}>{t('nav.archive')}</Link>
        <Link href="/how" className={path === '/how' ? 'on' : ''}>{t('nav.how')}</Link>
        <ThemeToggle />
        <button className="lang" onClick={() => setLang(lang === 'en' ? 'ko' : 'en')} aria-label="Change language">
          {lang === 'en' ? 'KO' : 'EN'}
        </button>
      </nav>
    </header>
  );
}
