export type Lang = 'en' | 'ko';

const en = {
  'nav.today': 'Today',
  'nav.ranking': 'Ranking',
  'nav.how': 'Rules',
  'nav.archive': 'Archive',
  'result.archive': 'Yesterday’s answers →',
  'about.archive': 'Missed a day? Browse past quizzes and answers',
  'common.loading': 'Loading…',

  'home.preparingTitle': "Today's quiz is\nbeing prepared",
  'home.preparingLead': 'Next quiz in',
  'home.meta': '{date} · {n} questions · {p} played',
  'home.defaultTitle': "Today's K-pop Quiz",
  'home.lead': '25 seconds per question. Get as many right as you can, as fast as you can.\nThe last question is a 2-second song clip: name the song.',
  'home.nick': 'Nickname (shown on the leaderboard)',
  'home.start': 'Start',
  'home.startNick': 'Set nickname & start',

  'play.placeholder': 'Type your answer and press Enter',
  'play.submit': 'Submit',
  'play.pass': 'Pass',
  'play.notInList': '“{v}” isn’t right. Try again',
  'play.dymPre': 'Did you mean',
  'play.dymPost': '?',
  'play.yes': 'Yes',
  'play.no': 'No',
  'play.correct': 'Correct',
  'play.pct': '{p}% of {n} correct players said this',
  'play.rare': 'Rare pick!',
  'play.pctSoon': 'Answer stats show up once 5 players get this right',
  'result.statsSoon': 'Answer stats show up once 5 players get this right ({n} so far)',
  'result.yourPct': 'Your answer: {p}%',
  'result.streak': '{n}-day streak',
  'result.best': 'Best {n}',
  'result.shareStreak': '🔥 {n}-day streak',
  'home.streak': '🔥 {n}-day streak — keep it going!',
  'share.title': '{nick} scored {c}/{n} on KPQuizzle',
  'share.play': "Play today's quiz",
  'play.inSecs': 'in {s}s',
  'play.timeout': 'Time’s up',
  'play.skipped': 'Passed',
  'play.listen': 'Tap to play the 2-second clip',
  'play.timerNote': 'The timer starts when you press play',
  'play.replay': '↻ Replay',
  'play.loadingClip': 'Loading clip…',
  'play.clipError': 'This clip can’t be played. Type your guess or pass.',

  'result.eyebrow': '{date} · Result',
  'result.rank': 'Rank',
  'result.correct': 'Correct',
  'result.time': 'Time',
  'result.share': 'Share result',
  'result.copied': 'Copied to clipboard',
  'result.viewLb': 'Leaderboard',
  'result.top': 'What others answered · {n} correct',
  'result.listen': 'Listen on YouTube',
  'result.next': 'Next quiz in',
  'result.note': 'Ranked by correct answers, then total time. Missed questions count as 25s.',
  'result.shareScore': '{c}/{n} · {s}s',
  'result.shareRank': ' · {r} of {t}',
  'result.players': '{n} players',

  'reset.note': 'New quiz daily at midnight KST · {local} your time',

  'lb.eyebrow': 'Leaderboard',
  'lb.title': 'Leaderboard',
  'lb.prev': '← Prev',
  'lb.next': 'Next →',
  'lb.today': 'Today',
  'lb.empty': 'No scores for this day yet.',
  'lb.summary': '{n} players',
  'lb.mine': ' · You are #{r}',
  'lb.player': 'Player',
  'lb.correct': 'Correct',
  'lb.time': 'Time',

  'how.eyebrow': 'How to play',
  'how.title': 'Fast and\ncorrect wins',
  'how.r1': 'A new set of 7 questions opens every day at midnight KST. You get one attempt per day.',
  'how.r2': 'You have 25 seconds per question. Type one answer that fits. If it’s wrong you can try again, and close typos get a “Did you mean…?” check.',
  'how.r3': 'The last question is a song. Tap play to hear a 2-second clip, then name the song. The timer starts when you press play, and you can replay the clip.',
  'how.r4': 'Ranking: most correct answers first, then the shortest total time. Missed questions count as the full 25 seconds.',

  'err.invalid_nickname': 'Nickname must be 1–16 characters',
  'err.nickname_required': 'Please set a nickname first',
  'err.play_not_found': 'Couldn’t find your game. Try reloading.',
  'err.anonymous': 'Sign-in is unavailable right now. Please try again later.',
  'err.generic': 'Something went wrong. Please try again.',
};

export type Key = keyof typeof en;

const ko: Record<Key, string> = {
  'nav.today': '오늘',
  'nav.ranking': '랭킹',
  'nav.how': '방법',
  'nav.archive': '지난 퀴즈',
  'result.archive': '어제 정답 보기 →',
  'about.archive': '놓친 날이 있다면 지난 퀴즈와 정답 보기',
  'common.loading': '불러오는 중…',

  'home.preparingTitle': '오늘의 퀴즈를\n준비 중이에요',
  'home.preparingLead': '다음 퀴즈까지',
  'home.meta': '{date} · {n}문제 · {p}명 참여',
  'home.defaultTitle': '오늘의 케이팝 퀴즈',
  'home.lead': '문제당 25초. 최대한 많이, 최대한 빨리 맞히세요.\n마지막 문제는 2초 음원을 듣고 곡 제목을 맞히는 문제예요.',
  'home.nick': '닉네임 (랭킹에 표시)',
  'home.start': '시작하기',
  'home.startNick': '닉네임 정하고 시작',

  'play.placeholder': '답을 입력하고 Enter',
  'play.submit': '제출',
  'play.pass': '패스',
  'play.notInList': '‘{v}’ — 정답이 아니에요. 다시 입력해 보세요',
  'play.dymPre': '혹시',
  'play.dymPost': ' 말인가요?',
  'play.yes': '맞아요',
  'play.no': '아니요',
  'play.correct': '정답',
  'play.pct': '정답자 {n}명 중 {p}%가 같은 답',
  'play.rare': '희귀한 답!',
  'play.pctSoon': '정답자가 5명이 되면 답변 비율이 보여요',
  'result.statsSoon': '정답자가 5명이 되면 답변 비율이 보여요 (현재 {n}명)',
  'result.yourPct': '내 답: {p}%',
  'result.streak': '{n}일 연속',
  'result.best': '최고 {n}일',
  'result.shareStreak': '🔥 {n}일 연속',
  'home.streak': '🔥 {n}일 연속 참여 중 — 오늘도 이어가세요!',
  'share.title': '{nick} 님의 KPQuizzle 결과 {c}/{n}',
  'share.play': '오늘의 퀴즈 풀기',
  'play.inSecs': '{s}초',
  'play.timeout': '시간 초과',
  'play.skipped': '패스',
  'play.listen': '눌러서 2초 듣기',
  'play.timerNote': '재생 버튼을 누르면 타이머가 시작돼요',
  'play.replay': '↻ 다시 듣기',
  'play.loadingClip': '음원 불러오는 중…',
  'play.clipError': '이 음원을 재생할 수 없어요. 답을 입력하거나 패스하세요.',

  'result.eyebrow': '{date} · 결과',
  'result.rank': '순위',
  'result.correct': '정답',
  'result.time': '시간',
  'result.share': '결과 공유',
  'result.copied': '결과를 복사했어요',
  'result.viewLb': '랭킹 보기',
  'result.top': '다른 사람들의 답 · 정답 {n}명',
  'result.listen': '유튜브에서 듣기',
  'result.next': '다음 문제까지',
  'result.note': '정답 수, 그다음 총 시간 순으로 순위가 매겨져요. 못 맞힌 문제는 25초로 계산돼요.',
  'result.shareScore': '{c}/{n} · {s}초',
  'result.shareRank': ' · {t}명 중 {r}위',
  'result.players': '{n}명 참여',

  'reset.note': '매일 한국 시간 자정에 새 문제 · 현지 시간 {local}',

  'lb.eyebrow': 'Leaderboard',
  'lb.title': '랭킹',
  'lb.prev': '← 이전',
  'lb.next': '다음 →',
  'lb.today': '오늘',
  'lb.empty': '이 날은 아직 기록이 없어요.',
  'lb.summary': '{n}명 참여',
  'lb.mine': ' · 내 순위 #{r}',
  'lb.player': '닉네임',
  'lb.correct': '정답',
  'lb.time': '시간',

  'how.eyebrow': 'How to play',
  'how.title': '빠르고 정확한\n사람이 이긴다',
  'how.r1': '매일 한국 시간 자정에 새 문제 7개가 열립니다. 하루 한 번만 도전할 수 있어요.',
  'how.r2': '문제마다 25초 안에 조건에 맞는 답을 하나 입력하세요. 틀리면 다시 입력할 수 있고, 비슷한 오타는 “혹시 ○○?”로 확인해 줍니다.',
  'how.r3': '마지막 문제는 음원 문제예요. 재생 버튼을 누르면 2초가 들리고, 곡 제목을 맞히면 됩니다. 타이머는 재생을 누를 때 시작되고, 다시 듣기도 할 수 있어요.',
  'how.r4': '순위는 정답 수가 많은 순, 같으면 총 시간이 짧은 순입니다. 못 맞힌 문제는 25초로 계산돼요.',

  'err.invalid_nickname': '닉네임은 1~16자로 입력해 주세요',
  'err.nickname_required': '닉네임을 먼저 정해 주세요',
  'err.play_not_found': '플레이 정보를 찾을 수 없어요. 새로고침해 주세요.',
  'err.anonymous': '지금은 로그인할 수 없어요. 잠시 후 다시 시도해 주세요.',
  'err.generic': '문제가 생겼어요. 다시 시도해 주세요.',
};

export const DICT: Record<Lang, Record<Key, string>> = { en, ko };

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s = DICT[lang][key] ?? DICT.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** 서버 오류 메시지 → 사전 키 */
export function errKey(message: string): Key {
  if (message.includes('invalid_nickname')) return 'err.invalid_nickname';
  if (message.includes('nickname_required')) return 'err.nickname_required';
  if (message.includes('play_not_found')) return 'err.play_not_found';
  if (/anonymous/i.test(message)) return 'err.anonymous';
  return 'err.generic';
}
