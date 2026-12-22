-- 0011: 랜덤 7문제 방식으로 개편
--  · 문제은행(pool)에서 접속할 때마다 7문제를 뽑음. 한 번 본 문제는 같은 사람에게 다시 나오지 않음
--  · 답한 직후 다른 사람들이 고른 비율(%) 표시 (5명 이상부터)
--  · 공유 링크로 들어오면 같은 7문제로 대결
--  · 랭킹: 한 판 최고 기록 (이번 주 / 전체), 국기 표시
-- 기존 퀴즈와 기록은 지우지 않습니다. 두 번 실행해도 안전합니다.

-- ---------- 구조 ----------
alter table public.kq_prompts add column if not exists options text[];            -- 보기 (null 이면 직접 입력)
alter table public.kq_prompts add column if not exists slot text;                 -- 문제은행 종류: clip, board, members, facts, songs, title
alter table public.kq_prompts add column if not exists tags text[] not null default '{}';  -- 한 판에 겹치면 안 되는 것 (그룹, 곡)
alter table public.kq_prompts add column if not exists ord int not null default 0;         -- 먼저 내보낼 순서
alter table public.kq_prompts add column if not exists active boolean not null default true;
alter table public.kq_prompts add column if not exists checked boolean not null default false;  -- 음원 구간 확인함
alter table public.kq_prompts alter column quiz_id drop not null;                 -- 문제은행 문제는 날짜가 없음
create index if not exists kq_prompts_slot_idx on public.kq_prompts(slot, ord) where slot is not null;

create table if not exists public.kq_sets (
  id uuid primary key default gen_random_uuid(),
  prompt_ids uuid[] not null,
  owner uuid,
  created_at timestamptz not null default now()
);
create index if not exists kq_sets_owner_idx on public.kq_sets(owner, created_at);
alter table public.kq_sets enable row level security;
revoke all on public.kq_sets from anon, authenticated;

alter table public.kq_plays alter column quiz_id drop not null;
alter table public.kq_plays add column if not exists set_id uuid references public.kq_sets on delete cascade;
alter table public.kq_plays add column if not exists ranked boolean not null default true;  -- 이미 본 문제가 섞인 판은 랭킹 제외
alter table public.kq_plays add column if not exists correct int;
alter table public.kq_plays add column if not exists secs numeric;
create unique index if not exists kq_plays_set_user_idx on public.kq_plays(set_id, user_id);
create index if not exists kq_plays_user_idx on public.kq_plays(user_id, started_at);
create index if not exists kq_plays_finished_idx on public.kq_plays(finished_at);

alter table public.kq_profiles add column if not exists country text;   -- null 미정, '' 표시 안 함

-- ---------- 점수: 끝낼 때 저장, 나중에 재채점되면 다시 계산 ----------
create or replace function public.kq_rescore(p_play uuid) returns void
language sql security definer set search_path = public as $$
  update kq_plays pl set correct = x.c, secs = x.s
  from (select count(answer_id) as c,
               round(coalesce(sum(case when answer_id is not null then least(extract(epoch from (answered_at - shown_at)), 25) else 25 end), 0)::numeric, 2) as s
        from kq_guesses where play_id = p_play) x
  where pl.id = p_play
$$;
revoke execute on function public.kq_rescore(uuid) from public, anon, authenticated;

create or replace function public.kq_guess_rescore() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.answer_id is distinct from old.answer_id
     and exists (select 1 from kq_plays where id = new.play_id and finished_at is not null) then
    perform kq_rescore(new.play_id);
  end if;
  return null;
end $$;
drop trigger if exists kq_guess_rescore on public.kq_guesses;
create trigger kq_guess_rescore after update of answer_id on public.kq_guesses for each row execute function public.kq_guess_rescore();

select public.kq_rescore(id) from public.kq_plays where finished_at is not null and correct is null;

-- 이 판의 문제와 순서 (랜덤 세트 / 예전 날짜 퀴즈 공통)
create or replace function public.kq_play_prompts(p_play uuid) returns table(prompt_id uuid, pos int)
language sql stable security definer set search_path = public as $$
  select x.id, x.n::int from kq_plays pl join kq_sets s on s.id = pl.set_id, unnest(s.prompt_ids) with ordinality x(id, n)
  where pl.id = p_play
  union all
  select p.id, p.position from kq_plays pl join kq_prompts p on p.quiz_id = pl.quiz_id
  where pl.id = p_play and pl.set_id is null
$$;
revoke execute on function public.kq_play_prompts(uuid) from public, anon, authenticated;

create or replace function public.kq_finish_if_done(p_play uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update kq_plays pl set finished_at = now()
  where pl.id = p_play and pl.finished_at is null
    and not exists (select 1 from kq_play_prompts(p_play) pp
                    where not exists (select 1 from kq_guesses g where g.play_id = p_play and g.prompt_id = pp.prompt_id and g.answered_at is not null));
  if found then perform kq_rescore(p_play); end if;
end $$;
revoke execute on function public.kq_finish_if_done(uuid) from public, anon, authenticated;

create or replace function public.kq_show_prompt(p_play uuid, p_prompt uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_g kq_guesses;
begin
  if not exists (select 1 from kq_plays where id = p_play and user_id = auth.uid()) then raise exception 'play_not_found'; end if;
  if not exists (select 1 from kq_play_prompts(p_play) where prompt_id = p_prompt) then raise exception 'prompt_not_found'; end if;
  insert into kq_guesses(play_id, prompt_id) values (p_play, p_prompt) on conflict (play_id, prompt_id) do nothing;
  select * into v_g from kq_guesses where play_id = p_play and prompt_id = p_prompt;
  return jsonb_build_object('answered', v_g.answered_at is not null,
    'remaining_ms', greatest(0, 25000 - extract(epoch from (now() - v_g.shown_at)) * 1000));
end $$;

-- ---------- 문제 뽑기 ----------
-- 종류별로, 아직 안 본 문제 중 앞쪽 w개에서 무작위로 고름. 답이 앞쪽 문제에 모여 비율이 빨리 열리고,
-- 플레이가 늘수록 w가 커져 다양해짐. 같은 그룹·같은 곡은 한 판에 겹치지 않게 함.
create or replace function public.kq_build_set(p_user uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_mid text[] := array(select s from unnest(array['board','members','board','facts','songs']) s order by random());
  v_slots text[] := array['clip'] || v_mid || array['title'];
  v_w int; v_slot text; v_ids uuid[] := '{}'; v_tags text[] := '{}'; v_p kq_prompts; v_set uuid; v_new boolean;
  v_pick uuid[] := array_fill(null::uuid, array[7]); i int;
begin
  select greatest(3, count(*) / 8)::int into v_w from kq_plays where set_id is not null and finished_at is not null;
  -- 노래 문제를 먼저 정해야 다른 문제가 그 답을 흘리지 않음
  foreach i in array array[1, 7, 2, 3, 4, 5, 6] loop
    v_slot := v_slots[i];
    v_p := null;
    foreach v_new in array array[true, false] loop      -- 안 본 문제가 없으면 본 문제에서
      select c.* into v_p from (
        select p.* from kq_prompts p
        where p.slot = v_slot and p.active and not (p.id = any(v_ids)) and not (p.tags && v_tags)
          and (not v_new or not exists (select 1 from kq_guesses g join kq_plays pl on pl.id = g.play_id
                                        where pl.user_id = p_user and g.prompt_id = p.id))
        order by p.ord, p.id limit case when v_new then v_w else 1000 end) c
      order by random() limit 1;
      exit when v_p.id is not null;
    end loop;
    if v_p.id is null then return null; end if;
    v_ids := v_ids || v_p.id; v_tags := v_tags || v_p.tags; v_pick[i] := v_p.id;
  end loop;
  insert into kq_sets(prompt_ids, owner) values (v_pick, p_user) returning id into v_set;
  return v_set;
end $$;
revoke execute on function public.kq_build_set(uuid) from public, anon, authenticated;

-- 공유 코드(플레이 ID 앞 8자리) → 플레이
create or replace function public.kq_play_by_code(p_code text) returns kq_plays
language sql stable security definer set search_path = public as $$
  select * from kq_plays
  where p_code ~ '^[0-9a-f-]{8,36}$' and left(id::text, 8) = left(p_code, 8) and id::text like p_code || '%' and finished_at is not null
  order by started_at limit 1
$$;
revoke execute on function public.kq_play_by_code(text) from public, anon, authenticated;

-- 첫 화면: 다음에 풀 세트와, 바로 재생할 1번 곡
create or replace function public.kq_next_set(p_code text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_src kq_plays; v_set uuid; v_mine kq_plays; v_ch jsonb;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_code is not null then
    v_src := kq_play_by_code(lower(p_code));
    if v_src.set_id is not null then
      v_set := v_src.set_id;
      select jsonb_build_object('nickname', pr.nickname, 'country', nullif(pr.country, ''), 'correct', v_src.correct, 'secs', v_src.secs)
        into v_ch from kq_profiles pr where pr.user_id = v_src.user_id;
      select * into v_mine from kq_plays where set_id = v_set and user_id = v_uid;
      if v_mine.finished_at is not null then return jsonb_build_object('status', 'done', 'play_id', v_mine.id, 'mine', v_src.user_id = v_uid); end if;
    end if;
  end if;
  if v_set is null then
    -- 풀다 만 판이 있으면 이어서 (30분 이내)
    select * into v_mine from kq_plays where user_id = v_uid and set_id is not null and finished_at is null
       and started_at > now() - interval '30 minutes' order by started_at desc limit 1;
    v_set := v_mine.set_id;
  end if;
  if v_set is null then
    -- 뽑아 두고 시작하지 않은 세트가 있으면 그대로
    select s.id into v_set from kq_sets s where s.owner = v_uid and s.created_at > now() - interval '1 day'
       and not exists (select 1 from kq_plays pl where pl.set_id = s.id)
       and not exists (select 1 from unnest(s.prompt_ids) x left join kq_prompts p on p.id = x and p.active where p.id is null)
       order by s.created_at desc limit 1;
  end if;
  if v_set is null then v_set := kq_build_set(v_uid); end if;
  if v_set is null then return jsonb_build_object('status', 'no_quiz'); end if;
  return jsonb_build_object('status', 'ok', 'set_id', v_set, 'started', v_mine.id is not null, 'challenge', v_ch,
    'first', (select jsonb_build_object('youtube_id', p.youtube_id, 'start_sec', p.start_sec, 'clip_sec', p.clip_sec)
              from kq_sets s join kq_prompts p on p.id = s.prompt_ids[1] where s.id = v_set and p.kind = 'audio'));
end $$;
revoke execute on function public.kq_next_set(text) from public, anon;
grant execute on function public.kq_next_set(text) to authenticated;

create or replace function public.kq_start_set(p_set uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_set kq_sets; v_play kq_plays;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from kq_profiles where user_id = v_uid) then raise exception 'nickname_required'; end if;
  select * into v_set from kq_sets where id = p_set;
  if not found then raise exception 'play_not_found'; end if;
  insert into kq_plays(set_id, user_id, ranked) values (p_set, v_uid,
    not exists (select 1 from kq_guesses g join kq_plays pl on pl.id = g.play_id
                where pl.user_id = v_uid and pl.set_id is distinct from p_set and g.prompt_id = any(v_set.prompt_ids)))
    on conflict (set_id, user_id) do nothing;
  select * into v_play from kq_plays where set_id = p_set and user_id = v_uid;
  return jsonb_build_object('status', 'ok', 'play_id', v_play.id, 'finished', v_play.finished_at is not null,
    'prompts', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'position', pp.pos, 'text', p.text, 'kind', p.kind, 'options', p.options,
        'youtube_id', p.youtube_id, 'start_sec', p.start_sec, 'clip_sec', p.clip_sec,
        'shown', g.id is not null, 'answered', g.answered_at is not null) order by pp.pos), '[]'::jsonb)
      from kq_play_prompts(v_play.id) pp join kq_prompts p on p.id = pp.prompt_id
      left join kq_guesses g on g.prompt_id = p.id and g.play_id = v_play.id));
end $$;
revoke execute on function public.kq_start_set(uuid) from public, anon;
grant execute on function public.kq_start_set(uuid) to authenticated;

-- ---------- 답변 비율 ----------
-- 못 맞힌 문제에 보여줄 정답 예시 (최대 3개)
create or replace function public.kq_examples(p_prompt uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(label), '{}') from (select label from kq_answers where prompt_id = p_prompt order by md5(id::text) limit 3) x
$$;
revoke execute on function public.kq_examples(uuid) from public, anon, authenticated;

-- 사람들이 고른 답의 비율. 5명 이상부터 items 를 채움. 보기 문제는 보기 전체, 입력 문제는 상위 p_top개 + 내 답
create or replace function public.kq_dist(p_prompt uuid, p_mine text default null, p_top int default 5) returns jsonb
language sql stable security definer set search_path = public as $$
  with pr as (select id, options from kq_prompts where id = p_prompt),
  picks as (
    select case when coalesce(cardinality(pr.options), 0) > 0
                then (select o from unnest(pr.options) o where kq_norm(o) = kq_norm(coalesce(a.label, g.raw_input)) limit 1)
                else a.label end as label
    from pr join kq_guesses g on g.prompt_id = pr.id left join kq_answers a on a.id = g.answer_id
    where g.answered_at is not null),
  c as (select label, count(*) as n from picks where label is not null group by label),
  t as (select coalesce(sum(n), 0) as total from c),
  r as (select c.*, row_number() over (order by c.n desc, c.label) as rn from c)
  select jsonb_build_object('n', t.total, 'items', case when t.total >= 5 then
    (select coalesce(jsonb_agg(jsonb_build_object('label', r.label, 'pct', round(100.0 * r.n / t.total)) order by r.n desc, r.label), '[]'::jsonb)
     from r where r.rn <= case when (select cardinality(options) from pr) > 0 then 20 else p_top end or r.label = p_mine)
    else '[]'::jsonb end) from t
$$;
revoke execute on function public.kq_dist(uuid, text, int) from public, anon, authenticated;

-- 보기 문제에서 정답인 보기 전부
create or replace function public.kq_right_options(p_prompt uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(o), '{}') from kq_prompts p, unnest(p.options) o
  where p.id = p_prompt and exists (select 1 from kq_answers a where a.prompt_id = p.id and kq_norm(a.label) = kq_norm(o))
$$;
revoke execute on function public.kq_right_options(uuid) from public, anon, authenticated;

-- ---------- 답 제출 ----------
create or replace function public.kq_submit_guess(p_play uuid, p_prompt uuid, p_input text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_play kq_plays; v_g kq_guesses; v_answer kq_answers; v_elapsed numeric; v_choice boolean; v_status text;
begin
  select * into v_play from kq_plays where id = p_play and user_id = auth.uid();
  if not found then raise exception 'play_not_found'; end if;
  select * into v_g from kq_guesses where play_id = p_play and prompt_id = p_prompt for update;
  if not found then raise exception 'prompt_not_shown'; end if;
  if v_g.answered_at is not null then return jsonb_build_object('status','already_answered'); end if;

  v_elapsed := extract(epoch from (now() - v_g.shown_at));
  select coalesce(cardinality(options), 0) > 0 into v_choice from kq_prompts where id = p_prompt;

  if v_elapsed > 27 then v_status := 'timeout';
  elsif kq_norm(p_input) = '' or v_g.attempts >= 20 then v_status := case when v_elapsed >= 24.5 then 'timeout' else 'skipped' end;
  else
    select a.* into v_answer from kq_answers a
    where a.prompt_id = p_prompt
      and (kq_norm(a.label) = kq_norm(p_input) or exists (select 1 from unnest(a.aliases) x where kq_norm(x) = kq_norm(p_input)))
    limit 1;
    if found then v_status := 'ok';
    elsif v_choice then v_status := 'wrong';     -- 고르기는 기회가 한 번
    else
      update kq_guesses set attempts = attempts + 1 where id = v_g.id;
      insert into kq_rejects(prompt_id, play_id, input, norm) values (p_prompt, p_play, left(btrim(p_input), 80), kq_norm(p_input));
      return jsonb_build_object('status','invalid','suggest', kq_suggest(p_prompt, p_input));
    end if;
  end if;

  update kq_guesses set answered_at = now(), answer_id = v_answer.id,
    raw_input = case when v_status in ('ok', 'wrong') then left(btrim(p_input), 80) end where id = v_g.id;
  perform kq_finish_if_done(p_play);
  return jsonb_build_object('status', v_status, 'label', v_answer.label, 'secs', round(least(v_elapsed, 25), 2),
    'single', (select count(*) = 1 from kq_answers where prompt_id = p_prompt),
    'examples', case when v_status <> 'ok' then to_jsonb(kq_examples(p_prompt)) else '[]'::jsonb end,
    'right', kq_right_options(p_prompt), 'dist', kq_dist(p_prompt, v_answer.label));
end $$;

-- ---------- 결과 ----------
create or replace function public.kq_get_result(p_play uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_play kq_plays; v_res jsonb;
begin
  select * into v_play from kq_plays where id = p_play and user_id = auth.uid();
  if not found then raise exception 'play_not_found'; end if;
  if v_play.finished_at is null then raise exception 'not_finished'; end if;
  select jsonb_agg(jsonb_build_object(
    'position', pp.pos, 'text', p.text, 'kind', p.kind, 'youtube_id', p.youtube_id, 'start_sec', p.start_sec,
    'input', mg.raw_input, 'label', a.label, 'correct', mg.answer_id is not null,
    'secs', case when mg.answer_id is not null then round(least(extract(epoch from (mg.answered_at - mg.shown_at)), 25)::numeric, 2) else 25 end,
    'answers', (select count(*) from kq_answers ax where ax.prompt_id = p.id),
    'examples', kq_examples(p.id), 'right', kq_right_options(p.id), 'dist', kq_dist(p.id, a.label, 12)
  ) order by pp.pos) into v_res
  from kq_play_prompts(p_play) pp join kq_prompts p on p.id = pp.prompt_id
  left join kq_guesses mg on mg.prompt_id = p.id and mg.play_id = p_play
  left join kq_answers a on a.id = mg.answer_id;
  return coalesce(v_res, '[]'::jsonb);
end $$;

-- 사람마다 가장 잘한 한 판 (p_days 없으면 전체 기간)
create or replace function public.kq_best(p_days int) returns table(user_id uuid, play_id uuid, correct int, secs numeric, rk bigint)
language sql stable security definer set search_path = public as $$
  select b.*, rank() over (order by b.correct desc, b.secs) from (
    select distinct on (pl.user_id) pl.user_id, pl.id, pl.correct, pl.secs from kq_plays pl
    where pl.finished_at is not null and pl.ranked and pl.correct is not null
      and (p_days is null or pl.finished_at > now() - make_interval(days => p_days))
    order by pl.user_id, pl.correct desc, pl.secs) b
$$;
revoke execute on function public.kq_best(int) from public, anon, authenticated;

create or replace function public.kq_get_board(p_days int default null, p_limit int default 50) returns jsonb
language sql stable security definer set search_path = public as $$
  with r as (select * from kq_best(p_days))
  select jsonb_build_object('total', (select count(*) from r),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', t.rk, 'nickname', pr.nickname, 'country', nullif(pr.country, ''),
              'correct', t.correct, 'secs', t.secs, 'is_me', coalesce(t.user_id = auth.uid(), false)) order by t.rk, t.play_id)
            from (select * from r order by rk, play_id limit greatest(1, least(p_limit, 100))) t join kq_profiles pr on pr.user_id = t.user_id), '[]'::jsonb),
    'me', (select jsonb_build_object('rank', rk, 'correct', correct, 'secs', secs) from r where user_id = auth.uid()))
$$;
grant execute on function public.kq_get_board(int, int) to anon, authenticated;

-- 방금 끝낸 판의 순위: 이번 주 순위 + 같은 7문제를 푼 사람들
create or replace function public.kq_play_rank(p_play uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_play kq_plays;
begin
  select * into v_play from kq_plays where id = p_play and user_id = auth.uid() and finished_at is not null;
  if not found then raise exception 'play_not_found'; end if;
  return jsonb_build_object('ranked', v_play.ranked,
    'week', (with r as (select * from kq_best(7)) select jsonb_build_object('rank', x.rk, 'is_best', x.play_id = p_play, 'total', (select count(*) from r)) from r x where x.user_id = v_play.user_id),
    'same', coalesce((select jsonb_agg(jsonb_build_object('nickname', pr.nickname, 'country', nullif(pr.country, ''), 'correct', t.correct, 'secs', t.secs,
                'is_me', t.user_id = v_play.user_id) order by t.correct desc, t.secs)
              from (select * from kq_plays where set_id = v_play.set_id and finished_at is not null order by correct desc, secs limit 20) t
              join kq_profiles pr on pr.user_id = t.user_id), '[]'::jsonb));
end $$;
revoke execute on function public.kq_play_rank(uuid) from public, anon;
grant execute on function public.kq_play_rank(uuid) to authenticated;

-- 국기: 접속 국가로 처음 한 번 자동 설정(p_auto), 이후 본인이 바꾸거나 숨길 수 있음('')
create or replace function public.kq_set_country(p_country text, p_auto boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if coalesce(p_country, '') !~ '^([A-Za-z]{2})?$' then raise exception 'invalid_country'; end if;
  update kq_profiles set country = upper(coalesce(p_country, '')) where user_id = auth.uid() and (not p_auto or country is null);
end $$;
revoke execute on function public.kq_set_country(text, boolean) from public, anon;
grant execute on function public.kq_set_country(text, boolean) to authenticated;

-- ---------- 연속 출석: 한 판이라도 끝낸 날 (한국 날짜) ----------
create or replace function public.kq_streak_at(p_user uuid, p_date date) returns int
language sql stable security definer set search_path = public as $$
  with d as (select distinct (finished_at at time zone 'Asia/Seoul')::date as day from kq_plays
             where user_id = p_user and finished_at is not null and (finished_at at time zone 'Asia/Seoul')::date <= p_date),
  g as (select day, day - (row_number() over (order by day))::int as grp from d)
  select coalesce((select count(*)::int from g where grp = (select grp from g where day = p_date)), 0)
$$;
create or replace function public.kq_my_streak() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_today date := kq_today_kst(); v_cur int; v_best int; v_days int;
begin
  if auth.uid() is null then return jsonb_build_object('current', 0, 'best', 0, 'days', 0); end if;
  v_cur := kq_streak_at(auth.uid(), v_today);
  if v_cur = 0 then v_cur := kq_streak_at(auth.uid(), v_today - 1); end if;
  with d as (select distinct (finished_at at time zone 'Asia/Seoul')::date as day from kq_plays where user_id = auth.uid() and finished_at is not null),
  g as (select day - (row_number() over (order by day))::int as grp from d)
  select coalesce(max(c), 0), (select count(*) from d) into v_best, v_days from (select count(*) as c from g group by grp) x;
  return jsonb_build_object('current', v_cur, 'best', greatest(v_best, v_cur), 'days', v_days, 'played_today', kq_streak_at(auth.uid(), v_today) > 0);
end $$;

-- ---------- 공유 카드 ----------
create or replace function public.kq_share_card(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_play kq_plays; v_grid text; v_pr kq_profiles; v_day date;
begin
  v_play := kq_play_by_code(lower(p_code));
  if v_play.id is null then return null; end if;
  v_day := (v_play.finished_at at time zone 'Asia/Seoul')::date;
  select string_agg(case when g.answer_id is not null then 'G' else 'X' end, '' order by pp.pos) into v_grid
  from kq_play_prompts(v_play.id) pp left join kq_guesses g on g.prompt_id = pp.prompt_id and g.play_id = v_play.id;
  select * into v_pr from kq_profiles where user_id = v_play.user_id;
  return jsonb_build_object('same', v_play.set_id is not null, 'date', v_day, 'grid', v_grid, 'correct', v_play.correct, 'n', length(v_grid),
    'secs', v_play.secs, 'nickname', v_pr.nickname, 'country', nullif(v_pr.country, ''), 'streak', kq_streak_at(v_play.user_id, v_day),
    'rank', 1, 'total', 1);
end $$;

-- ---------- 지난 데일리 퀴즈 정답 페이지: 실제로 진행한 날짜만 ----------
create or replace function public.kq_archive_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('date', q.quiz_date, 'title', q.title,
           'players', (select count(*) from kq_plays p where p.quiz_id = q.id and p.finished_at is not null)) order by q.quiz_date desc), '[]'::jsonb)
  from kq_quizzes q
  where q.published and q.quiz_date < kq_today_kst()
    and (q.quiz_date <= date '2026-12-22' or exists (select 1 from kq_plays p where p.quiz_id = q.id))
$$;

-- ---------- 관리자 ----------
-- 문제은행 저장. {id?, slot, text, kind, options[], youtube_id, start_sec, clip_sec, tags[], active, checked, answers:[{label, aliases[]}]}
create or replace function public.kq_admin_save_pool(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p->>'id', '')::uuid; v_ans jsonb; v_keep uuid[] := '{}'; v_ans_id uuid; v_alias text[];
  v_kind text := case when p->>'kind' = 'audio' then 'audio' else 'text' end; v_yt text := nullif(btrim(coalesce(p->>'youtube_id', '')), ''); v_opt text[];
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;
  if coalesce(btrim(p->>'text'), '') = '' then raise exception 'empty_text'; end if;
  if coalesce(p->>'slot', '') not in ('clip', 'board', 'members', 'facts', 'songs', 'title') then raise exception 'bad_slot'; end if;
  if v_kind = 'audio' and v_yt is null then raise exception 'audio_needs_youtube'; end if;
  v_opt := array(select btrim(x) from jsonb_array_elements_text(case when jsonb_typeof(p->'options') = 'array' then p->'options' else '[]'::jsonb end) x where btrim(x) <> '');
  if cardinality(v_opt) = 0 then v_opt := null; end if;
  if v_opt is not null and not exists (select 1 from unnest(v_opt) o, jsonb_array_elements(coalesce(p->'answers', '[]')) a where kq_norm(o) = kq_norm(a->>'label')) then
    raise exception 'no_right_option'; end if;

  if v_id is null then
    insert into kq_prompts(quiz_id, position, text, kind, slot, ord)
    values (null, 0, btrim(p->>'text'), v_kind, p->>'slot', (select coalesce(max(ord), 0) + 1 from kq_prompts where slot = p->>'slot')) returning id into v_id;
  end if;
  update kq_prompts set text = btrim(p->>'text'), kind = v_kind, slot = p->>'slot', options = v_opt, youtube_id = v_yt,
    start_sec = coalesce(nullif(p->>'start_sec', '')::numeric, 0), clip_sec = coalesce(nullif(p->>'clip_sec', '')::numeric, 2),
    tags = case when jsonb_typeof(p->'tags') = 'array' then array(select jsonb_array_elements_text(p->'tags')) else tags end,
    active = coalesce((p->>'active')::boolean, true), checked = coalesce((p->>'checked')::boolean, false)
  where id = v_id and slot is not null;
  if not found then raise exception 'prompt_not_found'; end if;

  for v_ans in select * from jsonb_array_elements(coalesce(p->'answers', '[]'::jsonb)) loop
    continue when coalesce(btrim(v_ans->>'label'), '') = '';
    v_alias := array(select btrim(x) from jsonb_array_elements_text(coalesce(v_ans->'aliases', '[]'::jsonb)) x where btrim(x) <> '');
    v_ans_id := null;
    select id into v_ans_id from kq_answers where prompt_id = v_id and kq_norm(label) = kq_norm(v_ans->>'label') limit 1;
    if v_ans_id is null then
      insert into kq_answers(prompt_id, label, aliases) values (v_id, btrim(v_ans->>'label'), v_alias) returning id into v_ans_id;
    else
      update kq_answers set label = btrim(v_ans->>'label'), aliases = v_alias where id = v_ans_id;
    end if;
    v_keep := v_keep || v_ans_id;
  end loop;
  if cardinality(v_keep) = 0 then raise exception 'no_answers'; end if;
  delete from kq_answers where prompt_id = v_id and not (id = any(v_keep));
  return v_id;
end $$;
revoke execute on function public.kq_admin_save_pool(jsonb) from public, anon;
grant execute on function public.kq_admin_save_pool(jsonb) to authenticated;

-- 문제은행 목록 + 답한 사람 수·정답률
create or replace function public.kq_admin_pool() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'slot', p.slot, 'text', p.text, 'kind', p.kind, 'options', p.options,
      'youtube_id', p.youtube_id, 'start_sec', p.start_sec, 'clip_sec', p.clip_sec, 'active', p.active, 'checked', p.checked,
      'n', coalesce(g.n, 0), 'ok', coalesce(g.ok, 0),
      'answers', (select coalesce(jsonb_agg(jsonb_build_object('label', a.label, 'aliases', a.aliases)), '[]'::jsonb) from kq_answers a where a.prompt_id = p.id)
    ) order by p.slot, p.ord), '[]'::jsonb)
  from kq_prompts p left join (select prompt_id, count(*) as n, count(answer_id) as ok from kq_guesses where answered_at is not null group by prompt_id) g on g.prompt_id = p.id
  where p.slot is not null);
end $$;
revoke execute on function public.kq_admin_pool() from public, anon;
grant execute on function public.kq_admin_pool() to authenticated;

-- 자주 나온 오답: 문제은행 문제도 포함 (기간은 답이 들어온 시각 기준)
create or replace function public.kq_admin_rejects(p_days int default 14) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;
  with x as (
    select rj.prompt_id, rj.norm, count(distinct rj.play_id) as players,
           mode() within group (order by rj.input) as sample, max(rj.at) as last_at
    from kq_rejects rj where rj.at >= now() - make_interval(days => p_days) and rj.norm <> ''
    group by rj.prompt_id, rj.norm),
  y as (
    select x.*, q.quiz_date, p.position, p.text, p.slot,
           (select jsonb_agg(a.label order by a.label) from kq_answers a where a.prompt_id = p.id) as labels
    from x join kq_prompts p on p.id = x.prompt_id left join kq_quizzes q on q.id = p.quiz_id
    where not exists (select 1 from kq_answers a where a.prompt_id = x.prompt_id
                      and (kq_norm(a.label) = x.norm or exists (select 1 from unnest(a.aliases) al where kq_norm(al) = x.norm))))
  select coalesce(jsonb_agg(to_jsonb(y) order by y.players desc, y.last_at desc), '[]') into r
  from (select * from y order by players desc, last_at desc limit 150) y;
  return r;
end $$;
