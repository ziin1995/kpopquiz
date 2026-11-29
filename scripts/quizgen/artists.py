# 아티스트별 타이틀곡/싱글 (정답 목록이 거의 완결 → 답변 % 분포가 의미 있음)
from members import P

def A(text, songs):
    return P(text, *[s.split("|") for s in songs.split(";")])

ARTIST = [
 A("Name an IVE title track or single", "ELEVEN|일레븐;LOVE DIVE|러브다이브;After LIKE;I AM;Kitsch;Baddie;Off The Record;Either Way;HEYA|해야;Accendio;REBEL HEART;ATTITUDE"),
 A("Name an aespa title track or single", "Black Mamba;Forever|약속;Next Level;Savage;Dreams Come True;Girls;Spicy;Better Things;Drama;Supernova;Armageddon;Whiplash;Life's Too Short"),
 A("Name a LE SSERAFIM title track or single", "FEARLESS;ANTIFRAGILE;UNFORGIVEN;Eve, Psyche & the Bluebeard's wife|Eve Psyche and the Bluebeards Wife;Perfect Night;EASY;Smart;CRAZY;HOT"),
 A("Name an ITZY title track or single", "DALLA DALLA|달라달라;ICY;WANNABE;Not Shy;Mafia in the morning|마피아;LOCO;SNEAKERS;Cheshire;CAKE;BORN TO BE;UNTOUCHABLE;GOLD;Imaginary Friend"),
 A("Name an ENHYPEN title track or single", "Given-Taken;Drunk-Dazed;FEVER;Tamed-Dashed;Blessed-Cursed;Future Perfect (Pass the MIC)|Future Perfect;Bite Me;Sweet Venom;XO (Only If You Say Yes)|XO;No Doubt"),
 A("Name a TXT title track or single", "CROWN|어느날 머리에서 뿔이 자랐다;Run Away|9와 4분의 3 승강장에서 너를 기다려;Can't You See Me?|세계가 불타버린 밤, 우린;Blue Hour|5시 53분의 하늘에서 발견한 너와 나;0X1=LOVESONG|0X1 Lovesong;LO$ER=LO♡ER|Loser Lover;Good Boy Gone Bad;Sugar Rush Ride;Chasing That Feeling;Deja Vu;Over The Moon;Cat & Dog"),
 A("Name an ATEEZ title track or single", "Pirate King|해적왕;Treasure;Say My Name;WAVE;Answer;Illusion;INCEPTION;Deja Vu;Eternal Sunshine;Guerrilla;BOUNCY|홍대 사이다;Crazy Form|멋;WORK;Ice on my teeth;Fireworks (I'm The One)|불놀이야"),
 A("Name a (G)I-DLE title track or single", "LATATA;HANN|한;Senorita;Uh-Oh;LION;Oh my god;DUMDi DUMDi;HWAA|화;TOMBOY;Nxde;Queencard|퀸카;Super Lady;Klaxon|클락션;Allergy;Wife"),
 A("Name a MAMAMOO title track or single", "Mr. Ambiguous|Mr.애매모호;Piano Man;Um Oh Ah Yeh|음오아예;You're the Best|넌 is 뭔들;Decalcomanie|데칼코마니;Yes I am|나로 말할 것 같으면;Starry Night|별이 빛나는 밤;Egotistic|너나 해;Wind Flower;gogobebe|고고베베;HIP;Dingga|딩가딩가;AYA;Illella|ILLELLA"),
 A("Name a GOT7 title track or single", "Girls Girls Girls;A;Stop Stop It|하지하지마;Just right|딱 좋아;If You Do|니가 하면;Fly;Hard Carry;Never Ever;You Are;Look;Lullaby;Eclipse;You Calling My Name;Not By The Moon;Last Piece;Breath;NANANA"),
 A("Name an NCT 127 title track or single", "Fire Truck|소방차;Limitless|無限的我;Cherry Bomb;Regular;Simon Says;Superhuman;Kick It|영웅;Punch;Sticker;Favorite (Vampire)|Favorite;2 Baddies|질주;Ay-Yo;Fact Check|불가사의;Walk|삐그덕"),
 A("Name an NCT DREAM title track or single", "Chewing Gum;My First and Last|마지막 첫사랑;We Go Up;Boom;We Young;Ridin';Hot Sauce|맛;Hello Future;Glitch Mode;Beatbox;Candy;ISTJ;Smoothie;When I'm With You"),
 A("Name a MONSTA X title track or single", "Trespass;Rush;Hero;All In|걸어;Beautiful;Dramarama;Shoot Out;Jealousy;Alligator;Follow;Fantasia;Love Killa;Gambler;Rush Hour;Love;Beautiful Liar"),
 A("Name a KARA title track or single", "Break It;Rock U;Pretty Girl;Honey;Wanna;Mister|미스터;Lupin|루팡;Jumping;Step|스텝;Pandora|판도라;Damaged Lady|숙녀가 못 돼;Mamma Mia;When I Move"),
 A("Name a Super Junior title track or single", "Twins (Knife)|Twins;U;Dancing Out;Don't Don;Sorry, Sorry|쏘리쏘리;Bonamana|미인아;Mr. Simple;Sexy, Free & Single;Spy;Mamacita|아야야;This Is Love;Devil;Magic;Black Suit;Lo Siento;I Think I;Super Clap;House Party;Mango"),
 A("Name an Apink title track or single", "I Don't Know|몰라요;My My;Hush;Bubibu|부비부;NoNoNo;Mr. Chu;LUV;Remember;Only One;Five;I'm so sick|1도 없어;%%|Eung Eung;Dumhdurum|덤더럼;D N D"),
 A("Name a 2PM title track or single", "10 Out of 10|10점 만점에 10점;Again & Again;I Hate You|니가 밉다;Heartbeat;Without U;I'll Be Back;Hands Up;Comeback When You Hear This Song|이 노래를 듣고 돌아와;A.D.T.O.Y.|하.니.뿐;Go Crazy!|미친거 아니야?;My House|우리집;Promise (I'll be)|Promise;Make It"),
 A("Name a GFRIEND title track or single", "Glass Bead|유리구슬;Me Gustas Tu|오늘부터 우리는;Rough|시간을 달려서;Navillera|너 그리고 나;Fingertip;Love Whisper|귀를 기울이면;Summer Rain|여름비;Time for the Moon Night|밤;Sunrise|해야;Fever|열대야;Crossroads|교차로;Apple;MAGO"),
 A("Name an Oh My Girl title track or single", "Cupid;Closer;Liar Liar;Windy Day;Coloring Book;Secret Garden|비밀정원;Remember Me;The Fifth Season|다섯 번째 계절;Nonstop|살짝 설렜어;Dun Dun Dance;Real Love;Dolphin;Summer Comes|여름이 들려;Classified"),
 A("Name a STAYC title track or single", "SO BAD;ASAP;STEREOTYPE|색안경;RUN2U;Teddy Bear;Bubble;Cheeky Icy Thang;Poppy;Beautiful Monster"),
 A("Name a DAY6 title track or single", "Congratulations;Letting Go|놓아 놓아 놓아;I Wait|아 왜;I Smile|반드시 웃는다;You Were Beautiful|예뻤어;Dance Dance;Shoot Me;Sweet Chaos;Zombie;You make Me;Happy;Welcome to the Show;Melt Down;Time of Our Life|한 페이지가 될 수 있게"),
 A("Name an IZ*ONE song", "La Vie en Rose|라비앙로즈;Violeta|비올레타;FIESTA;Secret Story of the Swan|환상동화;Panorama;Pink Blusher;Hokkaido|하늘 위로;Airplane;Buenos Aires;Vampire;Uski Uski|우연이 아니야"),
 A("Name a fromis_9 title track or single", "To Heart;LOVE BOMB;DKDK|두근두근;FUN!;Feel Good;WE GO;Talk & Talk;Stay This Way;#menow;Supersonic;Love Bomb"),
 A("Name a BoA song", "ID Peace B;No.1|넘버원;Atlantis Princess|아틀란티스 소녀;My Name;Girls On Top;Merry-Chri;Eat You Up;Hurricane Venus;Copy & Paste;Only One;Kiss My Lips;Who Are You;Woman;Better;Forgive Me"),
 A("Name a Taeyeon solo song", "I;Rain;Why;11:11;Fine;Four Seasons|사계;Spark;Weekend;INVU;Can't Control Myself;To. X;Letter To Myself;Starlight;Make Me Love You;Happy"),
 A("Name a Sunmi solo song", "24 Hours|24시간이 모자라;Full Moon|보름달;Gashina|가시나;Heroine|주인공;Siren|사이렌;Noir|누아르;LALALAY|날라리;pporappippam|보라빛 밤;Tail|꼬리;You can't sit with us;Heart Burn;Balloon in Love|BALLOON IN LOVE;Stranger"),
 A("Name a ZICO song", "Tough Cookie;Boys And Girls;Bermuda Triangle;Artist;She's a Baby;Any Song|아무노래;Summer Hate;New thing;Freak;SPOT!;Okey Dokey"),
 A("Name a SISTAR title track or single", "Push Push;Shady Girl;How Dare You|니까짓게;So Cool;Alone;Loving U|러빙유;Give It to Me;Touch My Body;I Swear;Shake It;I Like That;Lonely"),
 A("Name an f(x) title track or single", "La Cha Ta;Chu~♡|Chu;NU ABO;Pinocchio (Danger)|Pinocchio|피노키오;Hot Summer;Electric Shock;Rum Pum Pum Pum|첫 사랑니;Red Light;4 Walls;All Mine"),
 A("Name a T-ara title track or single", "Lies|거짓말;Like the First Time|처음처럼;Bo Peep Bo Peep|보핍보핍;Why Are You Being Like This|왜 이러니;Roly-Poly|롤리폴리;Cry Cry;Lovey-Dovey|러비더비;Day by Day;Sexy Love;Number 9|넘버나인;Sugar Free;So Crazy"),
 A("Name a miss A title track or single", "Bad Girl Good Girl|배드걸 굿걸;Breathe;Goodbye Baby;Touch;I Don't Need a Man|남자 없이 잘 살아;Hush;Only You|다른 남자 말고 너"),
 A("Name a 4minute title track or single", "Hot Issue|핫이슈;Muzik;What A Girl Wants;Huh;Heart to Heart;Mirror Mirror;Volume Up;What's Your Name?|이름이 뭐예요;Whatcha Doin' Today|오늘 뭐해;Crazy|미쳐;Hate|싫어"),
 A("Name an INFINITE title track or single", "Come Back Again;She's Back;Before the Dawn|BTD;Nothing's Over;Paradise;Be Mine|내꺼하자;The Chaser;Man in Love|남자가 사랑할 때;Destiny;Last Romeo;Bad;Tell Me"),
 A("Name a Wanna One title track or single", "Energetic|에너제틱;Beautiful;I.P.U.|I Promise You;Boomerang|부메랑;Light|켜줘;Spring Breeze|봄바람"),
 A("Name a THE BOYZ title track or single", "Boy|소년;Giddy Up;Right Here;No Air;Bloom Bloom;D.D.D;REVEAL;The Stealer;THRILL RIDE;MAVERICK;WHISPER;ROAR;WATCH IT;Nectar"),
 A("Name a RIIZE title track or single", "Memories;Get A Guitar;Talk Saxy;Love 119;Impossible;Siren;Boom Boom Bass"),
 A("Name a BABYMONSTER title track or single", "Batter Up;Sheesh;Like That;Forever;DRIP;Clik Clak;Really Like You;HOT SAUCE"),
 A("Name a WINNER title track or single", "Empty|공허해;Color Ring;Baby Baby;Sentimental;Really Really;Fool;Island;Love Me Love Me;Everyday;Millions;Ah Yeah|아예;Soso;Hold|뜸;I Love U;Remember"),
 A("Name an iKON title track or single", "My Type|취향저격;Rhythm Ta;Apology;Dumb & Dumber;Bling Bling;Love Scenario|사랑을 했다;Goodbye Road|이별길;Killing Me|죽겠다;Why Why Why;Dive;But You"),
 A("Name a TREASURE title track or single", "Boy;I Love You|사랑해;MMM;My Treasure;Jikjin|직진;Hello;Darari;Move;Bona Bona;King Kong"),
 A("Name an NMIXX title track or single", "O.O;DICE;Love Me Like This;Party O'Clock;Roller Coaster;DASH;See that?|별별별;Know About Me"),
 A("Name an AOA title track or single", "Elvis;Get Out;Moya;Miniskirt|짧은 치마;Short Hair|단발머리;Like a Cat|사뿐사뿐;Heart Attack|심쿵해;Good Luck;Excuse Me;Bingle Bangle"),
 A("Name an EXID title track or single", "Every Night;Whoz That Girl;Up & Down|위아래;Ah Yeah;Hot Pink;L.I.E;Night Rather Than Day|낮보다는 밤;DDD|덜덜덜;Lady;Me & You"),
 A("Name an ASTRO title track or single", "Hide & Seek|숨바꼭질;Breathless|니가 불어와;Confession|고백;Baby;Crazy Sexy Cool;Always You;Blue Flame;Knock|널 찾아가;ONE;After Midnight;Candy Sugar Pop"),
 A("Name a WJSN (Cosmic Girls) title track or single", "Mo Mo Mo|모모모;Secret|비밀이야;I Wish|너, 너, 너;Happy;Save Me Save You;La La Love;Boogie Up;As You Wish|이루리;Butterfly;Unnatural;Last Sequence"),
 A("Name a Lovelyz title track or single", "Candy Jelly Love;Hi~|안녕;Ah-Choo|아츄;Destiny|나의 지구;WoW!;Now|지금, 우리;That Day|그날의 너;Twinkle;Lost N Found|찾아가세요;Obliviate"),
 A("Name a Taemin solo song", "Danger|괴도;Press Your Number;Move;Want;Criminal;Idea|이데아;Advice;Guilty;Sexy in the Air"),
 A("Name a Chungha solo song", "Why Don't You Know;Roller Coaster;Love U;Gotta Go|벌써 12시;Snapping;Stay Tonight;Play;Bicycle;Killing Me;Sparkling"),
 A("Name a Hwasa solo song", "Twit|멍청이;Maria|마리아;I'm a 빛|I'm a Bit;Chili;I Love My Body;Good Goodbye"),
 A("Name a Girl's Day title track or single", "Twinkle Twinkle|반짝반짝;Hug Me Once|한번만 안아줘;Expectation|기대해;Female President|여자 대통령;Something;Darling;Ring My Bell;I Miss You|보고 싶어"),
]
# 중복 라벨 정리
from build_util import norm
for q in ARTIST:
    q["answers"] = [list(x) for x in {norm(a[0]): [v.strip() for v in a if v.strip()] for a in q["answers"]}.values()]
