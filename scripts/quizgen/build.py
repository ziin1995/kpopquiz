import json, re, unicodedata, datetime, itertools, random
from members import MEMBERS, P
from members2 import MEMBERS2
import trivia as T
from trivia2 import TRIVIA2, EXTRA_COMBOS

# ---------- 실명 확신이 낮은 그룹: 별칭을 한글 활동명까지만 남김 ----------
STRIP_REAL = {
    "Name a member of Teen Top or B1A4", "Name a member of EXID or 4minute", "Name a past or present member of AOA",
    "Name a member of Lovelyz", "Name a member of WJSN (Cosmic Girls)", "Name a past or present member of CLC",
    "Name a member of SF9", "Name a past or present member of PENTAGON", "Name a member of ONEUS", "Name a member of CRAVITY",
    "Name a member of P1Harmony", "Name a member of Weki Meki", "Name a member of Xdinary Heroes",
    "Name a past or present member of Purple Kiss or ONEWE", "Name a past or present member of Rainbow",
    "Name a past or present member of T-ara", "Name a past or present member of After School", "Name a member of B.A.P or Block B",
    "Name a past or present member of THE BOYZ", "Name a member of Hearts2Hearts", "Name a member of CORTIS or ALLDAY PROJECT",
    "Name a member of ILLIT or KiiiKiiii",
}
def strip(q):
    if q["text"] in STRIP_REAL:
        q["answers"] = [a[:2] for a in q["answers"]]
    return q

for _q in MEMBERS + MEMBERS2: strip(_q)

# ---------- 조합 문제 (같은 소속사 그룹 묶기) ----------
def find(pool, text):
    for q in pool:
        if q["text"] == text: return q
    raise KeyError(text)
ALLM = MEMBERS + MEMBERS2
def combo(text, *srcs):
    ans = []
    seen = set()
    for s in srcs:
        for a in find(ALLM, s)["answers"]:
            if a[0] in seen: continue   # 같은 사람(예: Winwin) 중복 제거
            seen.add(a[0]); ans.append(list(a))
    return {"text": text, "answers": ans}
COMBOS = [
    combo("Name a member of a JYP group: Stray Kids or ITZY", "Name a past or present member of Stray Kids", "Name a member of ITZY"),
    combo("Name a member of a HYBE group: ENHYPEN or TXT", "Name a member of ENHYPEN", "Name a member of TOMORROW X TOGETHER (TXT)"),
    combo("Name a member of SHINee or TVXQ", "Name a past or present member of SHINee", "Name a past or present member of TVXQ"),
    combo("Name a member of NewJeans or LE SSERAFIM", "Name a member of NewJeans", "Name a past or present member of LE SSERAFIM"),
    combo("Name a member of GOT7 or 2PM", "Name a past or present member of GOT7", "Name a past or present member of 2PM"),
    combo("Name a member of WINNER or iKON", "Name a past or present member of WINNER", "Name a past or present member of iKON"),
    combo("Name a member of ATEEZ or ZEROBASEONE", "Name a member of ATEEZ", "Name a member of ZEROBASEONE"),
    combo("Name a member of BOYNEXTDOOR or TWS", "Name a member of BOYNEXTDOOR", "Name a member of TWS"),
    combo("Name a member of KARA or Wonder Girls", "Name a past or present member of KARA", "Name a past or present member of Wonder Girls"),
    combo("Name a member of Apink or GFRIEND", "Name a past or present member of Apink", "Name a member of GFRIEND"),
] + [combo(t, *srcs) for t, *srcs in EXTRA_COMBOS]

# ---------- 7번 음원 (oEmbed로 존재·퍼가기 확인 완료) ----------
SONGS = [
    ("9bZkp7q19f0","Gangnam Style",["강남스타일"],"2012 · solo","PSY"),
    ("IHNzOHi8sJs","DDU-DU DDU-DU",["뚜두뚜두","DDU DU DDU DU","Ddududdudu"],"2018 · girl group","BLACKPINK"),
    ("XsX3ATc3FbA","Boy With Luv",["작은 것들을 위한 시","Boy With Love"],"2019 · boy group","BTS"),
    ("ePpPVE-GGJw","TT",["티티"],"2016 · girl group","TWICE"),
    ("11cta61wi0g","Hype Boy",["하입보이"],"2022 · girl group","NewJeans"),
    ("I3dezFzsNss","Growl",["으르렁"],"2013 · boy group","EXO"),
    ("Y8JFxS1HlDo","LOVE DIVE",["러브다이브"],"2022 · girl group","IVE"),
    ("AAbokV76tkU","FANTASTIC BABY",["판타스틱 베이비"],"2012 · boy group","BIGBANG"),
    ("4TWR90KJl84","Next Level",["넥스트 레벨"],"2021 · girl group","aespa"),
    ("TQTlCHxyuu8","God's Menu",["신메뉴","神메뉴","Gods Menu"],"2020 · boy group","Stray Kids"),
    ("U7mPqycQ0tQ","Gee",["지"],"2009 · girl group","Girls' Generation"),
    ("MBdVXkSdhwU","DNA",["디엔에이"],"2017 · boy group","BTS"),
    ("pyf8cbqyfPs","ANTIFRAGILE",["안티프래자일"],"2022 · girl group","LE SSERAFIM"),
    ("x6QA3m58DQw","Sorry, Sorry",["쏘리 쏘리","Sorry Sorry"],"2009 · boy group","Super Junior"),
    ("ekr2nIex040","APT.",["아파트","APT"],"2024 · duet","ROSÉ & Bruno Mars"),
    ("uR8Mrt1IpXg","Psycho",["싸이코"],"2019 · girl group","Red Velvet"),
    ("J-wFp43XOrA","VERY NICE",["아주 NICE","아주 나이스","Very Nice"],"2016 · boy group","SEVENTEEN"),
    ("ioNng23DkIM","How You Like That",["하우 유 라이크 댓"],"2020 · girl group","BLACKPINK"),
    ("pNfTK39k55U","DALLA DALLA",["달라달라"],"2019 · girl group","ITZY"),
    ("WMweEpGlu_U","Butter",["버터"],"2021 · boy group","BTS"),
    ("7HDeem-JaSY","Queencard",["퀸카"],"2023 · girl group","(G)I-DLE"),
    ("kOHB85vDuow","FANCY",["팬시"],"2019 · girl group","TWICE"),
    ("WyiIGEHQP8o","Red Flavor",["빨간 맛","빨간맛"],"2017 · girl group","Red Velvet"),
    ("Vk5-c_v4gMU","Magnetic",["마그네틱"],"2024 · girl group","ILLIT"),
    ("7C2z4GqqS5E","FAKE LOVE",["페이크 러브"],"2018 · boy group","BTS"),
    ("phuiiNCxRMg","Supernova",["슈퍼노바"],"2024 · girl group","aespa"),
    ("F0B7HDiY-10","After LIKE",["애프터 라이크"],"2022 · girl group","IVE"),
    ("gQlMMD8auMs","Pink Venom",["핑크 베놈"],"2022 · girl group","BLACKPINK"),
    ("ArmDp-zijuc","Super Shy",["슈퍼 샤이"],"2023 · girl group","NewJeans"),
    ("fE2h3lGlOsk","WANNABE",["워너비"],"2020 · girl group","ITZY"),
    ("i0p1bmr0EmE","What is Love?",["왓 이즈 러브","What is Love"],"2018 · girl group","TWICE"),
    ("2S24-y0Ij3Y","Kill This Love",["킬 디스 러브"],"2019 · girl group","BLACKPINK"),
]
START_SEC = 30  # 추정치. /admin 미리듣기로 조정 필요

def norm(s):
    s = unicodedata.normalize("NFC", s).lower()
    return re.sub(r"[^\w]|_", "", s)

def validate(q, min_answers=5):
    errs = []
    if len(q["answers"]) < min_answers: errs.append(f"answers {len(q['answers'])} < {min_answers}")
    seen = {}
    for a in q["answers"]:
        for x in dict.fromkeys(norm(v) for v in a):
            if not x: continue
            if x in seen and seen[x] != a[0]: errs.append(f"collision '{x}': {seen[x]} / {a[0]}")
            seen[x] = a[0]
    labels = [norm(a[0]) for a in q["answers"]]
    if len(labels) != len(set(labels)): errs.append("duplicate label")
    return errs

# ---------- 풀 ----------
members_main = [strip(q) for q in MEMBERS]
members_more = [strip(q) for q in MEMBERS2]
trivia_a = T.LEADER + T.MAKNAE + T.FANDOM + T.DEBUT_SONG + T.REAL_NAME + T.BIRTH + T.NEWS + T.FIRST_LETTER + T.NATION
trivia_b = T.AGENCY + T.UNITS + T.CHARTS + T.NAMES + TRIVIA2[6:8] + TRIVIA2[10:]
trivia_a = trivia_a + TRIVIA2[:6] + TRIVIA2[8:10]
tracks = T.TRACKS

pools = {
    "easy": members_more[:4] + members_main[:20],        # 대형 그룹 멤버
    "trivia": trivia_a,
    "mid": members_main[20:] + COMBOS,
    "group": trivia_b,
    "tracks": tracks,
    "hard": members_more[4:],
}
total = sum(len(v) for v in pools.values())
print("pool sizes", {k: len(v) for k, v in pools.items()}, "total", total)

def family(q):
    t = q["text"]
    for key, fam in [("leader","leader"),("youngest","maknae"),("fandom","fandom"),("debut song","debut"),("real name","realname"),
                     ("born in","birth"),("title track","tracks"),(" single","tracks"),(" song","tracks"),("debuted under","agency"),
                     ("unit","units"),("discharged","news"),("starts with","letter"),("Thai","nation"),("Japanese","nation"),
                     ("born outside","nation"),("China","nation"),("color","names"),("digit","names"),("'Boys'","names")]:
        if key in t: return fam
    return "member"

level = {}
for k, v in pools.items():
    for q in v: level[id(q)] = {"easy": 1, "hard": 3}.get(k, 2)
allq = [q for v in pools.values() for q in v]
def labels(q): return {norm(a[0]) for a in q["answers"]}

start = datetime.date(2026, 11, 30)
days = (datetime.date(2026, 12, 31) - start).days + 1
rng = random.Random(20261130)
for attempt in range(5000):
    remaining = allq[:]; rng.shuffle(remaining)
    # 쉬운 멤버 문제를 앞쪽 날짜로 조금 당김
    remaining.sort(key=lambda q: (level[id(q)] != 1) * rng.random())
    quizzes = []; ok = True
    for d in range(days):
        day = []
        for q in list(remaining):
            fam = family(q)
            fams = [family(x) for x in day]
            if fam == "member" and fams.count("member") >= 4: continue
            if fam != "member" and fam in fams: continue
            if any(len(labels(q) & labels(x)) >= 2 for x in day): continue
            if level[id(q)] == 1 and any(level[id(x)] == 1 for x in day): continue
            day.append(q); remaining.remove(q)
            if len(day) == 6: break
        if len(day) < 6: ok = False; break
        day.sort(key=lambda q: level[id(q)])
        quizzes.append(day)
    if ok: break
else:
    raise SystemExit("schedule failed")
print("scheduled on attempt", attempt)
pools = {}
# 남는 문제가 있으면 알림
left = {k: len(v) for k, v in pools.items() if v}
print("left over", left)

# ---------- 곡 배치: 같은 날 다른 문제의 정답과 겹치지 않게 ----------
songs = SONGS[:days]
def conflicts(day_qs, song):
    names = {norm(song[1])} | {norm(a) for a in song[2]}
    for q in day_qs:
        for a in q["answers"]:
            if any(norm(v) in names for v in a): return True
    return False
order = list(range(days))
for i in range(days):
    if conflicts(quizzes[i], songs[order[i]]):
        for j in range(days):
            if j != i and not conflicts(quizzes[i], songs[order[j]]) and not conflicts(quizzes[j], songs[order[i]]):
                order[i], order[j] = order[j], order[i]; break
        else:
            raise SystemExit(f"cannot place song for day {i}")

out = []
problems = []
for i, qs in enumerate(quizzes):
    date = (start + datetime.timedelta(days=i)).isoformat()
    vid, title, aliases, hint, artist = songs[order[i]]
    prompts = []
    for q in qs:
        e = validate(q)
        if e: problems.append((date, q["text"], e))
        prompts.append({"text": q["text"], "answers": [{"label": a[0], "aliases": list(dict.fromkeys(a[1:]))} for a in q["answers"]]})
    prompts.append({"text": f"Name this song ({hint})", "kind": "audio", "youtube_id": vid, "start_sec": START_SEC, "clip_sec": 2,
                    "answers": [{"label": title, "aliases": aliases}], "_artist": artist})
    out.append({"quiz_date": date, "title": f"Daily K-pop Quiz #{i+1}", "published": True, "prompts": prompts})

# 날짜 간 같은 문제 중복 검사
texts = [p["text"] for qz in out for p in qz["prompts"] if p.get("kind") != "audio"]
dups = [t for t in set(texts) if texts.count(t) > 1]

print("days", len(out), "text questions", len(texts), "dups", dups)
print("problems", len(problems))
for p in problems: print(" ", p)
json.dump(out, open("quizzes_2026-12.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
