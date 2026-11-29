-- 0010: 공유 링크를 8자리 짧은 코드로 (플레이 ID 앞 8자리)
create index if not exists kq_plays_code_idx on public.kq_plays (left(id::text, 8));

drop function if exists public.kq_share_card(uuid);
create or replace function public.kq_share_card(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_play kq_plays; v_date date; v_title text; v_grid text; v_c int; v_s numeric; v_rank int; v_total int; v_nick text;
begin
  if p_code !~ '^[0-9a-f-]{8,36}$' then return null; end if;
  select * into v_play from kq_plays
   where left(id::text, 8) = left(lower(p_code), 8) and id::text like lower(p_code) || '%' and finished_at is not null
   order by started_at limit 1;
  if not found then return null; end if;
  select quiz_date, title into v_date, v_title from kq_quizzes where id = v_play.quiz_id;
  select string_agg(case when g.answer_id is not null then 'G' else 'X' end, '' order by p.position) into v_grid
  from kq_prompts p left join kq_guesses g on g.prompt_id = p.id and g.play_id = v_play.id where p.quiz_id = v_play.quiz_id;
  select correct, secs into v_c, v_s from kq_play_scores(v_play.quiz_id) where play_id = v_play.id;
  select count(*) + 1 into v_rank from kq_play_scores(v_play.quiz_id) s where s.correct > v_c or (s.correct = v_c and s.secs < v_s);
  select count(*) into v_total from kq_play_scores(v_play.quiz_id);
  select nickname into v_nick from kq_profiles where user_id = v_play.user_id;
  return jsonb_build_object('date', v_date, 'no', substring(v_title from '#(\d+)'), 'grid', v_grid, 'correct', v_c, 'n', length(v_grid),
                            'secs', v_s, 'rank', v_rank, 'total', v_total, 'nickname', v_nick, 'streak', kq_streak_at(v_play.user_id, v_date));
end $$;
grant execute on function public.kq_share_card(text) to anon, authenticated;
