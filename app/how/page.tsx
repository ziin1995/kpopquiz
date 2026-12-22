'use client';
import Header from '@/components/Header';
import { useLang } from '@/components/LangProvider';

export default function How() {
  const { t } = useLang();
  return (
    <main className="wrap">
      <Header />
      <h1 className="h1 pre">{t('how.title')}</h1>
      <ul className="rules">
        <li><b>01</b>{t('how.r1')}</li>
        <li><b>02</b>{t('how.r2')}</li>
        <li><b>03</b>{t('how.r3')}</li>
        <li><b>04</b>{t('how.r4')}</li>
        <li><b>05</b>{t('how.r5')}</li>
      </ul>
    </main>
  );
}
