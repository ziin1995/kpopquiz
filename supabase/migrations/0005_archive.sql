-- =========================================================
-- 지난 퀴즈 페이지용 공개 조회 함수 (0004 다음에 실행)
-- 오늘(KST)과 미래 퀴즈는 절대 반환하지 않음 → 정답 유출 방지
-- =========================================================
create or replace function public.kq_archive_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'date', q.quiz_date, 'title', q.title,
           'players', (select count(*) from kq_plays p where p.quiz_id = q.id and p.finished_at is not null))
         order by q.quiz_date desc), '[]'::jsonb)
  from kq_quizzes q
  where q.published and q.quiz_date < kq_today_kst()
$$;

create or replace function public.kq_archive_get(p_date date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_quiz kq_quizzes; v_n int; v_res jsonb;
begin
  if p_date is null or p_date >= kq_today_kst() then return null; end if;
  select * into v_quiz from kq_quizzes where quiz_date = p_date and published;
  if not found then return null; end if;
  select count(*) into v_n from kq_prompts where quiz_id = v_quiz.id;

  with s as (select * from kq_play_scores(v_quiz.id)),
  dist as (
    select g.prompt_id, g.answer_id, count(*)::numeric as c, sum(count(*)) over (partition by g.prompt_id) as t
    from kq_guesses g join kq_prompts p on p.id = g.prompt_id join kq_plays pl on pl.id = g.play_id
    where p.quiz_id = v_quiz.id and g.answer_id is not null and pl.finished_at is not null
    group by g.prompt_id, g.answer_id
  )
  select jsonb_build_object(
    'date', v_quiz.quiz_date, 'title', v_quiz.title,
    'players', (select count(*) from s),
    'avg_correct', (select round(avg(correct)::numeric, 1) from s),
    'perfect', (select count(*) from s where correct = v_n),
    'best_secs', (select min(secs) from s where correct = (select max(correct) from s)),
    'prev', (select max(quiz_date) from kq_quizzes where published and quiz_date < p_date),
    'next', (select min(quiz_date) from kq_quizzes where published and quiz_date > p_date and quiz_date < kq_today_kst()),
    'prompts', (select coalesce(jsonb_agg(jsonb_build_object(
        'position', p.position, 'text', p.text, 'kind', p.kind, 'youtube_id', p.youtube_id, 'start_sec', p.start_sec,
        'answers', (select coalesce(jsonb_agg(a.label order by lower(a.label)), '[]'::jsonb) from kq_answers a where a.prompt_id = p.id),
        'correct', coalesce((select sum(d.c) from dist d where d.prompt_id = p.id), 0),
        'top', coalesce((select jsonb_agg(jsonb_build_object('label', a2.label, 'pct', round(100.0 * d3.c / d3.t, 1)) order by d3.c desc)
                 from (select * from dist dd where dd.prompt_id = p.id order by dd.c desc limit 5) d3
                 join kq_answers a2 on a2.id = d3.answer_id), '[]'::jsonb)
      ) order by p.position), '[]'::jsonb) from kq_prompts p where p.quiz_id = v_quiz.id)
  ) into v_res;
  return v_res;
end $$;

grant execute on function public.kq_archive_list(), public.kq_archive_get(date) to anon, authenticated;
