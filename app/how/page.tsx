'use client';
import Header from '@/components/Header';
import { useLang } from '@/components/LangProvider';
import { ResetNote } from '@/components/Countdown';

export default function How() {
  const { t } = useLang();
  return (
    <main className="wrap">
      <Header />
      <div className="eyebrow">{t('how.eyebrow')}</div>
      <h1 className="h1 pre">{t('how.title')}</h1>
      <ul className="rules">
        <li><b>01</b><span>{t('how.r1')}<br /><span className="mute" style={{ fontSize: 13 }}><ResetNote /></span></span></li>
        <li><b>02</b>{t('how.r2')}</li>
        <li><b>03</b>{t('how.r3')}</li>
        <li><b>04</b>{t('how.r4')}</li>
      </ul>
    </main>
  );
}
