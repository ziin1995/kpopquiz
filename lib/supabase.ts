import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export function sb(): SupabaseClient {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('Supabase 환경변수가 없습니다 (.env.local 확인)');
    client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
  }
  return client;
}

/** 로그인 없이 플레이: 세션이 없으면 Supabase 익명 계정을 만든다 */
export async function ensureUser(): Promise<User> {
  const s = sb();
  const { data } = await s.auth.getSession();
  if (data.session?.user) return data.session.user;
  const { data: d, error } = await s.auth.signInAnonymously();
  if (error || !d.user) throw error ?? new Error('익명 로그인 실패');
  return d.user;
}

const ERR: Record<string, string> = {
  invalid_nickname: '닉네임은 1~16자로 입력해 주세요',
  nickname_required: '닉네임을 먼저 정해 주세요',
  play_not_found: '플레이 정보를 찾을 수 없어요',
  forbidden: '관리자 권한이 없습니다',
};
export function errMsg(m: string): string {
  const key = Object.keys(ERR).find((k) => m.includes(k));
  return key ? ERR[key] : m;
}
