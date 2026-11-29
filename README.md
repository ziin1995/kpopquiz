# KPQuizzle (www.kpquizzle.com) — Daily K-pop Quiz

해외 팬 대상 데일리 K-pop 퀴즈. 하루 7문제, 문제당 25초. **많이 맞히고 빨리 맞힌 사람이 1등**.
7번은 유튜브 영상의 지정 구간을 2초 듣고 곡 제목을 맞히는 음원 문제.

- UI: 영어 기본, 상단 KO/EN 토글 (브라우저가 한국어면 자동 한국어). 문구는 `lib/i18n.ts`
- 리셋: 매일 한국 시간 자정. 화면에 보는 사람의 현지 시각을 함께 표시
- 문제·정답: 영문 표시가 기본, 한글·본명은 별칭으로 정답 인정
- 관리자 화면(/admin)은 한국어
Next.js 15 (App Router) + Supabase + Vercel.

## 구조
```
app/            page.tsx(오늘 퀴즈) · leaderboard · how · admin
components/     Play(문제/타이머) · Result(결과/공유) · Header · Countdown
lib/            supabase.ts(클라이언트·익명로그인) · game.ts(등급·KST 날짜)
supabase/       migrations/0001_init.sql · seed.sql(오늘 날짜 샘플 7문제)
```
DB 객체는 모두 `kq_` 접두사(테이블·함수·인덱스·정책)라 다른 프로젝트와 같은 Supabase를 써도 충돌하지 않습니다.

| 테이블 | 내용 |
|---|---|
| kq_quizzes | 날짜별 퀴즈 (quiz_date unique, published) |
| kq_prompts | 문제 (순서, 문구) |
| kq_answers | 정답 + 별칭 — 관리자만 조회 가능 |
| kq_plays / kq_guesses | 유저별 플레이, 문제별 답·표시 시각 |
| kq_profiles / kq_admins | 닉네임 / 관리자 |

정답 판정·타이머·점수는 모두 서버(RPC)에서 처리합니다. 브라우저에는 정답 목록이 내려가지 않고, 문제를 띄운 시각을 서버가 기록하므로 새로고침해도 시간이 리셋되지 않습니다.

## 오타 확인
목록에 없는 답이 정답과 아주 비슷하면(한글은 자모 기준, 25% 이내 차이) "혹시 ○○ 말인가요?"로 되물어 확인 후 처리합니다. 예: 정굮→정국, 카라나→카리나, 엑쏘→EXO.

## 순위 규칙
정답 수가 많은 순 → 같으면 총 시간이 짧은 순. 못 맞힌 문제(오답·패스·시간초과)는 25초로 계산.

## 음원 문제
- 관리자 화면에서 문제 종류를 '음원(2초)'로 고르고 유튜브 주소와 시작 시간을 입력, **▶ 2초 미리듣기**로 확인
- 플레이어는 재생 버튼을 눌러야 타이머가 시작(모바일 자동재생 제한 대응), 다시 듣기 가능
- 영상 제목이 보이면 답이 노출되므로 플레이어는 화면 밖에 숨겨 재생합니다. 유튜브 API 약관상 플레이어를 가리는 방식은 문제가 될 수 있어, 상업 운영 시에는 보유 음원을 직접 호스팅하는 방식으로 바꾸는 것을 권장
- 퍼가기 금지 영상은 재생되지 않음 → 공식 오디오·Topic 채널 영상으로 대체

## 1. Supabase 설정
1. SQL Editor에서 `supabase/migrations/0001_init.sql` → `0002_typo_suggest.sql` → `0003_typo_english.sql` → `0004_speed_audio.sql` → `0005_archive.sql` 순서로 실행 → (선택) `supabase/seed.sql` 실행
2. **Authentication → Sign In / Providers → Allow anonymous sign-ins 켜기** (플레이어는 가입 없이 익명 계정으로 플레이)
3. 관리자 계정: Authentication → Users → Add user(이메일+비밀번호, Auto confirm) 후 SQL 실행
   ```sql
   insert into kq_admins(user_id) select id from auth.users where email = 'you@example.com';
   ```
4. Project Settings → API에서 URL과 anon key 복사

> 익명 로그인 남용이 걱정되면 Auth 설정에서 CAPTCHA(Turnstile)와 rate limit을 켜세요.

## 2. 로컬 실행
```bash
rm -rf node_modules .next   # 최초 1회 (다른 OS에서 설치된 폴더 정리)
npm install
cp .env.example .env.local  # 값 채우기
npm run dev                 # http://localhost:3000
```

## 3. Vercel 배포
GitHub에 올린 뒤 Vercel에서 Import → Environment Variables에
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 추가 → Deploy. 별도 설정은 필요 없습니다.

## 매일 문제 올리기 (/admin)
- 문제 자동 생성: `prompts/daily-quiz-generator.md`의 프롬프트를 Sonnet(웹 검색 켜기)에 붙여넣으면 바로 붙여넣을 JSON이 나옵니다
- 왼쪽 **+ 다음 날짜 새 퀴즈** → 문제 문구 + 정답 입력 → **공개** 체크 → 저장
- 정답은 한 줄에 하나: `Jungkook = 정국, 전정국` (앞이 화면 표시 라벨, 대소문자·띄어쓰기·특수문자 무시)
- 공개 + 해당 날짜 KST 자정이 되면 자동으로 열립니다. 미래 날짜는 미리 여러 개 예약 가능
- **JSON 보기/붙여넣기**로 AI가 만든 문제를 한 번에 넣을 수 있습니다
  ```json
  {"quiz_date":"2026-12-01","title":"걸그룹 데이","published":true,
   "prompts":[{"text":"aespa 멤버를 한 명 대세요","answers":[{"label":"카리나","aliases":["Karina"]},"윈터"]}]}
  ```
- 이미 플레이가 있는 퀴즈는 같은 라벨 정답이 유지되므로 별칭 추가는 안전합니다.

## 도메인·SEO
- 사이트 주소는 `lib/site.ts`(또는 환경변수 `NEXT_PUBLIC_SITE_URL`)에서 관리. 기본값 https://www.kpquizzle.com
- 자동 생성: `/sitemap.xml`, `/robots.txt`(admin 차단), `/manifest.webmanifest`, 공유 이미지 `/opengraph-image`, 아이콘
- 홈 하단 영문 소개·FAQ + 구조화데이터(WebSite, WebApplication, FAQPage)
- 검색엔진 소유 확인: Vercel 환경변수 `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`(구글), `NEXT_PUBLIC_NAVER_SITE_VERIFICATION`(네이버)에 인증 코드만 넣고 재배포
- 한국어는 같은 주소에서 화면만 바뀌는 방식이라 검색엔진에는 영어 페이지로 등록됨 (해외 유입 우선)
- 지난 퀴즈 페이지: `/archive`(목록), `/quiz/YYYY-MM-DD`(문제·인기답·전체 정답·통계). 오늘·미래 날짜는 DB 함수에서 차단(404). 10분마다 갱신되어 KST 자정 직후 전날 페이지가 열리고 사이트맵에 자동 추가
