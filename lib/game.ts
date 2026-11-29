export const TIME_LIMIT = 25; // 초. SQL(show_prompt/submit_guess)과 동일하게 유지
export const SITE_NAME = 'KPOPQUIZ';

export type TierId = 'legend' | 'epic' | 'rare' | 'unique' | 'common' | 'popular' | 'miss';
export type Tier = { id: TierId; min: number; emoji: string; cls: string };
// kq_rarity_points()와 대응: ≤1% 100, ≤5% 80, ≤10% 60, ≤25% 40, ≤50% 20, 그 외 10, 실패 0
export const TIERS: Tier[] = [
  { id: 'legend', min: 100, emoji: '🟪', cls: 't-legend' },
  { id: 'epic', min: 80, emoji: '🟦', cls: 't-epic' },
  { id: 'rare', min: 60, emoji: '🟩', cls: 't-rare' },
  { id: 'unique', min: 40, emoji: '🟨', cls: 't-unique' },
  { id: 'common', min: 20, emoji: '🟧', cls: 't-common' },
  { id: 'popular', min: 10, emoji: '⬜', cls: 't-popular' },
  { id: 'miss', min: 0, emoji: '⬛', cls: 't-miss' },
];

export function tierOf(points: number | null | undefined): Tier {
  const p = points ?? 0;
  return TIERS.find((t) => p >= t.min) ?? TIERS[TIERS.length - 1];
}

export function todayKST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
}
export function shiftDate(d: string, days: number): string {
  const t = new Date(d + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + days);
  return t.toISOString().slice(0, 10);
}
/** 다음 KST 자정까지 남은 ms */
export function msToNextKST(): number {
  const now = Date.now();
  const kst = now + 9 * 3600_000;
  const next = Math.floor(kst / 86_400_000 + 1) * 86_400_000;
  return next - kst;
}
export function fmtHMS(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${ss}`;
}
