-- =========================================================
-- 오타 확인 개선 (0002 다음에 실행)
-- 1) 글자 순서 바뀜(sgua→suga)을 1글자 차이로 계산 (Damerau-Levenshtein, OSA)
-- 2) 영문은 기준 완화: 길이의 34% (한글은 자모 기준 25% 유지), 최대 3
-- 3) 차이가 같으면 길이 대비 차이가 작은 답 우선 (jimn → 지민, 진 아님)
-- =========================================================
create or replace function public.kq_osa(a text, b text) returns int
language plpgsql immutable as $$
declare
  la int := char_length(a); lb int := char_length(b); w int := lb + 1;
  d int[]; c int;
begin
  if la = 0 then return lb; end if;
  if lb = 0 then return la; end if;
  if abs(la - lb) > 3 then return 99; end if;
  d := array_fill(0, array[(la + 1) * (lb + 1)]);
  for i in 0 .. la loop d[i * w + 1] := i; end loop;
  for j in 0 .. lb loop d[j + 1] := j; end loop;
  for i in 1 .. la loop
    for j in 1 .. lb loop
      c := case when substr(a, i, 1) = substr(b, j, 1) then 0 else 1 end;
      d[i * w + j + 1] := least(d[(i - 1) * w + j + 1] + 1, d[i * w + j] + 1, d[(i - 1) * w + j] + c);
      if i > 1 and j > 1 and substr(a, i, 1) = substr(b, j - 1, 1) and substr(a, i - 1, 1) = substr(b, j, 1) then
        d[i * w + j + 1] := least(d[i * w + j + 1], d[(i - 2) * w + j - 1] + 1);
      end if;
    end loop;
  end loop;
  return d[la * w + lb + 1];
end $$;

create or replace function public.kq_suggest(p_prompt uuid, p_input text) returns text
language sql stable security definer set search_path = public as $$
  with inp as (select left(kq_jamo(kq_norm(p_input)), 60) as j),
  cand as (
    select a.label, left(kq_jamo(kq_norm(x)), 60) as j
    from kq_answers a cross join lateral unnest(array[a.label] || a.aliases) x
    where a.prompt_id = p_prompt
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
revoke execute on function public.kq_osa(text, text) from public, anon, authenticated;
