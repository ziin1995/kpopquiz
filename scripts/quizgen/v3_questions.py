# v3: 6문제 전부 '정답 여러 개' (답변 % 분포가 재미의 핵심)
import re
from members import P
from songs import S as SONGS
from build_util import norm

# ---------------- 멤버 신상: 출생연도 ----------------
# (활동명, [별칭], 그룹, 출생연도)
B = """
BTS|RM,알엠,Kim Namjoon,김남준|1994;Jin,진,Kim Seokjin,김석진|1992;Suga,슈가,Min Yoongi,민윤기|1993;j-hope,제이홉,Jung Hoseok,정호석|1994;Jimin,지민,Park Jimin,박지민|1995;V,뷔,Kim Taehyung,김태형|1995;Jungkook,정국,Jeon Jungkook,전정국|1997
BLACKPINK|Jisoo,지수,Kim Jisoo|1995;Jennie,제니,Jennie Kim|1996;Rosé,로제,Rose,Park Chaeyoung|1997;Lisa,리사,Lalisa Manobal|1997
TWICE|Nayeon,나연,Im Nayeon|1995;Jeongyeon,정연,Yoo Jeongyeon|1996;Momo,모모,Hirai Momo|1996;Sana,사나,Minatozaki Sana|1996;Jihyo,지효,Park Jihyo|1997;Mina,미나,Myoui Mina|1997;Dahyun,다현,Kim Dahyun|1998;Chaeyoung,채영,Son Chaeyoung|1999;Tzuyu,쯔위,Chou Tzuyu|1999
Red Velvet|Irene,아이린,Bae Joohyun|1991;Seulgi,슬기,Kang Seulgi|1994;Wendy,웬디,Son Seungwan|1994;Joy,조이,Park Sooyoung|1996;Yeri,예리,Kim Yerim|1999
EXO|Xiumin,시우민,Kim Minseok|1990;Suho,수호,Kim Junmyeon|1991;Lay,레이,Zhang Yixing|1991;Baekhyun,백현,Byun Baekhyun|1992;Chen,첸,Kim Jongdae|1992;Chanyeol,찬열,Park Chanyeol|1992;D.O.,디오,Do Kyungsoo,도경수|1993;Kai,카이,Kim Jongin|1994;Sehun,세훈,Oh Sehun|1994
Stray Kids|Bang Chan,방찬,Christopher Bang|1997;Lee Know,리노,Lee Minho|1998;Changbin,창빈,Seo Changbin|1999;Hyunjin,현진,Hwang Hyunjin|2000;Han,한,Han Jisung|2000;Felix,필릭스,Lee Felix|2000;Seungmin,승민,Kim Seungmin|2000;I.N,아이엔,Yang Jeongin|2001
ITZY|Yeji,예지,Hwang Yeji|2000;Lia,리아,Choi Jisu|2000;Ryujin,류진,Shin Ryujin|2001;Chaeryeong,채령,Lee Chaeryeong|2001;Yuna,유나,Shin Yuna|2003
aespa|Karina,카리나,Yu Jimin|2000;Giselle,지젤,Uchinaga Aeri|2000;Winter,윈터,Kim Minjeong|2001;Ningning,닝닝,Ning Yizhuo|2002
IVE|Gaeul,가을,Kim Gaeul|2002;Yujin,유진,An Yujin,안유진|2003;Rei,레이,Naoi Rei|2004;Wonyoung,원영,Jang Wonyoung,장원영|2004;Liz,리즈,Kim Jiwon|2004;Leeseo,이서,Lee Hyunseo|2007
NewJeans|Minji,민지,Kim Minji|2004;Hanni,하니,Hanni Pham|2004;Danielle,다니엘,Danielle Marsh|2005;Haerin,해린,Kang Haerin|2006;Hyein,혜인,Lee Hyein|2008
LE SSERAFIM|Sakura,사쿠라,Miyawaki Sakura|1998;Kim Chaewon,김채원,Chaewon|2000;Huh Yunjin,허윤진,Yunjin|2001;Kazuha,카즈하,Nakamura Kazuha|2003;Hong Eunchae,홍은채,Eunchae|2006
ENHYPEN|Heeseung,희승,Lee Heeseung|2001;Jay,제이,Park Jongseong|2002;Jake,제이크,Sim Jaeyun|2002;Sunghoon,성훈,Park Sunghoon|2002;Sunoo,선우,Kim Sunoo|2003;Jungwon,정원,Yang Jungwon|2004;Ni-ki,니키,Nishimura Riki|2005
TXT|Yeonjun,연준,Choi Yeonjun|1999;Soobin,수빈,Choi Soobin|2000;Beomgyu,범규,Choi Beomgyu|2001;Taehyun,태현,Kang Taehyun|2002;Hueningkai,휴닝카이,Huening Kai|2002
SEVENTEEN|S.Coups,에스쿱스,Choi Seungcheol|1995;Jeonghan,정한,Yoon Jeonghan|1995;Joshua,조슈아,Hong Jisoo|1995;Jun,준,Wen Junhui|1996;Hoshi,호시,Kwon Soonyoung|1996;Wonwoo,원우,Jeon Wonwoo|1996;Woozi,우지,Lee Jihoon|1996;DK,도겸,Dokyeom,Lee Seokmin|1997;Mingyu,민규,Kim Mingyu|1997;The8,디에잇,Minghao,Xu Minghao|1997;Seungkwan,승관,Boo Seungkwan|1998;Vernon,버논,Choi Hansol|1998;Dino,디노,Lee Chan|1999
BIGBANG|T.O.P,탑,Choi Seunghyun|1987;G-Dragon,지드래곤,GD,Kwon Jiyong|1988;Taeyang,태양,Dong Youngbae|1988;Daesung,대성,Kang Daesung|1989
Girls' Generation|Taeyeon,태연,Kim Taeyeon|1989;Sunny,써니,Lee Soonkyu|1989;Tiffany,티파니,Hwang Miyoung|1989;Hyoyeon,효연,Kim Hyoyeon|1989;Yuri,유리,Kwon Yuri|1989;Jessica,제시카,Jessica Jung|1989;Sooyoung,수영,Choi Sooyoung|1990;Yoona,윤아,Im Yoona|1990;Seohyun,서현,Seo Juhyun|1991
SHINee|Onew,온유,Lee Jinki|1989;Jonghyun,종현,Kim Jonghyun|1990;Key,키,Kim Kibum|1991;Minho,민호,Choi Minho|1991;Taemin,태민,Lee Taemin|1993
ATEEZ|Hongjoong,홍중,Kim Hongjoong|1998;Seonghwa,성화,Park Seonghwa|1998;Yunho,윤호,Jeong Yunho|1999;Yeosang,여상,Kang Yeosang|1999;San,산,Choi San|1999;Mingi,민기,Song Mingi|1999;Wooyoung,우영,Jung Wooyoung|1999;Jongho,종호,Choi Jongho|2000
EXO|Kris,크리스,Wu Yifan|1990;Luhan,루한,Lu Han|1990;Tao,타오,Huang Zitao|1993
Stray Kids|Woojin,우진,Kim Woojin|1997
LE SSERAFIM|Kim Garam,김가람,Garam|2005
(G)I-DLE|Soojin,수진,Seo Soojin|1998
(G)I-DLE|Miyeon,미연,Cho Miyeon|1997;Minnie,민니,Nicha Yontararak|1997;Soyeon,소연,Jeon Soyeon|1998;Yuqi,우기,Song Yuqi|1999;Shuhua,슈화,Yeh Shuhua|2000
"""
PEOPLE = []   # (label, aliases, group, year)
for line in B.strip().splitlines():
    g, rest = line.split("|", 1)
    for item in rest.split(";"):
        names, y = item.rsplit("|", 1)
        n = names.split(",")
        PEOPLE.append((n[0], n[1:], g, int(y)))

def born(years, title):
    ans, seen = [], set()
    for label, al, g, y in PEOPLE:
        if y in years and label not in seen:
            seen.add(label); ans.append([label, *al])
    return P(title, *ans)

def born_q(years, label):
    ppl = [p for p in PEOPLE if p[3] in years]
    groups = list(dict.fromkeys(p[2] for p in ppl))
    gl = ", ".join(groups[:-1]) + " or " + groups[-1] if len(groups) > 1 else groups[0]
    return born(years, f"Name a member of {gl} born in {label}")
PROFILE = [born_q({1989}, "1989"), born_q({1990, 1991}, "1990 or 1991"), born_q({1992, 1993}, "1992 or 1993")]
PROFILE += [born_q({y}, str(y)) for y in range(1994, 2003)]
PROFILE += [born_q({2003, 2004}, "2003 or 2004"), born_q({2005, 2006, 2007, 2008}, "2005 or later")]

# ---------------- 연도별 노래 ----------------
def song_q(title, pred):
    ans, seen = [], set()
    for t, a, y, k, al in SONGS:
        if pred(t, a, y, k) and norm(t) not in seen:
            seen.add(norm(t)); ans.append([t, *al])
    return P(title, *ans)

YEAR = [song_q("Name a K-pop hit released in the 1990s", lambda t, a, y, k: y < 2000),
        song_q("Name a K-pop hit released between 2000 and 2007", lambda t, a, y, k: 2000 <= y <= 2007)]
YEAR += [song_q(f"Name a K-pop hit released in {y}", lambda t, a, yy, k, y=y: yy == y) for y in range(2008, 2025)]
for y in range(2009, 2025):
    for kind, word in (("g", "girl group"), ("b", "boy group")):
        q = song_q(f"Name a {word} hit released in {y}", lambda t, a, yy, k, y=y, kind=kind: yy == y and k == kind)
        if len(q["answers"]) >= 8: YEAR.append(q)
# 연도 통합 문제와 성별 분리 문제가 같은 연도를 다루므로, 스케줄러가 같은 연도를 하루에 두 번 쓰지 않음

# ---------------- 제목 단어 (가사 대신) ----------------
def words(t): return set(re.findall(r"[a-z]+", t.lower().replace("'", "")))
WORD_Q = [
    ("love", "the word 'Love'"), ("boy", "'Boy' (or 'Boys')"), ("girl", "'Girl' (or 'Girls')"), ("baby", "the word 'Baby'"),
    ("night", "the word 'Night'"), ("you", "'You' (or 'U')"), ("me", "the word 'Me'"), ("i", "the word 'I'"),
    ("fire", "'Fire'"), ("dance", "'Dance'"), ("day", "'Day'"),
]
SYN = {"boy": {"boy", "boys"}, "girl": {"girl", "girls"}, "you": {"you", "u"}, "love": {"love", "luv", "lovey", "lovesick", "loving"},
       "fire": {"fire"}, "day": {"day"}}
TITLE = []
for w, label in WORD_Q:
    keys = SYN.get(w, {w})
    q = song_q(f"Name a K-pop hit with {label} in its title", lambda t, a, y, k, keys=keys: bool(words(t) & keys))
    if len(q["answers"]) >= 5: TITLE.append(q)
REPEAT = song_q("Name a K-pop hit whose title repeats a word (like 'Sorry, Sorry')",
                lambda t, a, y, k: any(c > 1 for c in __import__("collections").Counter(re.findall(r"[a-z]+", t.lower())).values()))
ONEWORD = song_q("Name a K-pop hit with a title of one or two characters", lambda t, a, y, k: len(norm(t)) <= 2)
FOOD = P("Name a K-pop hit named after a food or flavor",
    ["Candy", "캔디"], ["Ice Cream Cake"], ["Ice Cream"], ["Lollipop", "롤리팝"], ["Red Flavor", "빨간 맛"], ["Butter", "버터"],
    ["Bubble Gum"], ["God's Menu", "神메뉴", "신메뉴"], ["Hot Sauce", "맛"], ["Cookie", "쿠키"])
COLOR = P("Name a K-pop hit with a color in its title",
    ["Red Flavor", "빨간 맛"], ["Red", "빨개요"], ["Black Mamba"], ["Pink Venom"], ["Lilac", "라일락"], ["La Vie en Rose", "라비앙로즈"],
    ["Blue", "블루"], ["Red Light"], ["Blueming", "블루밍"], ["Purple Kiss"])
COLOR["answers"] = [a for a in COLOR["answers"] if a[0] != "Purple Kiss"]
NUMBER = P("Name a K-pop hit with a number in its title",
    ["10 Minutes", "텐미닛"], ["No.1", "No 1", "넘버원"], ["Seven", "세븐"], ["Eight", "에잇"], ["ELEVEN", "일레븐"], ["Twenty-three", "스물셋"],
    ["4 Walls"], ["24 Hours", "24시간이 모자라"], ["2 Different Tears"], ["One Shot"], ["One of a Kind"], ["1 of 1"])
QUESTION = song_q("Name a K-pop hit title that ends with '?' or '!'", lambda t, a, y, k: t.endswith(("?", "!")))
HYPHEN = song_q("Name a K-pop hit with a hyphen in its title (like 'Ah-Choo')", lambda t, a, y, k: "-" in t)
TITLE += [REPEAT, FOOD, COLOR, HYPHEN, NUMBER]
if len(QUESTION["answers"]) >= 5: TITLE.append(QUESTION)
if len(ONEWORD["answers"]) >= 6: TITLE.append(ONEWORD)
TITLE = [q for q in TITLE if len(q["answers"]) >= 5]

# ---------------- 그룹 힌트 (여러 답) ----------------
DEBUT = {
 2005: ["Super Junior|슈퍼주니어|SuJu", "SS501|더블에스501"],
 2006: ["BIGBANG|빅뱅", "Brown Eyed Girls|브라운아이드걸스|BEG"],
 2007: ["Wonder Girls|원더걸스", "Girls' Generation|소녀시대|SNSD", "KARA|카라", "FT Island|FT아일랜드"],
 2008: ["SHINee|샤이니", "2PM|투피엠", "2AM|투에이엠"],
 2009: ["2NE1|투애니원", "f(x)|에프엑스|fx", "4minute|포미닛", "BEAST|비스트|Highlight", "T-ara|티아라", "After School|애프터스쿨", "MBLAQ|엠블랙", "Secret|시크릿", "Rainbow|레인보우"],
 2010: ["miss A|미쓰에이", "SISTAR|씨스타", "CNBLUE|씨엔블루", "INFINITE|인피니트", "Teen Top|틴탑", "ZE:A|제국의아이들", "Girl's Day|걸스데이"],
 2011: ["Apink|에이핑크", "B1A4|비원에이포", "Block B|블락비", "Boyfriend|보이프렌드", "Dal Shabet|달샤벳"],
 2012: ["EXO|엑소", "B.A.P|비에이피|BAP", "VIXX|빅스", "AOA|에이오에이", "EXID|이엑스아이디", "BTOB|비투비", "Crayon Pop|크레용팝"],
 2014: ["Red Velvet|레드벨벳", "MAMAMOO|마마무", "WINNER|위너", "GOT7|갓세븐", "Lovelyz|러블리즈"],
 2015: ["TWICE|트와이스", "SEVENTEEN|세븐틴", "GFRIEND|여자친구", "iKON|아이콘", "MONSTA X|몬스타엑스", "DAY6|데이식스", "Oh My Girl|오마이걸", "CLC|씨엘씨", "April|에이프릴"],
 2016: ["BLACKPINK|블랙핑크", "NCT|엔시티|NCT U", "I.O.I|아이오아이|IOI", "ASTRO|아스트로", "WJSN|우주소녀|Cosmic Girls", "SF9|에스에프나인", "PENTAGON|펜타곤", "NCT 127|엔시티 127", "NCT DREAM|엔시티 드림"],
 2017: ["Wanna One|워너원", "Dreamcatcher|드림캐쳐", "Weki Meki|위키미키", "THE BOYZ|더보이즈", "Golden Child|골든차일드", "KARD|카드", "PRISTIN|프리스틴"],
 2018: ["Stray Kids|스트레이 키즈|SKZ", "(G)I-DLE|여자아이들|i-dle|아이들", "IZ*ONE|아이즈원|IZONE", "ATEEZ|에이티즈", "fromis_9|프로미스나인|fromis 9", "LOONA|이달의 소녀", "NATURE|네이처"],
 2019: ["ITZY|있지", "TXT|투모로우바이투게더|TOMORROW X TOGETHER|투바투", "EVERGLOW|에버글로우", "CIX|씨아이엑스", "X1|엑스원", "AB6IX|에이비식스", "ONEUS|원어스"],
 2020: ["aespa|에스파", "TREASURE|트레저", "ENHYPEN|엔하이픈", "Weeekly|위클리", "STAYC|스테이씨", "CRAVITY|크래비티", "P1Harmony|피원하모니"],
 2021: ["IVE|아이브", "Purple Kiss|퍼플키스", "Billlie|빌리", "Xdinary Heroes|엑스디너리 히어로즈", "LIGHTSUM|라잇썸", "Mirae|미래소년"],
 2022: ["NewJeans|뉴진스", "LE SSERAFIM|르세라핌", "NMIXX|엔믹스", "Kep1er|케플러", "FIFTY FIFTY|피프티피프티"],
 2023: ["ZEROBASEONE|제로베이스원|ZB1", "BOYNEXTDOOR|보이넥스트도어", "RIIZE|라이즈", "KISS OF LIFE|키스오브라이프", "xikers|싸이커스", "BABYMONSTER|베이비몬스터"],
 2024: ["ILLIT|아일릿", "TWS|투어스", "BABYMONSTER|베이비몬스터", "NCT WISH|엔시티 위시", "MEOVV|미야오", "izna|이즈나"],
}
def g(s): return s.split("|")
GROUP = []
for y, gs in DEBUT.items():
    if len(gs) >= 5:
        GROUP.append(P(f"Name a K-pop group that debuted in {y}", *[g(x) for x in gs]))
GROUP.append(P("Name a K-pop group that debuted between 2005 and 2008", *[g(x) for y in (2005, 2006, 2007, 2008) for x in DEBUT[y]]))
GROUP += [
    P("Name a K-pop group formed through a TV survival show",
      g("TWICE|트와이스"), g("Stray Kids|스트레이 키즈|SKZ"), g("ENHYPEN|엔하이픈"), g("I.O.I|아이오아이|IOI"), g("Wanna One|워너원"),
      g("IZ*ONE|아이즈원|IZONE"), g("X1|엑스원"), g("Kep1er|케플러"), g("ZEROBASEONE|제로베이스원|ZB1"), g("WINNER|위너"), g("iKON|아이콘"),
      g("MONSTA X|몬스타엑스"), g("TREASURE|트레저"), g("BABYMONSTER|베이비몬스터"), g("ILLIT|아일릿"), g("fromis_9|프로미스나인|fromis 9")),
    P("Name a K-pop group whose name is an abbreviation or acronym",
      g("BTS|방탄소년단|Bangtan Sonyeondan"), g("H.O.T.|에이치오티|HOT"), g("S.E.S.|에스이에스|SES"), g("g.o.d|지오디|god"), g("NCT|엔시티"),
      g("TXT|투모로우바이투게더"), g("AOA|에이오에이"), g("BTOB|비투비"), g("EXID|이엑스아이디"), g("TWS|투어스"), g("SNSD|소녀시대|Girls' Generation"),
      g("B.A.P|비에이피|BAP"), g("ZB1|제로베이스원|ZEROBASEONE"), g("DBSK|동방신기|TVXQ"), g("CIX|씨아이엑스"), g("SF9|에스에프나인"), g("ATEEZ|에이티즈")),
    P("Name a K-pop group that has officially disbanded or ended its contract term",
      g("Wonder Girls|원더걸스"), g("Wanna One|워너원"), g("I.O.I|아이오아이"), g("IZ*ONE|아이즈원"), g("X1|엑스원"), g("SISTAR|씨스타"), g("miss A|미쓰에이"),
      g("4minute|포미닛"), g("GFRIEND|여자친구"), g("Lovelyz|러블리즈"), g("2NE1|투애니원"), g("KARA|카라"), g("H.O.T.|에이치오티"), g("S.E.S.|에스이에스"),
      g("Sechs Kies|젝스키스"), g("Seo Taiji and Boys|서태지와 아이들"), g("PRISTIN|프리스틴"), g("Rainbow|레인보우"),
      g("CLC|씨엘씨"), g("April|에이프릴"), g("Baby V.O.X|베이비복스")),
    P("Name a K-pop group with a symbol or punctuation mark in its name",
      g("(G)I-DLE|여자아이들|i-dle"), g("IZ*ONE|아이즈원|IZONE"), g("fromis_9|프로미스나인"), g("H.O.T.|에이치오티|HOT"), g("S.E.S.|에스이에스|SES"),
      g("g.o.d|지오디|god"), g("Fin.K.L|핑클"), g("Baby V.O.X|베이비복스"), g("B.A.P|비에이피"), g("ZE:A|제국의아이들"), g("f(x)|에프엑스"),
      g("I.O.I|아이오아이"), g("&TEAM|앤팀"), g("n.SSign|엔싸인")),
    P("Name a K-pop group that had exactly three members at debut",
      g("S.E.S.|에스이에스"), g("Seo Taiji and Boys|서태지와 아이들"), g("Koyote|코요태"), g("Orange Caramel|오렌지캬라멜"),
      g("TaeTiSeo|태티서|TTS"), g("EXO-CBX|첸백시"), g("SG Wannabe|SG워너비"), g("Epik High|에픽하이")),
    P("Name a K-pop group from SM, JYP or YG that debuted in the 2010s",
      g("EXO|엑소"), g("Red Velvet|레드벨벳"), g("NCT|엔시티"), g("TWICE|트와이스"), g("Stray Kids|스트레이 키즈"), g("ITZY|있지"), g("GOT7|갓세븐"),
      g("DAY6|데이식스"), g("miss A|미쓰에이"), g("BLACKPINK|블랙핑크"), g("WINNER|위너"), g("iKON|아이콘"), g("WayV|웨이브이|威神V"), g("SuperM|슈퍼엠")),
    P("Name a K-pop girl group that debuted in the 2020s",
      *[g(x) for y in (2020, 2021, 2022, 2023, 2024) for x in DEBUT[y]
        if x.split("|")[0] in {"aespa", "Weeekly", "STAYC", "IVE", "Purple Kiss", "Billlie", "LIGHTSUM", "NewJeans", "LE SSERAFIM", "NMIXX",
                               "Kep1er", "FIFTY FIFTY", "KISS OF LIFE", "BABYMONSTER", "ILLIT", "MEOVV", "izna"}]),
    P("Name a K-pop boy group that debuted in the 2020s",
      *[g(x) for y in (2020, 2021, 2022, 2023, 2024) for x in DEBUT[y]
        if x.split("|")[0] in {"TREASURE", "ENHYPEN", "CRAVITY", "P1Harmony", "Xdinary Heroes", "Mirae", "ZEROBASEONE", "BOYNEXTDOOR", "RIIZE", "xikers", "TWS", "NCT WISH"}]),
]
# 중복 라벨 제거
for q in GROUP:
    q["answers"] = [list(x) for x in {norm(a[0]): a for a in q["answers"]}.values()]

# ---------------- 아티스트 곡 (여러 답) ----------------
ARTIST_EXTRA = [
    P("Name a solo song by a BTS member",
      ["Seven", "세븐"], ["Like Crazy"], ["Set Me Free Pt.2", "Set Me Free"], ["Who"], ["Daechwita", "대취타"], ["Haegeum", "해금"], ["Wild Flower", "들꽃놀이"],
      ["Slow Dancing"], ["Love Me Again"], ["Standing Next to You"], ["The Astronaut"], ["Super Tuna", "슈퍼 참치"], ["Arson", "방화"], ["Rainy Days"],
      ["Moonchild"], ["Still With You"], ["3D"], ["Smeraldo Garden Marching Band"], ["Neuron"]),
    P("Name a solo song by a BLACKPINK member",
      ["SOLO", "Solo"], ["You & Me", "You and Me"], ["Mantra"], ["like JENNIE", "Like Jennie"], ["FLOWER", "꽃", "Flower"], ["MONEY", "Money"],
      ["LALISA", "Lalisa"], ["Rockstar", "ROCKSTAR"], ["New Woman"], ["On the Ground"], ["Gone"], ["APT.", "APT", "아파트"], ["number one girl"],
      ["toxic till the end"], ["Earthquake"], ["Born Again"]),
    P("Name a song by IU",
      ["Good Day", "좋은 날"], ["You & I", "너랑 나"], ["Palette", "팔레트"], ["Blueming", "블루밍"], ["Celebrity"], ["Lilac", "라일락"],
      ["Strawberry Moon"], ["Love wins all"], ["BBIBBI", "삐삐"], ["Through the Night", "밤편지"], ["Eight", "에잇"], ["Twenty-three", "스물셋"],
      ["The Red Shoes", "분홍신"], ["Friday", "금요일에 만나요"], ["Love poem"], ["Holssi", "Holssi", "홀씨"], ["Marshmallow", "마쉬멜로우"]),
    P("Name a song by PSY",
      ["Gangnam Style", "강남스타일"], ["Gentleman", "젠틀맨"], ["Daddy"], ["Champion", "챔피언"], ["Bird", "새"], ["Right Now"],
      ["That That"], ["Hangover"], ["New Face"], ["I LUV IT"], ["Napal Baji", "나팔바지"]),
    P("Name a solo song by a BIGBANG member",
      ["Crooked", "삐딱하게"], ["Heartbreaker"], ["Eyes, Nose, Lips", "눈, 코, 입"], ["Ringa Linga", "링가링가"], ["Wedding Dress"],
      ["Only Look at Me", "나만 바라봐"], ["Doom Dada"], ["Look at Me, Gwisun", "날 봐 귀순"], ["One of a Kind"], ["That XX", "그XX"],
      ["Untitled, 2014"], ["Power"], ["Home Sweet Home"], ["Too Bad"], ["Turn It Up"]),
    P("Name a song that won Song of the Year at the MAMA Awards between 2012 and 2023",
      ["Gangnam Style", "강남스타일"], ["Gentleman", "젠틀맨"], ["Eyes, Nose, Lips", "눈, 코, 입"], ["Bang Bang Bang", "뱅뱅뱅"],
      ["Cheer Up", "치어업"], ["Signal", "시그널"], ["What is Love?", "What is Love"], ["Boy With Luv", "작은 것들을 위한 시"],
      ["Dynamite", "다이너마이트"], ["Butter", "버터"], ["LOVE DIVE", "러브다이브"], ["Ditto", "디토"]),
]

NIGHT = P("Name a K-pop hit with 'Night' (or 'Tonight') in its title",
    ["Starry Night", "별이 빛나는 밤"], ["Perfect Night"], ["Dance The Night Away"], ["Through the Night", "밤편지"],
    ["Time for the Moon Night", "밤"], ["Sweet Night"], ["Tonight"])
TITLE.append(NIGHT)
GROUP += [
    P("Name a K-pop group with a Japanese member",
      g("TWICE|트와이스"), g("LE SSERAFIM|르세라핌"), g("ILLIT|아일릿"), g("BABYMONSTER|베이비몬스터"), g("TREASURE|트레저"), g("ENHYPEN|엔하이픈"),
      g("IVE|아이브"), g("NCT|엔시티|NCT 127|NCT WISH"), g("Kep1er|케플러"), g("NiziU|니쥬"), g("&TEAM|앤팀"), g("IZ*ONE|아이즈원|IZONE"),
      g("Billlie|빌리"), g("Purple Kiss|퍼플키스")),
    P("Name a K-pop group with a Thai member",
      g("BLACKPINK|블랙핑크"), g("(G)I-DLE|여자아이들|i-dle"), g("GOT7|갓세븐"), g("NCT|엔시티"), g("WayV|웨이브이"), g("2PM|투피엠"),
      g("CLC|씨엘씨"), g("BABYMONSTER|베이비몬스터")),
    P("Name a K-pop group with a member from China, Hong Kong, Macau or Taiwan",
      g("EXO|엑소"), g("NCT|엔시티"), g("WayV|웨이브이"), g("aespa|에스파"), g("(G)I-DLE|여자아이들|i-dle"), g("SEVENTEEN|세븐틴"),
      g("TWICE|트와이스"), g("f(x)|에프엑스"), g("miss A|미쓰에이"), g("WJSN|우주소녀|Cosmic Girls"), g("EVERGLOW|에버글로우"),
      g("Kep1er|케플러"), g("Super Junior|슈퍼주니어"), g("GOT7|갓세븐"), g("CLC|씨엘씨")),
    P("Name a K-pop group with a member born in the US or Canada",
      g("Girls' Generation|소녀시대|SNSD"), g("f(x)|에프엑스"), g("SEVENTEEN|세븐틴"), g("TWICE|트와이스"), g("NCT|엔시티"),
      g("LE SSERAFIM|르세라핌"), g("DAY6|데이식스"), g("GOT7|갓세븐"), g("2PM|투피엠"), g("TXT|투모로우바이투게더"), g("KARD|카드")),
]

TITLE += [
    P("Name a K-pop hit with 'Baby' in its title", ["Fantastic Baby"], ["Call Me Baby"], ["Be My Baby"], ["Goodbye Baby"], ["She's a Baby"],
      ["Baby Baby"], ["Baby Don't Stop"]),
    P("Name a K-pop hit with 'Crazy' in its title", ["Like Crazy"], ["CRAZY", "Crazy"], ["Crazy (4minute)", "미쳐"], ["Go Crazy!", "미친거 아니야?", "Go Crazy"],
      ["Crazy Form", "멋"], ["So Crazy"]),
    P("Name a K-pop hit with 'Heart' in its title", ["Lion Heart"], ["Heartbeat"], ["Heart Burn"], ["REBEL HEART", "Rebel Heart"], ["Heart to Heart"],
      ["Heartbreaker"], ["Heart Attack"]),
    P("Name a K-pop hit with 'Super' in its title", ["Super Shy"], ["Super", "손오공"], ["Super Lady"], ["Super Clap"], ["Superhuman"], ["Supernova"],
      ["Supersonic"], ["Super Tuna", "슈퍼 참치"]),
    P("Name a K-pop hit with 'Bad' in its title", ["Bad Boy"], ["Bad Girl Good Girl", "배드걸 굿걸"], ["Baddie"], ["Bad"], ["Bad News"], ["Too Bad"]),
    P("Name a K-pop hit with 'Hot' in its title", ["Hot Issue", "핫이슈"], ["Hot Summer"], ["Hot Sauce", "맛"], ["HOT", "Hot"], ["So Hot", "쏘핫"]),
]

GROUP += [
    P("Name a K-pop girl group that debuted in the 2000s",
      g("Girls' Generation|소녀시대|SNSD"), g("Wonder Girls|원더걸스"), g("KARA|카라"), g("2NE1|투애니원"), g("f(x)|에프엑스"), g("4minute|포미닛"),
      g("T-ara|티아라"), g("After School|애프터스쿨"), g("Brown Eyed Girls|브라운아이드걸스"), g("Secret|시크릿"), g("Rainbow|레인보우"),
      g("Jewelry|쥬얼리"), g("SeeYa|씨야"), g("Davichi|다비치")),
    P("Name a K-pop boy group that debuted in the 2000s",
      g("TVXQ|동방신기|DBSK"), g("Super Junior|슈퍼주니어"), g("BIGBANG|빅뱅"), g("SHINee|샤이니"), g("2PM|투피엠"), g("2AM|투에이엠"),
      g("SS501|더블에스501"), g("BEAST|비스트|Highlight"), g("MBLAQ|엠블랙"), g("FT Island|FT아일랜드"), g("SG Wannabe|SG워너비"), g("Epik High|에픽하이")),
]
