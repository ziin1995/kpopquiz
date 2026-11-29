-- =========================================================
-- KPOPQUIZ — 매일 케이팝 퀴즈 (Krillion 방식: 희소한 정답일수록 고득점)
-- Supabase SQL Editor에서 한 번 실행하세요.
-- =========================================================
create extension if not exists pgcrypto;

-- ---------- helpers ----------
create or replace function public.kq_today_kst() returns date
language sql stable as $$ select (now() at time zone 'Asia/Seoul')::date $$;

-- 대소문자/공백/특수문자 무시하고 비교 (f(x) = fx, H.O.T. = hot)
create or replace function public.kq_norm(s text) returns text
language sql immutable as $$ select regexp_replace(lower(coalesce(s,'')), '[^[:alnum:]]', '', 'g') $$;

-- 같은 답을 낸 비율(%) → 점수
create or replace function public.kq_rarity_points(pct numeric) returns int
language sql immutable as $$
  select case
    when pct is null then 0
    when pct <= 1  then 100
    when pct <= 5  then 80
    when pct <= 10 then 60
    when pct <= 25 then 40
    when pct <= 50 then 20
    else 10 end
$$;

-- ---------- tables ----------
create table if not exists public.kq_admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table if not exists public.kq_profiles (
  user_id uuid primary key references auth.users on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 16),
  created_at timestamptz not null default now()
);

create table if not exists public.kq_quizzes (
  id uuid primary key default gen_random_uuid(),
  quiz_date date not null unique,
  title text,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.kq_prompts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.kq_quizzes on delete cascade,
  position int not null,
  text text not null,
  unique (quiz_id, position)
);

create table if not exists public.kq_answers (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null references public.kq_prompts on delete cascade,
  label text not null,
  aliases text[] not null default '{}'
);
create index if not exists kq_answers_prompt_idx on public.kq_answers(prompt_id);

create table if not exists public.kq_plays (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.kq_quizzes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (quiz_id, user_id)
);

create table if not exists public.kq_guesses (
  id uuid primary key default gen_random_uuid(),
  play_id uuid not null references public.kq_plays on delete cascade,
  prompt_id uuid not null references public.kq_prompts on delete cascade,
  answer_id uuid references public.kq_answers on delete set null,
  raw_input text,
  attempts int not null default 0,
  shown_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (play_id, prompt_id)
);
create index if not exists kq_guesses_prompt_idx on public.kq_guesses(prompt_id, answer_id);

-- ---------- admin check ----------
create or replace function public.kq_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from kq_admins where user_id = auth.uid())
$$;

-- ---------- RLS ----------
alter table public.kq_admins   enable row level security;
alter table public.kq_profiles enable row level security;
alter table public.kq_quizzes  enable row level security;
alter table public.kq_prompts  enable row level security;
alter table public.kq_answers  enable row level security;
alter table public.kq_plays    enable row level security;
alter table public.kq_guesses  enable row level security;

drop policy if exists kq_admins_self on public.kq_admins;
create policy kq_admins_self on public.kq_admins for select using (user_id = auth.uid());

drop policy if exists kq_profiles_own_select on public.kq_profiles;
create policy kq_profiles_own_select on public.kq_profiles for select using (user_id = auth.uid() or public.kq_is_admin());

-- 공개된 오늘 이전 퀴즈만 보임 (미래 문제 유출 방지). 관리자는 전부.
drop policy if exists kq_quizzes_read on public.kq_quizzes;
create policy kq_quizzes_read on public.kq_quizzes for select
  using ((published and quiz_date <= public.kq_today_kst()) or public.kq_is_admin());
drop policy if exists kq_quizzes_admin on public.kq_quizzes;
create policy kq_quizzes_admin on public.kq_quizzes for all using (public.kq_is_admin()) with check (public.kq_is_admin());

drop policy if exists kq_prompts_read on public.kq_prompts;
create policy kq_prompts_read on public.kq_prompts for select using (
  public.kq_is_admin() or exists (select 1 from kq_quizzes q where q.id = quiz_id and q.published and q.quiz_date <= public.kq_today_kst()));
drop policy if exists kq_prompts_admin on public.kq_prompts;
create policy kq_prompts_admin on public.kq_prompts for all using (public.kq_is_admin()) with check (public.kq_is_admin());

-- 정답 목록은 관리자만 (플레이어는 RPC로만 판정)
drop policy if exists kq_answers_admin on public.kq_answers;
create policy kq_answers_admin on public.kq_answers for all using (public.kq_is_admin()) with check (public.kq_is_admin());

drop policy if exists kq_plays_read on public.kq_plays;
create policy kq_plays_read on public.kq_plays for select using (user_id = auth.uid() or public.kq_is_admin());
drop policy if exists kq_guesses_read on public.kq_guesses;
create policy kq_guesses_read on public.kq_guesses for select using (
  public.kq_is_admin() or exists (select 1 from kq_plays p where p.id = play_id and p.user_id = auth.uid()));

-- =========================================================
-- Player RPCs
-- =========================================================
create or replace function public.kq_set_nickname(p_nickname text) returns void
language plpgsql security definer set search_path = public as $$
declare v text := btrim(p_nickname);
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if v is null or char_length(v) < 1 or char_length(v) > 16 then raise exception 'invalid_nickname'; end if;
  insert into kq_profiles(user_id, nickname) values (auth.uid(), v)
  on conflict (user_id) do update set nickname = excluded.nickname;
end $$;

-- 오늘 퀴즈 메타 + 내 상태 (플레이를 만들지 않음)
create or replace function public.kq_get_today() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_quiz kq_quizzes; v_play kq_plays;
begin
  select * into v_quiz from kq_quizzes where quiz_date = kq_today_kst() and published;
  if not found then return jsonb_build_object('status','no_quiz','quiz_date',kq_today_kst()); end if;
  select * into v_play from kq_plays where quiz_id = v_quiz.id and user_id = auth.uid();
  return jsonb_build_object(
    'status','ok','quiz_date',v_quiz.quiz_date,'title',v_quiz.title,
    'prompt_count',(select count(*) from kq_prompts where quiz_id = v_quiz.id),
    'players',(select count(*) from kq_plays where quiz_id = v_quiz.id and finished_at is not null),
    'play_id',v_play.id,'finished',v_play.finished_at is not null);
end $$;

create or replace function public.kq_start_play() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_quiz kq_quizzes; v_play kq_plays;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from kq_profiles where user_id = v_uid) then raise exception 'nickname_required'; end if;
  select * into v_quiz from kq_quizzes where quiz_date = kq_today_kst() and published;
  if not found then return jsonb_build_object('status','no_quiz'); end if;

  insert into kq_plays(quiz_id, user_id) values (v_quiz.id, v_uid) on conflict (quiz_id, user_id) do nothing;
  select * into v_play from kq_plays where quiz_id = v_quiz.id and user_id = v_uid;

  return jsonb_build_object(
    'status','ok','play_id',v_play.id,'quiz_date',v_quiz.quiz_date,'title',v_quiz.title,
    'finished',v_play.finished_at is not null,
    'prompts',(select coalesce(jsonb_agg(jsonb_build_object(
        'id',p.id,'position',p.position,'text',p.text,'answered',g.answered_at is not null) order by p.position),'[]'::jsonb)
      from kq_prompts p left join kq_guesses g on g.prompt_id = p.id and g.play_id = v_play.id
      where p.quiz_id = v_quiz.id));
end $$;

-- 문제를 화면에 띄운 순간을 서버에 기록 → 새로고침해도 타이머가 리셋되지 않음
create or replace function public.kq_show_prompt(p_play uuid, p_prompt uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_play kq_plays; v_g kq_guesses;
begin
  select * into v_play from kq_plays where id = p_play and user_id = auth.uid();
  if not found then raise exception 'play_not_found'; end if;
  if not exists (select 1 from kq_prompts where id = p_prompt and quiz_id = v_play.quiz_id) then
    raise exception 'prompt_not_found'; end if;
  insert into kq_guesses(play_id, prompt_id) values (p_play, p_prompt) on conflict (play_id, prompt_id) do nothing;
  select * into v_g from kq_guesses where play_id = p_play and prompt_id = p_prompt;
  return jsonb_build_object(
    'answered', v_g.answered_at is not null,
    'remaining_ms', greatest(0, 25000 - extract(epoch from (now() - v_g.shown_at)) * 1000));
end $$;

create or replace function public.kq_finish_if_done(p_play uuid) returns void
language sql security definer set search_path = public as $$
  update kq_plays pl set finished_at = now()
  where pl.id = p_play and pl.finished_at is null
    and (select count(*) from kq_prompts p where p.quiz_id = pl.quiz_id)
      = (select count(*) from kq_guesses g where g.play_id = pl.id and g.answered_at is not null);
$$;

-- 답 제출. 빈 문자열 = 패스/시간초과. 목록에 없는 답은 소모되지 않음(시간 안에 재시도 가능).
create or replace function public.kq_submit_guess(p_play uuid, p_prompt uuid, p_input text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_play kq_plays; v_g kq_guesses; v_answer kq_answers;
  v_elapsed numeric; v_total int; v_same int; v_pct numeric;
begin
  select * into v_play from kq_plays where id = p_play and user_id = auth.uid();
  if not found then raise exception 'play_not_found'; end if;
  select * into v_g from kq_guesses where play_id = p_play and prompt_id = p_prompt for update;
  if not found then raise exception 'prompt_not_shown'; end if;
  if v_g.answered_at is not null then return jsonb_build_object('status','already_answered'); end if;

  v_elapsed := extract(epoch from (now() - v_g.shown_at));

  if v_elapsed > 27 or kq_norm(p_input) = '' or v_g.attempts >= 20 then
    update kq_guesses set answered_at = now(), raw_input = nullif(btrim(p_input),'') where id = v_g.id;
    perform kq_finish_if_done(p_play);
    return jsonb_build_object('status', case when v_elapsed > 27 then 'timeout' else 'skipped' end);
  end if;

  select a.* into v_answer from kq_answers a
  where a.prompt_id = p_prompt
    and (kq_norm(a.label) = kq_norm(p_input) or exists (select 1 from unnest(a.aliases) x where kq_norm(x) = kq_norm(p_input)))
  limit 1;

  if not found then
    update kq_guesses set attempts = attempts + 1 where id = v_g.id;
    return jsonb_build_object('status','invalid');
  end if;

  update kq_guesses set answer_id = v_answer.id, raw_input = btrim(p_input), answered_at = now() where id = v_g.id;

  select count(*) filter (where answer_id is not null), count(*) filter (where answer_id = v_answer.id)
    into v_total, v_same from kq_guesses where prompt_id = p_prompt;
  v_pct := round(100.0 * v_same / v_total, 1);

  perform kq_finish_if_done(p_play);
  return jsonb_build_object('status','ok','label',v_answer.label,'pct',v_pct,
                            'points',kq_rarity_points(v_pct),'total',v_total);
end $$;

-- 퀴즈별 플레이 점수 (희소성은 조회 시점 기준으로 실시간 재계산)
create or replace function public.kq_play_scores(p_quiz uuid)
returns table(play_id uuid, user_id uuid, points bigint, correct bigint, secs numeric)
language sql stable security definer set search_path = public as $$
  with g as (
    select g.play_id, g.answer_id, g.shown_at, g.answered_at,
      case when g.answer_id is null then null else
        100.0 * count(*) over (partition by g.prompt_id, g.answer_id)
              / nullif(count(g.answer_id) over (partition by g.prompt_id), 0) end as pct
    from kq_guesses g join kq_prompts p on p.id = g.prompt_id
    where p.quiz_id = p_quiz and g.answered_at is not null
  )
  select pl.id, pl.user_id,
         coalesce(sum(kq_rarity_points(g.pct)), 0)::bigint,
         count(g.answer_id),
         coalesce(round(sum(extract(epoch from (g.answered_at - g.shown_at)))::numeric, 1), 0)
  from kq_plays pl left join g on g.play_id = pl.id
  where pl.quiz_id = p_quiz and pl.finished_at is not null
  group by pl.id, pl.user_id
$$;

create or replace function public.kq_get_leaderboard(p_date date default null, p_limit int default 100) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_date date := coalesce(p_date, kq_today_kst()); v_quiz uuid; v_res jsonb;
begin
  if v_date > kq_today_kst() then return jsonb_build_object('date',v_date,'total',0,'rows','[]'::jsonb,'me',null); end if;
  select id into v_quiz from kq_quizzes where quiz_date = v_date and published;
  if v_quiz is null then return jsonb_build_object('date',v_date,'total',0,'rows','[]'::jsonb,'me',null); end if;

  with s as (
    select sc.*, rank() over (order by sc.points desc, sc.secs asc) as rk
    from kq_play_scores(v_quiz) sc
  ), top as (
    select s.*, pr.nickname from s join kq_profiles pr on pr.user_id = s.user_id
    order by s.rk, s.secs limit greatest(1, least(p_limit, 500))
  )
  select jsonb_build_object(
    'date', v_date,
    'total', (select count(*) from s),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
        'rank',t.rk,'nickname',t.nickname,'points',t.points,'correct',t.correct,'secs',t.secs,
        'is_me', t.user_id = auth.uid()) order by t.rk, t.secs) from top t), '[]'::jsonb),
    'me', (select jsonb_build_object('rank',s.rk,'points',s.points,'correct',s.correct,'secs',s.secs)
           from s where s.user_id = auth.uid()))
  into v_res;
  return v_res;
end $$;

-- 끝낸 사람만: 문제별 내 답, 희소성, 인기 답 TOP5
create or replace function public.kq_get_result(p_play uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_play kq_plays; v_res jsonb;
begin
  select * into v_play from kq_plays where id = p_play and user_id = auth.uid();
  if not found then raise exception 'play_not_found'; end if;
  if v_play.finished_at is null then raise exception 'not_finished'; end if;

  with dist as (
    select g.prompt_id, g.answer_id, count(*)::numeric as c,
           sum(count(*)) over (partition by g.prompt_id) as t
    from kq_guesses g join kq_prompts p on p.id = g.prompt_id
    where p.quiz_id = v_play.quiz_id and g.answer_id is not null
    group by g.prompt_id, g.answer_id
  )
  select jsonb_agg(jsonb_build_object(
    'position', p.position, 'text', p.text,
    'input', mg.raw_input, 'label', a.label,
    'pct', round(100.0 * d.c / d.t, 1),
    'points', kq_rarity_points(100.0 * d.c / d.t),
    'secs', round(extract(epoch from (mg.answered_at - mg.shown_at))::numeric, 1),
    'total', coalesce((select sum(d2.c) from dist d2 where d2.prompt_id = p.id), 0),
    'top', coalesce((select jsonb_agg(jsonb_build_object('label', a2.label, 'pct', round(100.0 * d3.c / d3.t, 1)) order by d3.c desc)
             from (select * from dist dd where dd.prompt_id = p.id order by dd.c desc limit 5) d3
             join kq_answers a2 on a2.id = d3.answer_id), '[]'::jsonb)
  ) order by p.position)
  into v_res
  from kq_prompts p
  left join kq_guesses mg on mg.prompt_id = p.id and mg.play_id = p_play
  left join kq_answers a on a.id = mg.answer_id
  left join dist d on d.prompt_id = p.id and d.answer_id = mg.answer_id
  where p.quiz_id = v_play.quiz_id;
  return coalesce(v_res, '[]'::jsonb);
end $$;

-- =========================================================
-- Admin RPC: 퀴즈 한 번에 저장 (같은 라벨의 정답은 유지 → 기존 플레이 점수 보존)
-- payload: {quiz_date, title, published, prompts:[{text, answers:[{label, aliases:[]}]}]}
-- =========================================================
create or replace function public.kq_admin_save_quiz(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_quiz uuid; v_pr jsonb; v_prompt uuid; v_ans jsonb; v_keep uuid[]; v_pos int := 0; v_ans_id uuid; v_alias text[];
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;

  insert into kq_quizzes(quiz_date, title, published)
  values ((p->>'quiz_date')::date, nullif(p->>'title',''), coalesce((p->>'published')::boolean, false))
  on conflict (quiz_date) do update set title = excluded.title, published = excluded.published
  returning id into v_quiz;

  for v_pr in select * from jsonb_array_elements(coalesce(p->'prompts','[]'::jsonb)) loop
    continue when coalesce(btrim(v_pr->>'text'),'') = '';
    v_pos := v_pos + 1;
    insert into kq_prompts(quiz_id, position, text) values (v_quiz, v_pos, btrim(v_pr->>'text'))
    on conflict (quiz_id, position) do update set text = excluded.text
    returning id into v_prompt;

    v_keep := '{}';
    for v_ans in select * from jsonb_array_elements(coalesce(v_pr->'answers','[]'::jsonb)) loop
      continue when coalesce(btrim(v_ans->>'label'),'') = '';
      v_alias := coalesce(array(select btrim(x) from jsonb_array_elements_text(coalesce(v_ans->'aliases','[]'::jsonb)) x where btrim(x) <> ''), '{}');
      select id into v_ans_id from kq_answers where prompt_id = v_prompt and kq_norm(label) = kq_norm(v_ans->>'label') limit 1;
      if v_ans_id is null then
        insert into kq_answers(prompt_id, label, aliases) values (v_prompt, btrim(v_ans->>'label'), v_alias) returning id into v_ans_id;
      else
        update kq_answers set label = btrim(v_ans->>'label'), aliases = v_alias where id = v_ans_id;
      end if;
      v_keep := v_keep || v_ans_id;
    end loop;
    delete from kq_answers where prompt_id = v_prompt and not (id = any(v_keep));
  end loop;

  delete from kq_prompts where quiz_id = v_quiz and position > v_pos;
  return v_quiz;
end $$;

-- ---------- grants ----------
revoke execute on function public.kq_finish_if_done(uuid) from public, anon, authenticated;
revoke execute on function public.kq_play_scores(uuid)   from public, anon, authenticated;
grant execute on function public.kq_get_today(), public.kq_start_play(), public.kq_set_nickname(text),
  public.kq_show_prompt(uuid,uuid), public.kq_submit_guess(uuid,uuid,text),
  public.kq_get_leaderboard(date,int), public.kq_get_result(uuid),
  public.kq_is_admin(), public.kq_admin_save_quiz(jsonb) to authenticated;
grant execute on function public.kq_get_leaderboard(date,int) to anon;
