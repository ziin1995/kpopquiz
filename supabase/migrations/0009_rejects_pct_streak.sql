-- 0009: ① 오답 기록·보고서·원클릭 정답 추가(재채점) ② 정답 비율(정답자 5명 이상부터) ③ 연속 출석 ④ 공유 카드
-- ---------- ① 오답 기록 ----------
create table if not exists public.kq_rejects (
  id bigserial primary key,
  prompt_id uuid not null references public.kq_prompts on delete cascade,
  play_id uuid not null references public.kq_plays on delete cascade,
  input text not null,
  norm text not null,
  at timestamptz not null default now()
);
create index if not exists kq_rejects_prompt_idx on public.kq_rejects(prompt_id, norm);
alter table public.kq_rejects enable row level security;
drop policy if exists kq_rejects_admin on public.kq_rejects;
create policy kq_rejects_admin on public.kq_rejects for select using (public.kq_is_admin());
revoke all on public.kq_rejects from anon, authenticated;
grant select on public.kq_rejects to authenticated;

-- 같은 문제에서 이 답을 고른 비율 (정답자 5명 미만이면 null)
create or replace function public.kq_answer_pct(p_prompt uuid, p_answer uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with t as (select count(*) filter (where answer_id = p_answer) as mine, count(answer_id) as total
             from kq_guesses where prompt_id = p_prompt)
  select case when total >= 5 then jsonb_build_object('pct', round(100.0 * mine / total, 1), 'n', total) else null end from t
$$;
revoke execute on function public.kq_answer_pct(uuid, uuid) from public, anon, authenticated;

create or replace function public.kq_submit_guess(p_play uuid, p_prompt uuid, p_input text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_play kq_plays; v_g kq_guesses; v_answer kq_answers; v_elapsed numeric;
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
    insert into kq_rejects(prompt_id, play_id, input, norm) values (p_prompt, p_play, left(btrim(p_input), 80), kq_norm(p_input));
    return jsonb_build_object('status','invalid','suggest', kq_suggest(p_prompt, p_input));
  end if;

  update kq_guesses set answer_id = v_answer.id, raw_input = btrim(p_input), answered_at = now() where id = v_g.id;
  perform kq_finish_if_done(p_play);
  return jsonb_build_object('status','ok','label',v_answer.label,'secs',round(least(v_elapsed, 25), 2),
                            'stat', kq_answer_pct(p_prompt, v_answer.id));
end $$;

-- 관리자: 자주 나온 오답 (이미 정답이 된 입력은 제외)
create or replace function public.kq_admin_rejects(p_days int default 14) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;
  with x as (
    select rj.prompt_id, rj.norm, count(distinct rj.play_id) as players,
           mode() within group (order by rj.input) as sample, max(rj.at) as last_at
    from kq_rejects rj
    join kq_prompts p on p.id = rj.prompt_id join kq_quizzes q on q.id = p.quiz_id
    where q.quiz_date >= kq_today_kst() - p_days and rj.norm <> ''
    group by rj.prompt_id, rj.norm),
  y as (
    select x.*, q.quiz_date, p.position, p.text,
           (select jsonb_agg(a.label order by a.label) from kq_answers a where a.prompt_id = p.id) as labels
    from x join kq_prompts p on p.id = x.prompt_id join kq_quizzes q on q.id = p.quiz_id
    where not exists (select 1 from kq_answers a where a.prompt_id = x.prompt_id
                      and (kq_norm(a.label) = x.norm or exists (select 1 from unnest(a.aliases) al where kq_norm(al) = x.norm))))
  select coalesce(jsonb_agg(to_jsonb(y) order by y.players desc, y.last_at desc), '[]') into r
  from (select * from y order by players desc, last_at desc limit 150) y;
  return r;
end $$;

-- 관리자: 오답을 정답으로 인정 (p_label 없으면 새 정답, 있으면 그 정답의 별칭) + 해당 입력을 냈던 플레이 재채점
create or replace function public.kq_admin_accept(p_prompt uuid, p_input text, p_label text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_ans kq_answers; v_norm text := kq_norm(p_input); v_n int := 0;
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;
  if v_norm = '' then raise exception 'empty_input'; end if;
  if p_label is null or btrim(p_label) = '' then
    select * into v_ans from kq_answers where prompt_id = p_prompt and kq_norm(label) = v_norm;
    if not found then
      insert into kq_answers(prompt_id, label, aliases) values (p_prompt, btrim(p_input), '{}') returning * into v_ans;
    end if;
  else
    select * into v_ans from kq_answers where prompt_id = p_prompt and label = p_label;
    if not found then raise exception 'answer_not_found'; end if;
    if not exists (select 1 from unnest(v_ans.aliases) al where kq_norm(al) = v_norm) and kq_norm(v_ans.label) <> v_norm then
      update kq_answers set aliases = aliases || btrim(p_input) where id = v_ans.id;
    end if;
  end if;

  -- 재채점: 이 입력을 제한시간 안에 냈지만 결국 못 맞힌 기록만 정답 처리 (처음 낸 시각 기준)
  with first as (
    select rj.play_id, min(rj.at) as at from kq_rejects rj
    where rj.prompt_id = p_prompt and rj.norm = v_norm group by rj.play_id)
  update kq_guesses g set answer_id = v_ans.id, answered_at = f.at, raw_input = btrim(p_input)
  from first f
  where g.play_id = f.play_id and g.prompt_id = p_prompt and g.answer_id is null
    and extract(epoch from (f.at - g.shown_at)) <= 27;
  get diagnostics v_n = row_count;
  delete from kq_rejects where prompt_id = p_prompt and norm = v_norm;
  return jsonb_build_object('label', v_ans.label, 'rescored', v_n);
end $$;

-- 관리자: 오답 무시 (목록에서 지움)
create or replace function public.kq_admin_dismiss(p_prompt uuid, p_norm text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;
  delete from kq_rejects where prompt_id = p_prompt and norm = p_norm;
end $$;

-- ---------- ② 결과 화면: 정답자 5명 이상일 때만 분포, 최대 12개 + 내 답 ----------
create or replace function public.kq_get_result(p_play uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_play kq_plays; v_res jsonb;
begin
  select * into v_play from kq_plays where id = p_play and user_id = auth.uid();
  if not found then raise exception 'play_not_found'; end if;
  if v_play.finished_at is null then raise exception 'not_finished'; end if;

  with dist as (
    select g.prompt_id, g.answer_id, count(*)::numeric as c,
           sum(count(*)) over (partition by g.prompt_id) as t,
           row_number() over (partition by g.prompt_id order by count(*) desc) as rn
    from kq_guesses g join kq_prompts p on p.id = g.prompt_id
    where p.quiz_id = v_play.quiz_id and g.answer_id is not null
    group by g.prompt_id, g.answer_id
  )
  select jsonb_agg(jsonb_build_object(
    'position', p.position, 'text', p.text, 'kind', p.kind,
    'youtube_id', p.youtube_id, 'start_sec', p.start_sec,
    'input', mg.raw_input, 'label', a.label, 'correct', mg.answer_id is not null,
    'secs', case when mg.answer_id is not null
                 then round(least(extract(epoch from (mg.answered_at - mg.shown_at)), 25)::numeric, 2)
                 else 25 end,
    'total', coalesce((select sum(d2.c) from dist d2 where d2.prompt_id = p.id), 0),
    'answers', (select count(*) from kq_answers ax where ax.prompt_id = p.id),
    'top', case when coalesce((select sum(d2.c) from dist d2 where d2.prompt_id = p.id), 0) >= 5 then
      coalesce((select jsonb_agg(jsonb_build_object('label', a2.label, 'pct', round(100.0 * d3.c / d3.t, 1)) order by d3.c desc)
               from dist d3 join kq_answers a2 on a2.id = d3.answer_id
               where d3.prompt_id = p.id and (d3.rn <= 12 or d3.answer_id = mg.answer_id)), '[]'::jsonb)
      else '[]'::jsonb end
  ) order by p.position)
  into v_res
  from kq_prompts p
  left join kq_guesses mg on mg.prompt_id = p.id and mg.play_id = p_play
  left join kq_answers a on a.id = mg.answer_id
  where p.quiz_id = v_play.quiz_id;
  return coalesce(v_res, '[]'::jsonb);
end $$;

-- ---------- ③ 연속 출석 (끝까지 푼 날 기준) ----------
create or replace function public.kq_streak_at(p_user uuid, p_date date) returns int
language sql stable security definer set search_path = public as $$
  with d as (
    select distinct q.quiz_date from kq_plays pl join kq_quizzes q on q.id = pl.quiz_id
    where pl.user_id = p_user and pl.finished_at is not null and q.quiz_date <= p_date),
  g as (select quiz_date, quiz_date - (row_number() over (order by quiz_date))::int as grp from d)
  select coalesce((select count(*)::int from g where grp = (select grp from g where quiz_date = p_date)), 0)
$$;
revoke execute on function public.kq_streak_at(uuid, date) from public, anon, authenticated;

create or replace function public.kq_my_streak() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_today date := kq_today_kst(); v_cur int; v_best int; v_days int;
begin
  if auth.uid() is null then return jsonb_build_object('current', 0, 'best', 0, 'days', 0); end if;
  v_cur := kq_streak_at(auth.uid(), v_today);
  if v_cur = 0 then v_cur := kq_streak_at(auth.uid(), v_today - 1); end if;   -- 오늘 아직 안 풀었으면 어제까지
  with d as (
    select distinct q.quiz_date from kq_plays pl join kq_quizzes q on q.id = pl.quiz_id
    where pl.user_id = auth.uid() and pl.finished_at is not null),
  g as (select quiz_date - (row_number() over (order by quiz_date))::int as grp from d)
  select coalesce(max(c), 0), (select count(*) from d) into v_best, v_days from (select count(*) as c from g group by grp) x;
  return jsonb_build_object('current', v_cur, 'best', greatest(v_best, v_cur), 'days', v_days,
                            'played_today', kq_streak_at(auth.uid(), v_today) > 0);
end $$;
grant execute on function public.kq_my_streak() to anon, authenticated;

-- ---------- ④ 공유 카드: 플레이 ID로 점수 공개 (ID는 추측 불가능한 무작위 값) ----------
create or replace function public.kq_share_card(p_play uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_play kq_plays; v_date date; v_grid text; v_c int; v_s numeric; v_rank int; v_total int; v_nick text;
begin
  select * into v_play from kq_plays where id = p_play and finished_at is not null;
  if not found then return null; end if;
  select quiz_date into v_date from kq_quizzes where id = v_play.quiz_id;
  select string_agg(case when g.answer_id is not null then 'G' else 'X' end, '' order by p.position) into v_grid
  from kq_prompts p left join kq_guesses g on g.prompt_id = p.id and g.play_id = p_play where p.quiz_id = v_play.quiz_id;
  select correct, secs into v_c, v_s from kq_play_scores(v_play.quiz_id) where play_id = p_play;
  select count(*) + 1 into v_rank from kq_play_scores(v_play.quiz_id) s where s.correct > v_c or (s.correct = v_c and s.secs < v_s);
  select count(*) into v_total from kq_play_scores(v_play.quiz_id);
  select nickname into v_nick from kq_profiles where user_id = v_play.user_id;
  return jsonb_build_object('date', v_date, 'grid', v_grid, 'correct', v_c, 'n', length(v_grid), 'secs', v_s,
                            'rank', v_rank, 'total', v_total, 'nickname', v_nick, 'streak', kq_streak_at(v_play.user_id, v_date));
end $$;
grant execute on function public.kq_share_card(uuid) to anon, authenticated;
