import json, re, datetime, random
import v2_questions as V
import trivia as T
from trivia2 import TRIVIA2
from build_util import norm, validate

# 6) 여러 답 문제 풀 (멤버 목록 아님)
subunits = [q for q in TRIVIA2 if "sub-unit" in q["text"] or "'Boys'" in q["text"]]
tracks = [q for q in T.TRACKS if q["text"] in ("Name a Girls' Generation single", "Name a 2NE1 or Wonder Girls single", "Name a BIGBANG single")]
MULTI = T.AGENCY + T.UNITS + T.CHARTS + T.NAMES + T.DEBUT_SONG + T.FANDOM + subunits + tracks + [V.NINETIES]

SLOTS = [("hint", V.GROUP_HINT), ("multi", MULTI), ("fill", V.FILL), ("who", V.WHO), ("profile", V.PROFILE), ("year", V.YEARS)]

GROUPS = ["H.O.T.", "S.E.S.", "Sechs Kies", "Fin.K.L", "Shinhwa", "g.o.d", "Seo Taiji", "Baby V.O.X", "TVXQ", "BIGBANG",
          "Wonder Girls", "Girls' Generation", "KARA", "2NE1", "SHINee", "2PM", "EXO", "BTS", "Red Velvet", "TWICE", "SEVENTEEN",
          "BLACKPINK", "Stray Kids", "ITZY", "TXT", "aespa", "ENHYPEN", "IVE", "LE SSERAFIM", "NewJeans", "MAMAMOO", "ATEEZ", "NCT",
          "ZEROBASEONE", "Super Junior", "(G)I-DLE", "iKON", "PSY", "Jungkook", "Jimin", "Jisoo", "Lisa", "Jennie", "Rosé", "Kai", "Taeyang"]
SOLO_OF = {"Jungkook": "BTS", "Jimin": "BTS", "Jisoo": "BLACKPINK", "Lisa": "BLACKPINK", "Jennie": "BLACKPINK", "Rosé": "BLACKPINK",
           "Kai": "EXO", "Taeyang": "BIGBANG"}

def groups(q, slot):
    hay = q["text"] if slot == "multi" else q["text"] + " | " + " | ".join(a[0] for a in q["answers"])
    out = set()
    for g in GROUPS:
        if re.search(r"(?<![\w])" + re.escape(g) + r"(?![\w])", hay):
            out.add(SOLO_OF.get(g, g))
    return out

def mentions(q):
    """문제 안에 등장하는 곡 제목 + 정답 (7번 곡과 겹침 검사용)"""
    out = {norm(v) for a in q["answers"] for v in a}
    t = q["text"]
    m = re.match(r'Fill in the title: .+ – "(.+)"', t)
    if m: out.add(norm(m.group(1).replace("___", q["answers"][0][0])))
    out |= {norm(x) for x in re.findall(r"'([^']+)'", t) + re.findall(r'"([^"]+)"', t)}
    return out

def answers(q): return {norm(v) for a in q["answers"] for v in a}

days_json = json.load(open("quizzes_2026-12.json"))
audio = [d["prompts"][6] for d in days_json]
def song_names(p): return {norm(p["answers"][0]["label"])} | {norm(a) for a in p["answers"][0]["aliases"]}

rng = random.Random(1130)
for attempt in range(20000):
    pools = {s: rng.sample(p, len(p)) for s, p in SLOTS}
    plan, ok = [], True
    for i in range(len(days_json)):
        sn = song_names(audio[i]); used_g = set(); day = []
        for slot, _ in SLOTS:
            pick = None
            for q in pools[slot]:
                if mentions(q) & sn: continue
                g = groups(q, slot)
                if g & used_g: continue
                if any(mentions(q) & answers(x) or mentions(x) & answers(q) for x in day): continue
                pick = q; break
            if pick is None: ok = False; break
            pools[slot].remove(pick); used_g |= groups(pick, slot); day.append(pick)
        if not ok: break
        plan.append(day)
    if ok: break
else:
    raise SystemExit("schedule failed")
print("scheduled on attempt", attempt)

problems, out = [], []
for i, d in enumerate(days_json):
    prompts = []
    for (slot, _), q in zip(SLOTS, plan[i]):
        e = validate(q, min_answers=1 if slot != "multi" else 5)
        if e: problems.append((d["quiz_date"], q["text"], e))
        prompts.append({"text": q["text"], "answers": [{"label": a[0], "aliases": list(dict.fromkeys(a[1:]))} for a in q["answers"]]})
    out.append({"quiz_date": d["quiz_date"], "prompts": prompts})

nineties = sum(1 for d in plan for q in d if q in V.GROUP_HINT[:8] or q is V.NINETIES)
print("days", len(out), "problems", problems, "90s questions", nineties)
json.dump(out, open("quizzes_2026-12-v2.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

header = """-- =========================================================
-- 2026-11-30 ~ 2026-12-31 퀴즈 1~6번 문제 교체 (v2: 다채로운 유형)
-- · 7번 유튜브 음원 문제는 건드리지 않습니다 (start_sec 조정값도 유지).
-- · 이미 누군가 플레이한 날짜는 건너뜁니다(기록 보호).
-- · 먼저 0006_suggest_skip_numbers.sql 을 실행하세요 (연도 정답이 오타 제안으로 노출되는 것 방지).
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
open("quizzes_2026-12-v2.sql", "w", encoding="utf-8").write(header + body % json.dumps(out, ensure_ascii=False))
