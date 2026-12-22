// 서버 전용: 지난 퀴즈 조회 (로그인 없이 anon 키로 공개 함수 호출)
import { createClient } from '@supabase/supabase-js';

export type ArchiveItem = { date: string; title: string | null; players: number };
export type ArchivePrompt = {
  position: number; text: string; kind: 'text' | 'audio'; youtube_id: string | null; start_sec: number;
  answers: string[]; correct: number; n: number; top: { label: string; pct: number }[];
};
export type ArchiveQuiz = {
  date: string; title: string | null; players: number; avg_correct: number | null; perfect: number;
  best_secs: number | null; prev: string | null; next: string | null; prompts: ArchivePrompt[];
};

function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function getArchiveList(): Promise<ArchiveItem[]> {
  try {
    const c = client(); if (!c) return [];
    const { data, error } = await c.rpc('kq_archive_list');
    if (error || !Array.isArray(data)) return [];
    return data as ArchiveItem[];
  } catch { return []; }
}

export async function getArchiveQuiz(date: string): Promise<ArchiveQuiz | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  try {
    const c = client(); if (!c) return null;
    const { data, error } = await c.rpc('kq_archive_get', { p_date: date });
    if (error || !data) return null;
    return data as ArchiveQuiz;
  } catch { return null; }
}

/** "2026-12-01" → "December 1, 2026" */
export function longDate(d: string): string {
  return new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
}
export function quizNo(title: string | null): string | null {
  const m = title?.match(/#(\d+)/);
  return m ? m[1] : null;
}
