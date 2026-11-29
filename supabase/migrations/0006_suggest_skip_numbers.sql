-- 0006: 연도 같은 숫자 정답은 오타 제안에서 제외 (제안으로 정답이 노출되는 문제 방지)
create or replace function public.kq_suggest(p_prompt uuid, p_input text) returns text
language sql stable security definer set search_path = public as $$
  with inp as (select left(kq_jamo(kq_norm(p_input)), 60) as j),
  cand as (
    select a.label, left(kq_jamo(kq_norm(x)), 60) as j
    from kq_answers a cross join lateral unnest(array[a.label] || a.aliases) x
    where a.prompt_id = p_prompt
      and a.label !~ '^[0-9]+$'
  ),
  d as (
    select c.label, char_length(c.j) as len, kq_osa(c.j, i.j) as dist,
           (c.j ~ '^[a-z0-9]+$') as latin
    from cand c, inp i
    where char_length(i.j) >= 3 and char_length(c.j) >= 3
  )
  select label from d
  where dist > 0
    and dist <= least(3, greatest(1, floor(len * case when latin then 0.34 else 0.25 end)))
  order by dist, dist::numeric / len, len desc
  limit 1
$$;
revoke execute on function public.kq_suggest(uuid, text) from public, anon, authenticated;
