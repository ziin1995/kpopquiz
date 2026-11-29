# KPOPQUIZ — 매일 케이팝 퀴즈

해외 팬 대상 Krillion 방식 데일리 퀴즈. 하루 7문제, 문제당 25초, **남들이 덜 고른 정답일수록 고득점**.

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

## 점수
같은 답 비율 ≤1% 100 · ≤5% 80 · ≤10% 60 · ≤25% 40 · ≤50% 20 · 그 외 10 · 패스/시간초과 0.
비율은 조회 시점 기준으로 다시 계산됩니다(참여자가 늘면 점수가 바뀜). 동점은 총 소요시간이 짧은 순.

## 1. Supabase 설정
1. SQL Editor에서 `supabase/migrations/0001_init.sql` → `0002_typo_suggest.sql` → `0003_typo_english.sql` 순서로 실행 → (선택) `supabase/seed.sql` 실행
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
