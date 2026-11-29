-- 0008: 접속 통계. 방문 기록(IP 저장 안 함, 브라우저별 무작위 방문자 ID) + 관리자 통계 함수
create table if not exists public.kq_visits (
  id bigserial primary key,
  at timestamptz not null default now(),
  vid uuid not null,
  path text not null,
  ref text,
  country text,
  device text,
  lang text
);
create index if not exists kq_visits_at_idx on public.kq_visits(at);
alter table public.kq_visits enable row level security;
drop policy if exists kq_visits_admin on public.kq_visits;
create policy kq_visits_admin on public.kq_visits for select using (public.kq_is_admin());
revoke all on public.kq_visits from anon, authenticated;
grant select on public.kq_visits to authenticated;

-- 방문 기록 (사이트 서버가 호출)
create or replace function public.kq_track(p_vid uuid, p_path text, p_ref text, p_country text, p_device text, p_lang text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_vid is null or p_path is null or p_path like '/admin%' or p_path like '/zz-%' then return; end if;
  insert into kq_visits(vid, path, ref, country, device, lang)
  values (p_vid, left(p_path, 200), nullif(left(p_ref, 100), ''), nullif(left(upper(p_country), 2), ''),
          nullif(left(p_device, 10), ''), nullif(left(lower(p_lang), 5), ''));
end $$;
revoke execute on function public.kq_track(uuid, text, text, text, text, text) from public;
grant execute on function public.kq_track(uuid, text, text, text, text, text) to anon, authenticated;

-- 관리자 통계 (기간: 최근 p_days일, KST 기준)
create or replace function public.kq_admin_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  d0 date := kq_today_kst() - (greatest(1, least(p_days, 365)) - 1);
  t0 timestamptz := (d0::timestamp at time zone 'Asia/Seoul');
  r jsonb;
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;
  with v as (select *, (at at time zone 'Asia/Seoul')::date as d from kq_visits where at >= t0),
  p as (select *, (started_at at time zone 'Asia/Seoul')::date as d from kq_plays where started_at >= t0),
  days as (select generate_series(d0, kq_today_kst(), interval '1 day')::date as d),
  daily as (
    select days.d,
      (select count(distinct vid) from v where v.d = days.d) as visitors,
      (select count(*) from v where v.d = days.d) as views,
      (select count(*) from p where p.d = days.d) as plays,
      (select count(*) from p where p.d = days.d and p.finished_at is not null) as finished
    from days),
  top as (
    select 'pages' as k, path as name, count(*) as n from v group by path
    union all select 'refs', coalesce(ref, '(직접 방문)'), count(distinct vid) from v group by ref
    union all select 'countries', coalesce(country, '??'), count(distinct vid) from v group by country
    union all select 'devices', coalesce(device, '?'), count(distinct vid) from v group by device
    union all select 'langs', coalesce(lang, '?'), count(distinct vid) from v group by lang),
  ranked as (select *, row_number() over (partition by k order by n desc) as rn from top),
  quiz as (
    select q.quiz_date, count(pl.id) as plays, count(pl.finished_at) as finished,
      round(avg(s.correct)::numeric, 1) as avg_correct, round(avg(s.secs)::numeric, 1) as avg_secs
    from kq_quizzes q
    left join kq_plays pl on pl.quiz_id = q.id
    left join lateral (select * from kq_play_scores(q.id)) s on s.play_id = pl.id and pl.finished_at is not null
    where q.quiz_date between d0 and kq_today_kst()
    group by q.quiz_date)
  select jsonb_build_object(
    'from', d0, 'to', kq_today_kst(),
    'totals', jsonb_build_object(
      'visitors', (select count(distinct vid) from v),
      'views', (select count(*) from v),
      'plays', (select count(*) from p),
      'finished', (select count(*) from p where finished_at is not null),
      'players', (select count(distinct user_id) from p),
      'today_visitors', (select count(distinct vid) from v where d = kq_today_kst()),
      'today_plays', (select count(*) from p where d = kq_today_kst()),
      'returning', (select count(*) from (select vid from v group by vid having count(distinct d) > 1) x)),
    'daily', (select coalesce(jsonb_agg(daily order by d), '[]') from daily),
    'top', (select coalesce(jsonb_object_agg(k, items), '{}') from
              (select k, jsonb_agg(jsonb_build_object('name', name, 'n', n) order by n desc) as items
               from ranked where rn <= 10 group by k) t),
    'quizzes', (select coalesce(jsonb_agg(quiz order by quiz_date desc), '[]') from quiz)
  ) into r;
  return r;
end $$;
revoke execute on function public.kq_admin_stats(int) from public, anon;
grant execute on function public.kq_admin_stats(int) to authenticated;
