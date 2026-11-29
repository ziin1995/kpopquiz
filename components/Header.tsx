'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Header() {
  const path = usePathname();
  return (
    <header className="hd">
      <Link href="/" className="logo">KPOPQUIZ <span>DAILY</span></Link>
      <nav className="nav">
        <Link href="/" className={path === '/' ? 'on' : ''}>오늘</Link>
        <Link href="/leaderboard" className={path === '/leaderboard' ? 'on' : ''}>랭킹</Link>
        <Link href="/how" className={path === '/how' ? 'on' : ''}>방법</Link>
      </nav>
    </header>
  );
}
