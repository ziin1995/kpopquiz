# 멤버 신상 추가 문제 (생일 월, 2007년생 이후, 형제, 짧은 활동명, 해외 출생)
from members import P
from v3_questions import PEOPLE

# 생일 월 (활동명 → 월)
MONTH = dict(x.split(":") for x in """
RM:9 Jin:12 Suga:3 j-hope:2 Jimin:10 V:12 Jungkook:9
Jisoo:1 Jennie:1 Rosé:2 Lisa:3
Nayeon:9 Jeongyeon:11 Momo:11 Sana:12 Jihyo:2 Mina:3 Dahyun:5 Chaeyoung:4 Tzuyu:6
Irene:3 Seulgi:2 Wendy:2 Joy:9 Yeri:3
Xiumin:3 Suho:5 Lay:10 Baekhyun:5 Chen:9 Chanyeol:11 D.O.:1 Kai:1 Sehun:4
Bang_Chan:10 Lee_Know:10 Changbin:8 Hyunjin:3 Han:9 Felix:9 Seungmin:9 I.N:2
Yeji:5 Lia:7 Ryujin:4 Chaeryeong:6 Yuna:12
Karina:4 Giselle:10 Winter:1 Ningning:10
Gaeul:9 Yujin:9 Rei:2 Wonyoung:8 Liz:11 Leeseo:2
Minji:5 Hanni:10 Danielle:4 Haerin:5 Hyein:4
Sakura:3 Kim_Chaewon:8 Huh_Yunjin:10 Kazuha:8 Hong_Eunchae:11
Heeseung:10 Jay:4 Jake:11 Sunghoon:12 Sunoo:6 Jungwon:2 Ni-ki:12
Yeonjun:9 Soobin:12 Beomgyu:3 Taehyun:2 Hueningkai:8
S.Coups:8 Jeonghan:10 Joshua:12 Jun:6 Hoshi:6 Wonwoo:7 Woozi:11 DK:2 Mingyu:4 The8:11 Seungkwan:1 Vernon:2 Dino:2
G-Dragon:8 Taeyang:5 T.O.P:11 Daesung:4
Taeyeon:3 Sunny:5 Tiffany:8 Hyoyeon:9 Yuri:12 Sooyoung:2 Yoona:5 Seohyun:6 Jessica:4
Onew:12 Jonghyun:4 Key:9 Minho:12 Taemin:7
Hongjoong:11 Seonghwa:4 Yunho:3 Yeosang:6 San:7 Mingi:8 Wooyoung:11 Jongho:10
Miyeon:1 Minnie:10 Soyeon:8 Yuqi:9 Shuhua:1
""".split())
MONTH = {k.replace("_", " "): int(v) for k, v in MONTH.items()}
BOY = ["BTS", "EXO", "SEVENTEEN", "Stray Kids", "TXT", "ENHYPEN", "ATEEZ", "BIGBANG", "SHINee"]
GIRL = ["BLACKPINK", "TWICE", "Red Velvet", "ITZY", "aespa", "IVE", "NewJeans", "LE SSERAFIM", "Girls' Generation", "(G)I-DLE"]
MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
CORE = [p for p in PEOPLE if p[0] in MONTH]   # 전 멤버(Kris 등)는 생일 문제에서 제외

def people_q(text, ppl):
    seen, ans = set(), []
    for label, al, g, y in ppl:
        if label not in seen: seen.add(label); ans.append([label, *al])
    return P(text, *ans)

def gl(gs): return ", ".join(gs[:-1]) + " or " + gs[-1]
MONTHS = []
for m in range(1, 13):
    for gs, word in ((BOY, "boy group"), (GIRL, "girl group")):
        ppl = [p for p in CORE if MONTH[p[0]] == m and p[2] in gs]
        if len(ppl) >= 5:
            MONTHS.append(people_q(f"Name a {word} member born in {MN[m-1]} ({gl(gs)})", ppl))

YOUNG = P("Name a K-pop idol born in 2007 or later (IVE, NewJeans, ILLIT, BABYMONSTER, TWS or NCT WISH)",
    ["Leeseo", "이서", "Lee Hyunseo"], ["Hyein", "혜인", "Lee Hyein"], ["Wonhee", "원희"], ["Iroha", "이로하"],
    ["Ahyeon", "아현"], ["Rami", "라미"], ["Rora", "로라"], ["Chiquita", "치키타"], ["Kyungmin", "경민"], ["Ryo", "료"], ["Sakuya", "사쿠야"])
BTS_BRO = P("Name a BTS member who has a brother",
    ["Jin", "진", "Kim Seokjin"], ["Suga", "슈가", "Min Yoongi"], ["Jimin", "지민", "Park Jimin"], ["V", "뷔", "Kim Taehyung"], ["Jungkook", "정국", "Jeon Jungkook"])
SHORT = people_q("Name a member of BTS, EXO, Red Velvet, Stray Kids, ITZY, IVE, ENHYPEN, SEVENTEEN, BIGBANG, SHINee or ATEEZ whose stage name has three letters or fewer",
    [p for p in PEOPLE if len("".join(ch for ch in p[0] if ch.isalnum())) <= 3])
ABROAD = P("Name a K-pop idol born in the US, Canada, Australia or New Zealand",
    ["Rosé", "로제", "Rose"], ["Felix", "필릭스"], ["Hanni", "하니"], ["Danielle", "다니엘"], ["Mina", "미나"], ["Joshua", "조슈아"],
    ["Vernon", "버논"], ["Tiffany", "티파니"], ["Jessica", "제시카"], ["Mark", "마크", "Mark Lee"], ["Hueningkai", "휴닝카이"],
    ["Huh Yunjin", "허윤진", "Yunjin"], ["Johnny", "쟈니"], ["Lily", "릴리"], ["Krystal", "크리스탈"], ["Amber", "엠버"], ["Jay", "제이", "Park Jongseong"], ["Nichkhun", "닉쿤"])
NEW_PROFILE = MONTHS + [YOUNG, BTS_BRO, SHORT, ABROAD]

# 예비용: 형제 정보는 출처 재확인 후 쓰도록 예비로만 보냄
SM_BRO = P("Name a member of an SM group who has a brother",
    ["Taeyeon", "태연"], ["Minho", "민호"], ["Taemin", "태민"], ["Sehun", "세훈"], ["Baekhyun", "백현"], ["D.O.", "디오", "Do Kyungsoo"],
    ["Suho", "수호"], ["Tiffany", "티파니"], ["Mark", "마크"], ["Doyoung", "도영"])

for a in SHORT["answers"]:
    if a[0] == "Rei": a[:] = [x for x in a if x != "레이"]
