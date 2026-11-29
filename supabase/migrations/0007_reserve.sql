-- 0007: 예비 문제 (관리자 전용). 퀴즈 문제를 예비 문제로 바꾸면 쓴 예비 문제는 지워집니다.
create table if not exists public.kq_reserve (
  id uuid primary key default gen_random_uuid(),
  category text not null default '기타',
  text text not null,
  answers jsonb not null default '[]'::jsonb,   -- [{"label": "...", "aliases": ["..."]}]
  note text,
  created_at timestamptz not null default now()
);
create index if not exists kq_reserve_category_idx on public.kq_reserve(category);
alter table public.kq_reserve enable row level security;
drop policy if exists kq_reserve_admin on public.kq_reserve;
create policy kq_reserve_admin on public.kq_reserve for all using (public.kq_is_admin()) with check (public.kq_is_admin());
revoke all on public.kq_reserve from anon;
grant select, insert, update, delete on public.kq_reserve to authenticated;
