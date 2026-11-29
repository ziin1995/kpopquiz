# 데일리 퀴즈 생성 프롬프트 (Claude Sonnet용, 영문 출제)

사용법: claude.ai에서 Sonnet을 고르고 **웹 검색을 켠 뒤** 아래 [프롬프트]를 붙여넣고 맨 위 날짜만 바꿔서 보내세요.
결과의 JSON 코드 블록을 복사 → /admin → JSON 보기/붙여넣기 → 적용 → 검토 → 공개 체크 → 저장.

7번 음원 문제는 /admin에서 꼭 확인하세요.
- 유튜브 주소가 비어 있거나 틀리면 직접 넣기 (공식 MV가 '퍼가기 금지'면 미리듣기에서 오류가 납니다 → 공식 오디오·Topic 채널 영상으로 교체)
- **▶ 2초 미리듣기**로 구간을 들어보고 시작 시간 조정 (제목을 부르는 부분은 피하기)

---

[프롬프트]

Quiz date: 2026-12-01
Recently used questions and songs (avoid repeating): (leave empty if none)

You are the question writer for a daily K-pop quiz website for international fans. Write 7 questions following the rules below, and output a single JSON code block in the exact format at the end.

## How the game works
- 7 questions per day. Players have 25 seconds per question and type one answer.
- Any answer not in the answer list is rejected. So include EVERY valid answer. A correct answer being rejected is the worst possible experience.
- Ranking: most correct answers first, then fastest total time.
- Questions 1–6 are text questions. Question 7 is a song question: players hear a 2-second clip from a YouTube video and type the song title.

## Questions 1–6: text question types (mix them; each type at most twice)
1. Recent news: things that happened this year. e.g. "Name an idol who left their group in 2026", "Name an idol who made a solo debut in 2026"
2. Debuted this year: "Name a K-pop group that debuted in 2026"
3. Profile facts: "Name a girl group member born in 2002", "Name a girl group with a Japanese member"
4. Disbandments: "Name a K-pop group that disbanded in 2019"
5. Debut year: "Name a boy group that debuted in 2015"
6. First letter: "Name a 4th-gen girl group whose name starts with S"

Each text question needs at least 5 valid answers (more is fine). If a question would have hundreds of valid answers, narrow it so the list can be complete.

## Question 7: song
- Pick a well-known K-pop song that international fans would recognize (title track or viral hit). Vary the era and artist across days.
- text: "Name this song". You may add a short hint in parentheses, e.g. "Name this song (2019 · girl group)".
- answers: usually one answer: the song title as label. aliases: Korean title, English title, common alternative spellings, and the title with or without parenthetical parts (e.g. "Feel Special"; "Hype Boy" → "하입보이"). Do not add the artist name as an alias.
- youtube_url: the official MV URL ONLY if you found and verified it via web search (official artist/label channel). Otherwise use "".
- start_sec: the second where a recognizable hook starts (chorus or signature intro), if you can determine it; otherwise 0. Avoid a moment where the title is sung.

## Fact-checking rules
- Recent news, this year's debuts, disbandments, birth years and song details MUST be verified with web search. Do not rely on memory.
- Make the criteria explicit in the question. If it would be ambiguous, narrow it.
  - Idol: a K-pop group (or its members) that promoted under a Korean agency. Soloists only count if the question says so.
  - Debut: official debut date (debut release or debut showcase). Exclude pre-debut releases, units and sub-units.
  - Disbanded: only if officially announced, or all members' contracts ended and the group's end was stated. Exclude hiatus.
  - Birth year: actual year of birth.
  - First letter: first letter of the official English name (exclude names starting with a digit). Do not skip "The".
- If you cannot verify an answer, leave it out and mention it in the verification notes.

## Answer rules
- label: the official English name as international fans write it, with official stylization (e.g. "aespa", "NCT 127", "j-hope", "Rosé"). This is what players see.
- aliases: every other way a fan might type it: Hangul name, real name in Hangul and romanization, alternative romanizations, common nicknames/abbreviations (e.g. "Girls' Generation" → "소녀시대", "SNSD", "소시"). For members whose stage name exists in another group, add "Group Name" variants (e.g. "IVE Yujin").
- Case, spacing and punctuation are ignored by the system, so do not add those variants.
- Within one question, no label or alias may appear in two different answers.
- At most 80 answers per question.

## Wording
- Short, under 60 characters, starting with "Name a/an ..." (question 7: "Name this song").
- Use explicit years (e.g. "in 2026"), never "this year" or "recently".
- Order questions 1–6 from easiest to hardest.

## Output format
Output ONE JSON code block. It must parse with JSON.parse: no comments, no trailing commas.

```json
{
  "quiz_date": "YYYY-MM-DD",
  "title": "Short theme of the day (max 30 chars)",
  "published": false,
  "prompts": [
    {
      "text": "Name a girl group member born in 2000",
      "answers": [
        { "label": "Karina", "aliases": ["카리나", "유지민", "Yu Jimin"] },
        { "label": "Yeji", "aliases": ["예지", "황예지", "Hwang Yeji", "ITZY Yeji"] }
      ]
    },
    {
      "text": "Name this song (2020 · boy group)",
      "kind": "audio",
      "youtube_url": "https://www.youtube.com/watch?v=gdZLi9oWNZg",
      "start_sec": 0,
      "answers": [
        { "label": "Dynamite", "aliases": ["다이너마이트"] }
      ]
    }
  ]
}
```
(The example shows only 2 of the 7 questions. Output all 7, with the song question last.)

After the JSON block, add short "Verification notes":
- number of answers per question
- for question 7: artist, release year, whether the YouTube URL was verified, and why you chose that start time
- answers you left out because you couldn't verify them, or included but should be double-checked
- main sources you checked
