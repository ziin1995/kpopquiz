import json, re, random
import v3_questions as V
from artists import ARTIST
import trivia as T
from trivia2 import TRIVIA2
from build_util import norm, validate

t2 = {q["text"]: q for q in TRIVIA2}
def pick(*names): return [t2[n] for n in names]
POOLS = {
 "group":   V.GROUP + [V.NINETIES if hasattr(V, "NINETIES") else None] + T.NAMES + T.AGENCY + pick("Name a K-pop group with 'Boys' or 'Girls' in its name"),
 "artist":  ARTIST + T.TRACKS,
 "title":   V.TITLE + V.ARTIST_EXTRA + T.DEBUT_SONG + T.CHARTS + T.FANDOM + T.UNITS
            + pick("Name a girl group sub-unit", "Name a boy group sub-unit",
                   "Name the official fandom name of MONSTA X, THE BOYZ, TREASURE, ZEROBASEONE, RIIZE or BABYMONSTER",
                   "Name the debut song of MONSTA X, THE BOYZ, TREASURE, RIIZE, ZEROBASEONE or BABYMONSTER"),
 "year":    V.YEAR,
 "profile": V.PROFILE + T.LEADER + T.MAKNAE + T.NATION + T.FIRST_LETTER
            + pick("Name the leader of NCT 127, NCT DREAM, MONSTA X, THE BOYZ or TREASURE",
                   "Name the youngest member of MONSTA X, THE BOYZ, TREASURE, RIIZE, ZEROBASEONE or BABYMONSTER",
                   "Name the real name of a SEVENTEEN member", "Name the real name of an IVE or ITZY member"),
}
POOLS["group"] = [q for q in POOLS["group"] if q]
print({k: len(v) for k, v in POOLS.items()})
SLOTS = ["title", "profile", "artist", "year", "group", "extra"]
FALLBACK = {"year": ("year", "title"), "extra": ("group", "artist", "title")}   # 채우는 순서(제약 큰 것 먼저)
OUT = ["group", "title", "year", "artist", "extra", "profile"]           # 화면 순서   # extra = group/artist/year 남은 문제

_c = {}
def answers(q):
    k = ("a", id(q))
    if k not in _c: _c[k] = {norm(v) for a in q["answers"] for v in a}
    return _c[k]
def labels(q):
    k = ("l", id(q))
    if k not in _c: _c[k] = {norm(a[0]) for a in q["answers"]}
    return _c[k]
def ntext(q):
    k = ("t", id(q))
    if k not in _c: _c[k] = norm(q["text"])
    return _c[k]
def year_of(q):
    m = re.search(r"released in (\d{4})", q["text"]); return m.group(1) if m else None

days_json = json.load(open("quizzes_2026-12.json"))
audio = [d["prompts"][6] for d in days_json]
def song_names(p): return {norm(p["answers"][0]["label"])} | {norm(a) for a in p["answers"][0]["aliases"]}

def ok(q, day, sn):
    if answers(q) & sn or any(s in ntext(q) for s in sn if len(s) > 3): return False
    for x in day:
        if len(labels(q) & labels(x)) >= 3: return False
        if year_of(q) and year_of(x): return False          # 연도 노래 문제는 하루 1개
        if "title track" in q["text"] and sum("title track" in y["text"] or "song" in y["text"].split(" ")[-1] for y in day) >= 2: return False
        if q["text"].split(" ")[:5] == x["text"].split(" ")[:5]: return False   # 같은 틀 문제 중복 방지
    return True

import sys
if "--diag" in sys.argv:
    for k, v in POOLS.items():
        blocked = [sum(1 for q in v if not ok(q, [], song_names(a))) for a in audio]
        print(k, len(v), "max blocked per day", max(blocked), "never-usable", [q["text"] for q in v if all(not ok(q, [], song_names(a)) for a in audio)][:3])
    raise SystemExit
rng = random.Random(1129)
fails = {}
for attempt in range(3000):
    pools = {k: rng.sample(v, len(v)) for k, v in POOLS.items()}
    plan, good = [], True
    for i in range(len(days_json)):
        sn = song_names(audio[i]); day = []
        for slot in SLOTS:
            ks = FALLBACK.get(slot, (slot,))
            cands = [(k, q) for k in ks for q in pools[k]]
            if slot == "extra": rng.shuffle(cands)
            for k, q in cands:
                if ok(q, day, sn):
                    pools[k].remove(q); day.append(q); break
            else:
                fails[(i, slot)] = fails.get((i, slot), 0) + 1
                good = False; break
        if not good: break
        plan.append([day[SLOTS.index(o)] for o in OUT])
    if good: break
else:
    print(sorted(fails.items(), key=lambda x: -x[1])[:10])
    raise SystemExit("schedule failed")
print("scheduled on attempt", attempt, "unused", {k: len(v) for k, v in pools.items()})

problems, out = [], []
for i, d in enumerate(days_json):
    prompts = []
    for q in plan[i]:
        e = validate(q, min_answers=5)
        if e: problems.append((d["quiz_date"], q["text"], e))
        prompts.append({"text": q["text"], "answers": [{"label": a[0], "aliases": [x for x in dict.fromkeys(a[1:]) if norm(x) != norm(a[0])]} for a in q["answers"]]})
    out.append({"quiz_date": d["quiz_date"], "prompts": prompts})
texts = [p["text"] for d in out for p in d["prompts"]]
print("dups", [t for t in set(texts) if texts.count(t) > 1])
print("problems", len(problems)); [print(" ", p) for p in problems]
print("min answers", min(len(p["answers"]) for d in out for p in d["prompts"]))
json.dump(out, open("quizzes_2026-12-v3.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

header = """-- =========================================================
-- 2026-11-30 ~ 2026-12-31 퀴즈 1~6번 문제 교체 (v3: 6문제 모두 정답 여러 개)
-- · 7번 유튜브 음원 문제는 건드리지 않습니다 (start_sec 조정값도 유지).
-- · 이미 누군가 플레이한 날짜는 건너뜁니다(기록 보호).
-- · v2를 이미 실행했어도 그대로 실행하면 1~6번이 v3로 다시 교체됩니다.
-- =========================================================
"""
body = """do $$
declare
  data jsonb := $quiz$%s$quiz$;
  q jsonb; p jsonb; a jsonb; v_quiz uuid; v_prompt uuid; v_pos int; n_ins int := 0; n_skip int := 0;
begin
  for q in select * from jsonb_array_elements(data) loop
    select id into v_quiz from kq_quizzes where quiz_date = (q->>'quiz_date')::date;
    if v_quiz is null then
      raise notice 'skip %% (no quiz)', q->>'quiz_date'; n_skip := n_skip + 1; continue;
    end if;
    if exists (select 1 from kq_plays where quiz_id = v_quiz) then
      raise notice 'skip %% (already played)', q->>'quiz_date'; n_skip := n_skip + 1; continue;
    end if;
    delete from kq_prompts where quiz_id = v_quiz and position <= 6;
    v_pos := 0;
    for p in select * from jsonb_array_elements(q->'prompts') loop
      v_pos := v_pos + 1;
      insert into kq_prompts(quiz_id, position, text, kind)
      values (v_quiz, v_pos, p->>'text', 'text')
      returning id into v_prompt;
      for a in select * from jsonb_array_elements(p->'answers') loop
        insert into kq_answers(prompt_id, label, aliases)
        values (v_prompt, a->>'label', coalesce(array(select jsonb_array_elements_text(a->'aliases')), '{}'));
      end loop;
    end loop;
    n_ins := n_ins + 1;
  end loop;
  raise notice 'replaced %% quizzes, skipped %%', n_ins, n_skip;
end $$;
"""
open("quizzes_2026-12-v3.sql", "w", encoding="utf-8").write(header + body % json.dumps(out, ensure_ascii=False))
