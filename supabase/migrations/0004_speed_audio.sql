-- =========================================================
-- 규칙 변경 (0003 다음에 실행)
-- 1) 희소성 점수 폐지 → 맞힌 개수 많은 순, 같으면 총 시간 짧은 순
--    못 맞힌 문제(오답·패스·시간초과)는 25초로 계산
-- 2) 음원 문제: 유튜브 영상의 지정 구간을 2초 재생하고 제목 맞히기
-- =========================================================
alter table public.kq_prompts add column if not exists kind text not null default 'text';
alter table public.kq_prompts add column if not exists youtube_id text;
alter table public.kq_prompts add column if not exists start_sec numeric not null default 0;
alter table public.kq_prompts add column if not exists clip_sec numeric not null default 2;
alter table public.kq_prompts drop constraint if exists kq_prompts_kind_check;
alter table public.kq_prompts add constraint kq_prompts_kind_check check (kind in ('text','audio'));

-- ---------- 플레이 시작: 문제 종류·유튜브 정보·표시 여부 포함 ----------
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
        'id',p.id,'position',p.position,'text',p.text,'kind',p.kind,
        'youtube_id',p.youtube_id,'start_sec',p.start_sec,'clip_sec',p.clip_sec,
        'shown',g.id is not null,'answered',g.answered_at is not null) order by p.position),'[]'::jsonb)
      from kq_prompts p left join kq_guesses g on g.prompt_id = p.id and g.play_id = v_play.id
      where p.quiz_id = v_quiz.id));
end $$;

-- ---------- 답 제출: 정답이면 걸린 시간 반환 ----------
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
    return jsonb_build_object('status','invalid','suggest', kq_suggest(p_prompt, p_input));
  end if;

  update kq_guesses set answer_id = v_answer.id, raw_input = btrim(p_input), answered_at = now() where id = v_g.id;
  perform kq_finish_if_done(p_play);
  return jsonb_build_object('status','ok','label',v_answer.label,'secs',round(least(v_elapsed, 25), 2));
end $$;

-- ---------- 점수: 정답 수 + 총 시간 ----------
drop function if exists public.kq_play_scores(uuid);
create function public.kq_play_scores(p_quiz uuid)
returns table(play_id uuid, user_id uuid, correct bigint, secs numeric)
language sql stable security definer set search_path = public as $$
  select pl.id, pl.user_id,
         count(g.answer_id),
         round(coalesce(sum(case when g.answer_id is not null
                                 then least(extract(epoch from (g.answered_at - g.shown_at)), 25)
                                 else 25 end), 0)::numeric, 2)
  from kq_plays pl join kq_guesses g on g.play_id = pl.id
  where pl.quiz_id = p_quiz and pl.finished_at is not null
  group by pl.id, pl.user_id
$$;
revoke execute on function public.kq_play_scores(uuid) from public, anon, authenticated;

create or replace function public.kq_get_leaderboard(p_date date default null, p_limit int default 100) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_date date := coalesce(p_date, kq_today_kst()); v_quiz uuid; v_res jsonb;
begin
  if v_date > kq_today_kst() then return jsonb_build_object('date',v_date,'total',0,'questions',0,'rows','[]'::jsonb,'me',null); end if;
  select id into v_quiz from kq_quizzes where quiz_date = v_date and published;
  if v_quiz is null then return jsonb_build_object('date',v_date,'total',0,'questions',0,'rows','[]'::jsonb,'me',null); end if;

  with s as (
    select sc.*, rank() over (order by sc.correct desc, sc.secs asc) as rk
    from kq_play_scores(v_quiz) sc
  ), top as (
    select s.*, pr.nickname from s join kq_profiles pr on pr.user_id = s.user_id
    order by s.rk limit greatest(1, least(p_limit, 500))
  )
  select jsonb_build_object(
    'date', v_date,
    'total', (select count(*) from s),
    'questions', (select count(*) from kq_prompts where quiz_id = v_quiz),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
        'rank',t.rk,'nickname',t.nickname,'correct',t.correct,'secs',t.secs,
        'is_me', t.user_id = auth.uid()) order by t.rk) from top t), '[]'::jsonb),
    'me', (select jsonb_build_object('rank',s.rk,'correct',s.correct,'secs',s.secs)
           from s where s.user_id = auth.uid()))
  into v_res;
  return v_res;
end $$;

-- ---------- 결과: 문제별 정답 여부·시간·다른 사람들의 답 TOP5 ----------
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
    'position', p.position, 'text', p.text, 'kind', p.kind,
    'youtube_id', p.youtube_id, 'start_sec', p.start_sec,
    'input', mg.raw_input, 'label', a.label, 'correct', mg.answer_id is not null,
    'secs', case when mg.answer_id is not null
                 then round(least(extract(epoch from (mg.answered_at - mg.shown_at)), 25)::numeric, 2)
                 else 25 end,
    'total', coalesce((select sum(d2.c) from dist d2 where d2.prompt_id = p.id), 0),
    'top', coalesce((select jsonb_agg(jsonb_build_object('label', a2.label, 'pct', round(100.0 * d3.c / d3.t, 1)) order by d3.c desc)
             from (select * from dist dd where dd.prompt_id = p.id order by dd.c desc limit 5) d3
             join kq_answers a2 on a2.id = d3.answer_id), '[]'::jsonb)
  ) order by p.position)
  into v_res
  from kq_prompts p
  left join kq_guesses mg on mg.prompt_id = p.id and mg.play_id = p_play
  left join kq_answers a on a.id = mg.answer_id
  where p.quiz_id = v_play.quiz_id;
  return coalesce(v_res, '[]'::jsonb);
end $$;

-- ---------- 관리자 저장: 음원 문제 필드 포함 ----------
-- payload prompts[]: {text, kind:'text'|'audio', youtube_id, start_sec, clip_sec, answers:[{label, aliases:[]}]}
create or replace function public.kq_admin_save_quiz(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_quiz uuid; v_pr jsonb; v_prompt uuid; v_ans jsonb; v_keep uuid[]; v_pos int := 0; v_ans_id uuid; v_alias text[];
  v_kind text; v_yt text;
begin
  if not kq_is_admin() then raise exception 'forbidden'; end if;

  insert into kq_quizzes(quiz_date, title, published)
  values ((p->>'quiz_date')::date, nullif(p->>'title',''), coalesce((p->>'published')::boolean, false))
  on conflict (quiz_date) do update set title = excluded.title, published = excluded.published
  returning id into v_quiz;

  for v_pr in select * from jsonb_array_elements(coalesce(p->'prompts','[]'::jsonb)) loop
    continue when coalesce(btrim(v_pr->>'text'),'') = '';
    v_pos := v_pos + 1;
    v_kind := case when v_pr->>'kind' = 'audio' then 'audio' else 'text' end;
    v_yt := nullif(btrim(coalesce(v_pr->>'youtube_id','')), '');
    if v_kind = 'audio' and v_yt is null then raise exception 'audio_needs_youtube: Q%', v_pos; end if;

    insert into kq_prompts(quiz_id, position, text, kind, youtube_id, start_sec, clip_sec)
    values (v_quiz, v_pos, btrim(v_pr->>'text'), v_kind, v_yt,
            coalesce(nullif(v_pr->>'start_sec','')::numeric, 0), coalesce(nullif(v_pr->>'clip_sec','')::numeric, 2))
    on conflict (quiz_id, position) do update
      set text = excluded.text, kind = excluded.kind, youtube_id = excluded.youtube_id,
          start_sec = excluded.start_sec, clip_sec = excluded.clip_sec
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
