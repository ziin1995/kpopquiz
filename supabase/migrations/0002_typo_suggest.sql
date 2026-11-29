-- =========================================================
-- 오타 확인 ("혹시 '정국'?") — 0001 실행 후 SQL Editor에서 실행
-- 목록에 없는 답이면 가장 가까운 정답을 제안. 정답 목록 유출을 막기 위해
-- 아주 가까운 경우(자모 기준 25% 이내, 최대 3글자 차이)만 제안합니다.
-- =========================================================
create extension if not exists fuzzystrmatch with schema extensions;

-- 한글 음절을 자모로 분해: 정국 → ㅈㅓㅇㄱㅜㄱ (받침 하나 틀린 오타도 1글자 차이로 계산)
create or replace function public.kq_jamo(s text) returns text
language plpgsql immutable as $$
declare
  r text := ''; c int; ch text;
  cho  text[] := array['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  jung text[] := array['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
  jong text[] := array['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
begin
  for i in 1 .. coalesce(char_length(s), 0) loop
    ch := substr(s, i, 1); c := ascii(ch);
    if c between 44032 and 55203 then
      c := c - 44032;
      r := r || cho[c / 588 + 1] || jung[(c % 588) / 28 + 1] || jong[c % 28 + 1];
    else
      r := r || ch;
    end if;
  end loop;
  return r;
end $$;

-- 가장 가까운 정답 라벨 (없으면 null)
create or replace function public.kq_suggest(p_prompt uuid, p_input text) returns text
language sql stable security definer set search_path = public, extensions as $$
  with inp as (select kq_jamo(kq_norm(p_input)) as j),
  cand as (
    select a.label, kq_jamo(kq_norm(x)) as j
    from kq_answers a cross join lateral unnest(array[a.label] || a.aliases) x
    where a.prompt_id = p_prompt
  ),
  d as (
    select c.label, char_length(c.j) as len,
           extensions.levenshtein(left(c.j, 250), left(i.j, 250)) as dist
    from cand c, inp i
    where char_length(i.j) >= 3 and char_length(c.j) >= 3
  )
  select label from d
  where dist > 0 and dist <= least(3, greatest(1, floor(len * 0.25)))
  order by dist, len
  limit 1
$$;
revoke execute on function public.kq_suggest(uuid, text) from public, anon, authenticated;

-- submit_guess 교체: invalid 응답에 suggest 포함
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
    return jsonb_build_object('status','invalid','suggest', kq_suggest(p_prompt, p_input));
  end if;

  update kq_guesses set answer_id = v_answer.id, raw_input = btrim(p_input), answered_at = now() where id = v_g.id;

  select count(*) filter (where answer_id is not null), count(*) filter (where answer_id = v_answer.id)
    into v_total, v_same from kq_guesses where prompt_id = p_prompt;
  v_pct := round(100.0 * v_same / v_total, 1);

  perform kq_finish_if_done(p_play);
  return jsonb_build_object('status','ok','label',v_answer.label,'pct',v_pct,
                            'points',kq_rarity_points(v_pct),'total',v_total);
end $$;
