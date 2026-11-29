# 2027년 1월 퀴즈: 새 문제 우선, 모자라면 4주 이상 지난 12월 문제 재사용. 예비 문제는 건드리지 않음.
import json, re, random, datetime, collections, contextlib, io
with contextlib.redirect_stdout(io.StringIO()):
    import build_v4 as B          # 12월 문제 풀·규칙·문장 섞기 재사용 (파일은 다시 쓰지만 결과는 같음)
from build_v4 import POOL, CAT, sub, rephrase, norm, validate, fmt
import v3_questions as V
from v3_questions import PEOPLE
import profiles_extra as X
from songs import S as SONGS
from artists import ARTIST
from members import MEMBERS, P
from members2 import MEMBERS2
import trivia as T

START = datetime.date(2027, 1, 1)
DAYS = 31

# ---------- 새 문제 ----------
NEW = []
def add(cat, q): CAT[id(q)] = cat; NEW.append(q); return q

# 1) 출생연도 × 보이/걸그룹
BOYG = set(X.BOY); GIRLG = set(X.GIRL)
for yrs, lab in [({1992, 1993}, "1992 or 1993"), ({1994}, "1994"), ({1995}, "1995"), ({1996}, "1996"), ({1997}, "1997"),
                 ({1998}, "1998"), ({1999}, "1999"), ({2000}, "2000"), ({2001}, "2001"), ({2002}, "2002"), ({2003, 2004}, "2003 or 2004")]:
    for gs, word in ((X.BOY, "boy group"), (X.GIRL, "girl group")):
        ppl = [p for p in PEOPLE if p[3] in yrs and p[2] in gs]
        if len(ppl) >= 5:
            add("M", X.people_q(f"Name a {word} member born in {lab} ({X.gl(gs)})", ppl))
# 2) 계절 생일
SEASONS = [("spring (March–May)", {3, 4, 5}), ("summer (June–August)", {6, 7, 8}), ("autumn (September–November)", {9, 10, 11}), ("winter (December–February)", {12, 1, 2})]
for name, ms in SEASONS:
    ppl = [p for p in X.CORE if X.MONTH[p[0]] in ms]
    add("M", X.people_q(f"Name a K-pop idol with a birthday in {name} ({X.gl(X.BOY + X.GIRL)})", ppl))
# 3) 본명 (기존 은행 중 12월에 안 쓴 것)
for q in T.REAL_NAME: add("M", q)
# 4) 멤버 목록 (하루 최대 1개)
for q in MEMBERS + MEMBERS2:
    if len(q["answers"]) >= 5: add("L", q)
# 5) 연도 구간 히트곡
def song_q(title, pred):
    ans, seen = [], set()
    for t, a, y, k, al in SONGS:
        if pred(y, k) and norm(t) not in seen: seen.add(norm(t)); ans.append([t, *al])
    return P(title, *ans)
for a, b in [(2008, 2010), (2011, 2013), (2014, 2016), (2017, 2019), (2020, 2022), (2023, 2024)]:
    add("Y", song_q(f"Name a K-pop hit released between {a} and {b}", lambda y, k, a=a, b=b: a <= y <= b))
for a, b, kind, word in [(2008, 2012, "g", "girl group"), (2008, 2014, "b", "boy group"), (2016, 2018, "b", "boy group"), (2019, 2021, "b", "boy group")]:
    q = song_q(f"Name a {word} hit released between {a} and {b}", lambda y, k, a=a, b=b, kind=kind: a <= y <= b and k == kind)
    if len(q["answers"]) >= 8: add("Y", q)
# 6) 제목 단어 (곡 목록 + 아티스트 곡 목록 전체에서)
TITLES = {}
for t, a, y, k, al in SONGS: TITLES.setdefault(norm(t), [t, *al])
for q in ARTIST + T.TRACKS:
    for ans in q["answers"]: TITLES.setdefault(norm(ans[0]), list(ans))
USED_WORDS = {"love", "boy", "girl", "you", "me", "i", "night", "baby", "crazy", "heart", "super", "bad", "hot", "fire", "dance", "day"}
WORDS = ["rain", "moon", "sun", "light", "dream", "run", "up", "go", "sweet", "magic", "kiss", "star", "summer", "party", "time",
         "life", "world", "lady", "boom", "money", "secret", "one", "red", "good", "back", "wings", "bomb", "candy", "flower"]
def words(t): return set(re.findall(r"[a-z]+", t.lower().replace("'", "")))
for w in WORDS:
    hits = [v for v in TITLES.values() if w in words(v[0])]
    if len(hits) >= 6 and w not in USED_WORDS:
        add("T", P(f"Name a K-pop song with the word '{w.capitalize()}' in its title", *hits))

# 7) 첫 글자 문제: 그룹 / 곡 제목 / 멤버
GROUPS = {}
for q in V.GROUP + T.AGENCY + T.NAMES:
    if "group" in q["text"].lower():
        for a in q["answers"]: GROUPS.setdefault(norm(a[0]), list(a))
def first(label):
    m = re.search(r"[A-Za-z0-9]", label); return m.group(0).upper() if m else ""
for L in "ABCDEFGHIKLMNOPRSTVW":
    gs = [v for v in GROUPS.values() if first(v[0]) == L]
    keys = {norm(v[0]) for v in gs}
    gs = [[v[0]] + [x for x in v[1:] if norm(x) not in keys or norm(x) == norm(v[0])] for v in gs]
    if len(gs) >= 7: add("G", P(f"Name a K-pop group whose name starts with the letter {L}", *gs))
    ts = [v for v in TITLES.values() if first(v[0]) == L]
    if len(ts) >= 12: add("T", P(f"Name a K-pop song whose title starts with the letter {L}", *ts))
for L in "ABCDHJKMSTWY":
    ppl = [p for p in PEOPLE if first(p[0]) == L and p[0] in X.MONTH]
    if len(ppl) >= 5:
        gs = list(dict.fromkeys(p[2] for p in ppl))
        add("M", X.people_q(f"Name a member of {X.gl(gs)} whose stage name starts with {L}", ppl))

print("new", collections.Counter(CAT[id(q)] for q in NEW))

# ---------- 12월 사용 기록 (정답 라벨 묶음으로 대조) ----------
def sig(q): return frozenset(norm(a[0]) for a in q["answers"])
dec = json.load(open("quizzes_2026-12-v4.json"))
dec_used = {}
for d in dec:
    for p in d["prompts"]:
        dec_used[frozenset(norm(a["label"]) for a in p["answers"])] = datetime.date.fromisoformat(d["quiz_date"])
reserve_sigs = {frozenset(norm(a["label"]) for a in r["answers"]) for r in json.load(open("reserve.json"))}
new_sigs = set()
ALL = []
for q in NEW + POOL:
    s = sig(q)
    if s in reserve_sigs or s in new_sigs: continue
    new_sigs.add(s); ALL.append(q)

# ---------- 7번 곡 (oEmbed로 존재·퍼가기 확인) ----------
SONGS_JAN = [
    ("xEeFrLSkMm8", "Spring Day", ["봄날"], "2017 · boy group"), ("pBuZEGYXA6E", "IDOL", ["아이돌"], "2018 · boy group"),
    ("dyRsYk0LyA8", "Lovesick Girls", ["러브식 걸즈"], "2020 · girl group"), ("bwmSjveL3Lc", "BOOMBAYAH", ["붐바야"], "2016 · girl group"),
    ("c7rCyll5AeY", "CHEER UP", ["치어업", "Cheer Up"], "2016 · girl group"), ("V2hlQkVJZhE", "LIKEY", ["라이키"], "2017 · girl group"),
    ("3ymwOvzhwHs", "Feel Special", ["필스페셜"], "2019 · girl group"), ("J_CFBjAyPWE", "Bad Boy", ["배드보이"], "2018 · girl group"),
    ("pSudEWBAYRE", "Love Shot", ["러브샷"], "2018 · boy group"), ("--FmExEAsM8", "ELEVEN", ["일레븐"], "2021 · girl group"),
    ("js1CtxSY38I", "Attention", ["어텐션"], "2022 · girl group"), ("pSUydWEqKwE", "Ditto", ["디토"], "2022 · girl group"),
    ("ZeerrnuLi5E", "Black Mamba", ["블랙맘바"], "2020 · girl group"), ("WPdWvnAAurg", "Savage", ["새비지"], "2021 · girl group"),
    ("zndvqTc4P9I", "ICY", ["아이씨"], "2019 · girl group"), ("OvioeS1ZZ7o", "MANIAC", ["매니악"], "2022 · boy group"),
    ("4vbDFu0PUew", "FEARLESS", ["피어리스"], "2022 · girl group"), ("Jh4QFaPmdss", "TOMBOY", ["톰보이"], "2022 · girl group"),
    ("-GQg25oP0S4", "Super", ["손오공", "Son Goku"], "2023 · boy group"), ("ASO_zypdnsQ", "Gentleman", ["젠틀맨"], "2013 · solo"),
    ("2ips2mM7Zqw", "BANG BANG BANG", ["뱅뱅뱅"], "2015 · boy group"), ("wq7ftOZBy0E", "I Got a Boy", ["아이 갓 어 보이"], "2013 · girl group"),
    ("j7_lSP8Vc3o", "I Am the Best", ["내가 제일 잘 나가"], "2011 · girl group"), ("jeqdYqsrsA0", "Good Day", ["좋은 날"], "2010 · solo"),
    ("QU9c0053UAU", "Seven", ["세븐"], "2023 · solo"), ("YudHcBIxlYw", "FLOWER", ["꽃"], "2023 · solo"),
    ("dNCWe_6HAM8", "MONEY", ["머니"], "2021 · solo"), ("Qc7_zRjH808", "Cupid", ["큐피드"], "2023 · girl group"),
    ("roughtzsCDI", "Ring Ding Dong", ["링딩동"], "2009 · boy group"), ("yWfsla_Uh80", "Call Me Baby", ["콜미베이비"], "2015 · boy group"),
    ("pG6iaOMV46I", "Kitsch", ["키치"], "2023 · girl group"),
]
assert len(SONGS_JAN) == DAYS

# ---------- 스케줄 ----------
B.CAT.update(CAT)
def sub2(q):
    t = q["text"]
    for k in ("starts with the letter", "stage name starts with", "released between", "member born in", "with the word"):
        if k in t: return k
    return None
def phr(t, rng):
    if re.match(r"^Name a (boy|girl) group member born in \d", t): return t
    return rephrase(t, rng)
def ok(q, day, sn, date):
    if sub2(q) and any(sub2(x) == sub2(q) for x in day): return False
    used = dec_used.get(sig(q))
    if used and (date - used).days < 28: return False
    c = CAT[id(q)]
    cats = [CAT[id(x)] for x in day]
    if c == "L" and ("L" in cats or cats.count("M") >= 2): return False
    if c == "M" and cats.count("M") + cats.count("L") >= 2: return False
    CAT_backup = CAT[id(q)]
    if c == "L": CAT[id(q)] = "M"    # 기존 규칙(멤버 2개 이하)과 같이 검사
    good = B.ok(q, [x for x in day], sn)
    CAT[id(q)] = CAT_backup
    return good

SHAPES = ["GTYALM", "GTYAMM", "GTYALA", "GGTYLM", "GTTYLM", "GTYAML", "GTAALM", "GTYAAM"]
rng = random.Random(20270101)
for attempt in range(3000):
    pools = collections.defaultdict(list)
    for q in ALL: pools[CAT[id(q)]].append(q)
    for c in pools:
        rng.shuffle(pools[c])
        pools[c].sort(key=lambda q: sig(q) in dec_used)     # 새 문제 먼저
    plan, good = [], True
    for i in range(DAYS):
        date = START + datetime.timedelta(days=i)
        sn = {norm(SONGS_JAN[i][1])} | {norm(a) for a in SONGS_JAN[i][2]}
        day = []
        shape = list(rng.choice(SHAPES))
        for c in sorted(shape, key=lambda c: "LMTYAG".index(c)):
            got = None
            for q in pools[c]:
                if ok(q, day, sn, date): got = q; break
            if not got: good = False; break
            pools[c].remove(got); day.append(got)
        if not good: break
        rng.shuffle(day); plan.append(day)
    if good: break
else:
    raise SystemExit("schedule failed")

out, problems, reused = [], [], 0
for i, day in enumerate(plan):
    date = (START + datetime.timedelta(days=i)).isoformat()
    prompts = []
    for q in day:
        e = validate(q, 5)
        if e: problems.append((date, q["text"], e))
        if sig(q) in dec_used: reused += 1
        prompts.append(fmt(q, phr(q["text"], rng)))
    vid, title, al, hint = SONGS_JAN[i]
    prompts.append({"text": f"Name this song ({hint})", "kind": "audio", "youtube_id": vid, "start_sec": 30, "clip_sec": 2,
                    "answers": [{"label": title, "aliases": al}]})
    out.append({"quiz_date": date, "title": f"Daily K-pop Quiz #{33 + i}", "published": True, "prompts": prompts})
print("attempt", attempt, "problems", problems, "reused from Dec", reused, "of", DAYS * 6)
texts = [p["text"] for d in out for p in d["prompts"]]
print("dups", [t for t in set(texts) if texts.count(t) > 1])
json.dump(out, open("quizzes_2027-01.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

sql = open("quizzes_2026-12.sql").read()
body = sql[sql.index("do $$"):]
a = body.index("$quiz$") + 6; b = body.index("$quiz$", a)
body = body[:a] + json.dumps(out, ensure_ascii=False) + body[b:]
open("quizzes_2027-01.sql", "w").write("""-- =========================================================
-- 2027-01-01 ~ 2027-01-31 데일리 퀴즈 등록 (31일, 하루 7문제)
-- · 이미 누군가 플레이한 날짜는 건너뜁니다(기록 보호).
-- · 7번 음원 시작 시간(start_sec=30)은 추정치입니다 → /admin 미리듣기로 확인하세요.
-- =========================================================
""" + body)
