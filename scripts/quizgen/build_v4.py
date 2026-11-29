# v4: 하루 구성·순서·문장 표현을 무작위로 섞고, 남는 문제는 예비 문제로 보냄
import json, re, random
import v3_questions as V
from v2_questions import NINETIES
import profiles_extra as X
from artists import ARTIST
from members import MEMBERS
import trivia as T
from trivia2 import TRIVIA2
from build_util import norm, validate

t2 = {q["text"]: q for q in TRIVIA2}
def pick(*names): return [t2[n] for n in names]
CAT = {}   # id(q) -> 카테고리
def tag(cat, qs):
    for q in qs: CAT[id(q)] = cat
    return qs
POOL = (
    tag("G", V.GROUP + [NINETIES] + T.NAMES + T.AGENCY + pick("Name a K-pop group with 'Boys' or 'Girls' in its name"))
  + tag("A", ARTIST + T.TRACKS)
  + tag("T", V.TITLE + V.ARTIST_EXTRA + T.DEBUT_SONG + T.CHARTS + T.FANDOM + T.UNITS
        + pick("Name a girl group sub-unit", "Name a boy group sub-unit",
               "Name the official fandom name of MONSTA X, THE BOYZ, TREASURE, ZEROBASEONE, RIIZE or BABYMONSTER",
               "Name the debut song of MONSTA X, THE BOYZ, TREASURE, RIIZE, ZEROBASEONE or BABYMONSTER"))
  + tag("Y", V.YEAR)
  + tag("M", V.PROFILE + X.NEW_PROFILE + T.LEADER + T.MAKNAE + T.NATION + T.FIRST_LETTER
        + pick("Name the leader of NCT 127, NCT DREAM, MONSTA X, THE BOYZ or TREASURE",
               "Name the youngest member of MONSTA X, THE BOYZ, TREASURE, RIIZE, ZEROBASEONE or BABYMONSTER",
               "Name the real name of a SEVENTEEN member", "Name the real name of an IVE or ITZY member"))
)
def sub(q):   # 같은 날 겹치면 단조로운 세부 유형
    t = q["text"]
    for key in ("born in January", "born in February", "born in March", "born in April", "born in May", "born in June",
                "born in July", "born in August", "born in September", "born in October", "born in November", "born in December"):
        if key in t: return "month"
    for key, s in (("born in", "birthyear"), ("debuted in", "debutyear"), ("debuted under", "agency"), ("title track", "tracks"),
                   ("fandom", "fandom"), ("debut song", "debutsong"), ("leader", "leader"), ("youngest", "maknae"), ("in its title", "titleword"),
                   ("sub-unit", "unit"), ("unit", "unit")):
        if key in t: return s
    return t
print("pool", {c: sum(1 for q in POOL if CAT[id(q)] == c) for c in "GATYM"}, "total", len(POOL))

# ---------- 문장 표현 섞기 (정답은 그대로) ----------
def rephrase(t, rng):
    rules = [
        (r"^Name a K-pop hit released in (\d{4})$", ["Name a K-pop hit released in {0}", "Name a K-pop song that came out in {0}",
                                                    "{0} throwback: name a K-pop hit from that year", "Which K-pop hits came out in {0}? Name one"]),
        (r"^Name a (girl|boy) group hit released in (\d{4})$", ["Name a {0} group hit released in {1}", "Name a {0} group song from {1}",
                                                              "{1} throwback: name a {0} group hit from that year"]),
        (r"^Name a K-pop group that debuted in (\d{4})$", ["Name a K-pop group that debuted in {0}", "Name a group from the {0} rookie class",
                                                          "Which K-pop groups debuted in {0}? Name one"]),
        (r"^Name (an?) (.+) title track or single$", ["Name {0} {1} title track or single", "Name a song by {1} (title tracks & singles)",
                                                    "{1}: name one of their title tracks"]),
        (r"^Name a member of (.+) born in (.+)$", ["Name a member of {0} born in {1}", "Born in {1}: name a member of {0}",
                                                   "Which members of {0} were born in {1}? Name one"]),
        (r"^Name a (boy|girl) group member born in (\w+) \((.+)\)$", ["Name a {0} group member born in {1} ({2})",
                                                                     "Birthday in {1}: name a {0} group member ({2})"]),
        (r"^Name a K-pop hit with (.+) in its title$", ["Name a K-pop hit with {0} in its title", "Song title challenge: name a K-pop hit with {0} in it"]),
    ]
    for pat, outs in rules:
        m = re.match(pat, t)
        if m:
            out = rng.choice(outs).format(*m.groups())
            return out[0].upper() + out[1:]
    return t

# ---------- 7번 곡 ----------
days_json = json.load(open("quizzes_2026-12.json"))
audio = [d["prompts"][6] for d in days_json]
def song_names(p): return {norm(p["answers"][0]["label"])} | {norm(a) for a in p["answers"][0]["aliases"]}
_c = {}
def memo(kind, q, f):
    k = (kind, id(q))
    if k not in _c: _c[k] = f(q)
    return _c[k]
answers = lambda q: memo("a", q, lambda q: {norm(v) for a in q["answers"] for v in a})
labels = lambda q: memo("l", q, lambda q: {norm(a[0]) for a in q["answers"]})
ntext = lambda q: memo("t", q, lambda q: norm(q["text"]))

def ok(q, day, sn):
    if answers(q) & sn or any(s in ntext(q) for s in sn if len(s) > 3): return False
    c = CAT[id(q)]
    cats = [CAT[id(x)] for x in day]
    if c == "Y" and "Y" in cats: return False
    if c == "M" and cats.count("M") >= 2: return False
    if c == "A" and cats.count("A") >= 2: return False
    if c == "G" and cats.count("G") >= 2: return False
    if c == "T" and cats.count("T") >= 2: return False
    for x in day:
        if sub(q) == sub(x): return False
        if len(labels(q) & labels(x)) >= 3: return False
    return True

# 하루 구성 틀 (순서는 따로 섞음)
SHAPES = ["GTYAM?", "GTYAMM", "GGTYAM", "GTTYAM", "GTYAAM", "GTAAMM", "GGTAMM", "GTTAMY"]
RESERVE_N = 50
rng = random.Random(20261129)
for attempt in range(4000):
    pools = {c: [q for q in POOL if CAT[id(q)] == c] for c in "GATYM"}
    for v in pools.values(): rng.shuffle(v)
    plan, good = [], True
    for i in range(len(days_json)):
        sn = song_names(audio[i]); day = []
        shape = list(rng.choice(SHAPES))
        # 제약 큰 카테고리 먼저 채움
        for c in sorted(shape, key=lambda c: "MTYAG?".index(c)):
            cs = [c] if c != "?" else sorted("GATM", key=lambda k: -len(pools[k]))
            got = None
            for k in cs:
                for q in pools[k]:
                    if ok(q, day, sn): got = (k, q); break
                if got: break
            if not got: good = False; break
            pools[got[0]].remove(got[1]); day.append(got[1])
        if not good: break
        rng.shuffle(day)
        plan.append(day)
    if good:
        left = sum(len(v) for v in pools.values())
        if all(len(pools[c]) >= 4 for c in "GATM"): break   # 예비 문제가 카테고리별로 남도록
else:
    raise SystemExit("schedule failed")
print("scheduled on attempt", attempt, "left", {c: len(v) for c, v in pools.items()})

def fmt(q, text=None):
    return {"text": text or q["text"], "answers": [{"label": a[0], "aliases": [x for x in dict.fromkeys(a[1:]) if norm(x) != norm(a[0])]} for a in q["answers"]]}

problems, out = [], []
for i, d in enumerate(days_json):
    prompts = []
    for q in plan[i]:
        e = validate(q, min_answers=5)
        if e: problems.append((d["quiz_date"], q["text"], e))
        prompts.append(fmt(q, rephrase(q["text"], rng)))
    out.append({"quiz_date": d["quiz_date"], "prompts": prompts})
print("problems", problems)
texts = [p["text"] for d in out for p in d["prompts"]]
print("dups", [t for t in set(texts) if texts.count(t) > 1])
json.dump(out, open("quizzes_2026-12-v4.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# ---------- 예비 문제 ----------
CATNAME = {"G": "그룹", "A": "아티스트 곡", "T": "제목·노래 상식", "Y": "연도별 노래", "M": "멤버 신상"}
reserve = []
left_all = [(c, q) for c in "MGATY" for q in pools[c]]
rng.shuffle(left_all)
per = {c: 0 for c in "GATYM"}
# 카테고리 고르게
left_all.sort(key=lambda cq: per.__setitem__(cq[0], per[cq[0]] + 1) or per[cq[0]])
for c, q in left_all:
    if len(reserve) >= RESERVE_N - 11: break
    reserve.append({"category": CATNAME[c], **fmt(q)})
reserve.append({"category": "멤버 신상", "note": "형제 정보 — 사용 전 재확인 권장", **fmt(X.SM_BRO)})
from members import P
COED = P("Name a co-ed K-pop group (male and female members)",
    ["KARD", "카드"], ["Cool", "쿨"], ["Koyote", "코요태"], ["Roo'Ra", "룰라", "Roora"], ["Sharp", "샵"], ["Clazziquai", "클래지콰이"],
    ["AKMU", "악뮤", "Akdong Musician"], ["Urban Zakapa", "어반자카파"], ["8eight", "에이트"], ["Triple H", "트리플H"], ["Trouble Maker", "트러블메이커"])
reserve.append({"category": "그룹", **fmt(COED)})
for q in rng.sample([m for m in MEMBERS if len(m["answers"]) >= 5], 10):
    reserve.append({"category": "멤버 목록", **fmt(q)})
for r in reserve:
    e = validate({"answers": [[a["label"], *a["aliases"]] for a in r["answers"]]}, 5)
    if e: print("reserve problem", r["text"], e)
print("reserve", len(reserve), {k: sum(1 for r in reserve if r["category"] == k) for k in set(r["category"] for r in reserve)})
json.dump(reserve, open("reserve.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
