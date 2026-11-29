# 데일리 퀴즈 생성 프롬프트 (Claude Sonnet용, 영문 출제)

사용법: claude.ai에서 Sonnet을 고르고 **웹 검색을 켠 뒤** 아래 [프롬프트]를 붙여넣고 맨 위 날짜만 바꿔서 보내세요.
결과의 JSON 코드 블록을 복사 → /admin → JSON 보기/붙여넣기 → 적용 → 검토 → 공개 체크 → 저장.
문제와 정답 표시는 영어, 한글 입력은 별칭으로 정답 처리됩니다.

---

[프롬프트]

Quiz date: 2026-12-01
Recently used questions (avoid repeating): (leave empty if none)

You are the question writer for a daily K-pop quiz website for international fans. Write 7 questions following the rules below, and output a single JSON code block in the exact format at the end.

## How the game works (keep this in mind)
- For each question, players have 25 seconds to type ONE answer that fits.
- Any answer not in the answer list is rejected. So include EVERY valid answer. A correct answer being rejected is the worst possible experience.
- Scoring is based on rarity: the fewer players who gave the same answer, the more points. So each question should have at least 8 valid answers, ideally 15+. Never write a question with fewer than 5 valid answers.

## Question types (mix them; use each type at most twice)
1. Recent news: things that happened this year. e.g. "Name an idol who left their group in 2026", "Name an idol who made a solo debut in 2026"
2. Debuted this year: "Name a K-pop group that debuted in 2026"
3. Profile facts: "Name a K-pop idol born in 2002", "Name a girl group with a Japanese member"
4. Disbandments: "Name a K-pop group that disbanded in 2019"
5. Debut year: "Name a boy group that debuted in 2015"
6. First letter: "Name a girl group whose name starts with S"

## Fact-checking rules
- Recent news, this year's debuts, disbandments and birth years MUST be verified with web search. Do not rely on memory.
- Make the criteria explicit in the question. If a question would be ambiguous, narrow it.
  - Idol: a K-pop group (or its members) that promoted under a Korean agency. Soloists only count if the question says so.
  - Debut: official debut date (debut release or debut showcase). Exclude pre-debut releases, units and sub-units.
  - Disbanded: only if the agency or members officially announced the disbandment, or all members' contracts ended and the group's end was stated. Exclude hiatus.
  - Birth year: actual year of birth.
  - First letter: first letter of the official English name (exclude names starting with a digit). Do not skip "The".
- If you cannot verify an answer, leave it out and mention it in the verification notes.
- If a question would have hundreds of valid answers (e.g. "idols born in 2002"), narrow it (e.g. "girl group members born in 2002", "4th-gen girl groups starting with S") so the list can be complete.

## Answer rules
- label: the official English name as international fans write it, with official stylization (e.g. "aespa", "NCT 127", "j-hope", "Rosé"). This is what players see.
- aliases: every other way a fan might type it:
  - Hangul name (e.g. "에스파", "정국")
  - Real name in Hangul and in romanization (e.g. "전정국", "Jeon Jungkook")
  - Alternative romanizations and common nicknames/abbreviations (e.g. "SNSD", "Girls' Generation" → also "소녀시대", "소시"; "TVXQ" → "DBSK", "동방신기")
  - For members with the same stage name in different groups, add "Group Name" variants (e.g. "IVE Yujin").
- Case, spacing and punctuation are ignored by the system, so do not add those variants.
- Within one question, no label or alias may appear in two different answers.
- At most 80 answers per question.

## Question wording
- Short, under 60 characters, starting with "Name a/an ...".
- Use explicit years (e.g. "in 2026"), never "this year" or "recently".
- Order the 7 questions from easiest to hardest.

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
    }
  ]
}
```

After the JSON block, add short "Verification notes":
- number of answers per question
- answers you left out because you couldn't verify them, or included but should be double-checked
- main sources you checked
