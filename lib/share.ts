// 서버 전용: 공유 카드 정보 (플레이 ID로 조회, 로그인 불필요)
export type ShareCard = { date: string; no: string | null; grid: string; correct: number; n: number; secs: number; rank: number; total: number; nickname: string | null; streak: number };

export async function getShareCard(id: string): Promise<ShareCard | null> {
  if (!/^[0-9a-f-]{8,36}$/i.test(id)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/kq_share_card`, {
      method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: id.toLowerCase() }), next: { revalidate: 300 },
    });
    if (!r.ok) return null;
    const d = await r.json();
    return d && d.grid ? (d as ShareCard) : null;
  } catch { return null; }
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
export function shortDate(d: string, lang: 'en' | 'ko' = 'en'): string {
  const [, m, day] = d.split('-').map(Number);
  if (lang === 'ko') return `${m}월 ${day}일`;
  return `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1]} ${day}`;
}
