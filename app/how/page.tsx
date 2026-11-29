'use client';
import Header from '@/components/Header';
import { useLang } from '@/components/LangProvider';
import { TIERS } from '@/lib/game';
import type { Key } from '@/lib/i18n';

const RANGE: Record<number, string> = { 100: '≤ 1%', 80: '≤ 5%', 60: '≤ 10%', 40: '≤ 25%', 20: '≤ 50%' };

export default function How() {
  const { t } = useLang();
  return (
    <main className="wrap">
      <Header />
      <div className="eyebrow">{t('how.eyebrow')}</div>
      <h1 className="h1 pre">{t('how.title')}</h1>
      <ul className="rules">
        <li><b>01</b>{t('how.r1')}</li>
        <li><b>02</b>{t('how.r2')}</li>
        <li><b>03</b>{t('how.r3')}</li>
        <li><b>04</b>{t('how.r4')}</li>
      </ul>
      <table className="lb">
        <thead><tr><th>{t('how.tier')}</th><th>{t('how.rate')}</th><th className="n">{t('how.points')}</th></tr></thead>
        <tbody>
          {TIERS.map((tier) => (
            <tr key={tier.id}>
              <td><span className={`chip ${tier.cls}`}>{tier.emoji} {t(`tier.${tier.id}` as Key)}</span></td>
              <td>{RANGE[tier.min] ?? (tier.min === 10 ? t('how.over50') : t('how.miss'))}</td>
              <td className="n">{tier.min}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
