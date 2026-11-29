import Header from '@/components/Header';
import { TIERS } from '@/lib/game';

const RANGE: Record<number, string> = { 100: '1% 이하', 80: '5% 이하', 60: '10% 이하', 40: '25% 이하', 20: '50% 이하', 10: '50% 초과', 0: '시간 초과·패스' };

export default function How() {
  return (
    <main className="wrap">
      <Header />
      <div className="eyebrow">How to play</div>
      <h1 className="h1">남들이 모르는 답이<br />이긴다</h1>
      <ul className="rules">
        <li><b>01</b>매일 자정(KST)에 새 문제 7개가 열립니다. 하루 한 번만 도전할 수 있어요.</li>
        <li><b>02</b>문제마다 25초 안에 조건에 맞는 답을 하나 입력하세요. 목록에 없는 답은 다시 입력할 수 있습니다.</li>
        <li><b>03</b>점수는 희소성으로 매겨요. 다른 사람이 많이 고른 답일수록 낮고, 아무도 생각 못 한 답일수록 높습니다.</li>
        <li><b>04</b>점수는 참여자가 늘어날수록 실시간으로 바뀝니다. 동점이면 더 빨리 푼 사람이 위로 갑니다.</li>
      </ul>
      <table className="lb">
        <thead><tr><th>등급</th><th>같은 답 비율</th><th className="n">점수</th></tr></thead>
        <tbody>
          {TIERS.map((t) => (
            <tr key={t.min}>
              <td><span className={`chip ${t.cls}`}>{t.emoji} {t.name}</span></td>
              <td>{RANGE[t.min]}</td>
              <td className="n">{t.min}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
