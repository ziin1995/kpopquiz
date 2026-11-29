export type Lang = 'en' | 'ko';

const en = {
  'nav.today': 'Today',
  'nav.ranking': 'Leaderboard',
  'nav.how': 'How to play',
  'common.loading': 'Loading…',

  'home.preparingTitle': "Today's quiz is\nbeing prepared",
  'home.preparingLead': 'Next quiz in',
  'home.meta': '{date} · {n} questions · {p} played',
  'home.defaultTitle': "Today's K-pop Quiz",
  'home.lead': '25 seconds per question. Type one answer that fits.\nThe fewer people who think of it, the more points you get.',
  'home.nick': 'Nickname (shown on the leaderboard)',
  'home.start': 'Start',
  'home.startNick': 'Set nickname & start',

  'play.placeholder': 'Type your answer and press Enter',
  'play.submit': 'Submit',
  'play.pass': 'Pass',
  'play.notInList': '“{v}” isn’t on the list',
  'play.dymPre': 'Did you mean',
  'play.dymPost': '?',
  'play.yes': 'Yes',
  'play.no': 'No',
  'play.same': '{p}% gave the same answer so far',
  'play.timeout': 'Time’s up',
  'play.skipped': 'Passed',

  'result.eyebrow': '{date} · Result',
  'result.rank': 'Rank',
  'result.players': 'Players',
  'result.correct': 'Correct',
  'result.share': 'Share result',
  'result.copied': 'Copied to clipboard',
  'result.viewLb': 'Leaderboard',
  'result.top': 'Top 5 answers · {n} responses',
  'result.next': 'Next quiz in',
  'result.note': 'Scores update as more people play',
  'result.shareScore': '{pts} pts',
  'result.shareRank': ' · #{r} of {t}',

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
  'lb.points': 'Points',

  'how.eyebrow': 'How to play',
  'how.title': 'The rarer\nanswer wins',
  'how.r1': 'A new set of 7 questions opens every day at midnight KST. You get one attempt per day.',
  'how.r2': 'You have 25 seconds per question. Type one answer that fits. If it’s not on the list you can try again, and close typos get a “Did you mean…?” check.',
  'how.r3': 'Scoring is about rarity: the fewer players who gave the same answer, the more points you earn.',
  'how.r4': 'Scores update live as more people play. Ties go to the faster player.',
  'how.tier': 'Tier',
  'how.rate': 'Same-answer rate',
  'how.points': 'Points',
  'how.over50': 'Over 50%',
  'how.miss': 'Timeout / pass',

  'tier.legend': 'Legend', 'tier.epic': 'Epic', 'tier.rare': 'Rare', 'tier.unique': 'Unique',
  'tier.common': 'Common', 'tier.popular': 'Popular', 'tier.miss': 'Miss',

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
  'common.loading': '불러오는 중…',

  'home.preparingTitle': '오늘의 퀴즈를\n준비 중이에요',
  'home.preparingLead': '다음 퀴즈까지',
  'home.meta': '{date} · {n}문제 · {p}명 참여',
  'home.defaultTitle': '오늘의 케이팝 퀴즈',
  'home.lead': '문제당 25초. 조건에 맞는 답을 하나 입력하세요.\n남들이 덜 떠올린 답일수록 점수가 높아요.',
  'home.nick': '닉네임 (랭킹에 표시)',
  'home.start': '시작하기',
  'home.startNick': '닉네임 정하고 시작',

  'play.placeholder': '답을 입력하고 Enter',
  'play.submit': '제출',
  'play.pass': '패스',
  'play.notInList': '‘{v}’ — 목록에 없는 답이에요',
  'play.dymPre': '혹시',
  'play.dymPost': ' 말인가요?',
  'play.yes': '맞아요',
  'play.no': '아니요',
  'play.same': '지금까지 {p}%가 같은 답',
  'play.timeout': '시간 초과',
  'play.skipped': '패스',

  'result.eyebrow': '{date} · 결과',
  'result.rank': '순위',
  'result.players': '참여자',
  'result.correct': '정답',
  'result.share': '결과 공유',
  'result.copied': '결과를 복사했어요',
  'result.viewLb': '랭킹 보기',
  'result.top': '인기 답 TOP 5 · 응답 {n}개',
  'result.next': '다음 문제까지',
  'result.note': '점수는 참여자가 늘수록 바뀔 수 있어요',
  'result.shareScore': '{pts}점',
  'result.shareRank': ' · {r}위/{t}명',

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
  'lb.points': '점수',

  'how.eyebrow': 'How to play',
  'how.title': '남들이 모르는 답이\n이긴다',
  'how.r1': '매일 한국 시간 자정에 새 문제 7개가 열립니다. 하루 한 번만 도전할 수 있어요.',
  'how.r2': '문제마다 25초 안에 조건에 맞는 답을 하나 입력하세요. 목록에 없으면 다시 입력할 수 있고, 비슷한 오타는 “혹시 ○○?”로 확인해 줍니다.',
  'how.r3': '점수는 희소성으로 매겨요. 같은 답을 낸 사람이 적을수록 점수가 높습니다.',
  'how.r4': '점수는 참여자가 늘어날수록 실시간으로 바뀝니다. 동점이면 더 빨리 푼 사람이 위로 갑니다.',
  'how.tier': '등급',
  'how.rate': '같은 답 비율',
  'how.points': '점수',
  'how.over50': '50% 초과',
  'how.miss': '시간 초과·패스',

  'tier.legend': '전설', 'tier.epic': '찐덕', 'tier.rare': '희귀', 'tier.unique': '개성',
  'tier.common': '무난', 'tier.popular': '대세', 'tier.miss': '미스',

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
