export const TIME_LIMIT = 25; // 초. SQL(show_prompt/submit_guess)과 동일하게 유지
export const SITE_NAME = 'KPQuizzle';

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
