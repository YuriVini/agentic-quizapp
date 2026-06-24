---
description: Build the Agentic QuizApp and walk the acceptance-criteria checklist, reporting PASS/FAIL per item with file references and a fix list.
---

# /verify — Acceptance verification

Verify the Agentic QuizApp against its acceptance criteria. Argument (optional): `$ARGUMENTS`
may be `build-only` (just run the build) or a single criterion id (e.g. `persistence`) to check
in isolation. If empty, run the full checklist.

The source of truth is **`specs/06-acceptance-criteria.md`**; data contracts are in
**`specs/02-data-contracts.md`**. Do not change contracts here — only verify and report.

## Step 1 — Build

Run `npm run build`. Capture the result. If it fails, report the errors verbatim, mark
**BUILD: FAIL**, and continue the checklist by static inspection where possible.

## Step 2 — Acceptance checklist

For each item: state **PASS** or **FAIL**, name the file(s)/route(s) that satisfy it, and for any
FAIL give a one-line concrete fix. Inspect `src/` and, where useful, run the dev server / preview.

1. **Build** — `npm run build` completes with no TypeScript or Vite errors.
2. **Home & navigation** — landing page lists the 3 categories (Agent Fundamentals, Prompt
   Engineering, Model Selection) and can start a quiz; routing between home / quiz / results /
   dashboard works (`App.tsx`, `src/features/home`).
3. **Mock API** — `getCategories()` and `getQuiz(categoryId)` exist in `src/api/quizApi.ts`, return
   the contract types, simulate 300–600ms latency, and have a reachable failure path.
4. **Quiz experience** — ≥5 questions per quiz, single correct answer, immediate correct/incorrect
   + explanation after answering, progress indicator ("Question X of N"), Retake button
   (`src/features/quiz`, `src/state/useQuizSession.ts`).
5. **Scoring & results** — total correct + percentage (`Math.round(score/total*100)`), feedback
   message via thresholds (>=90 "Excellent! 🎉" / >=70 "Good job! You are getting there!" /
   >=50 "Keep practicing!" / <50 "Needs review — give it another go!"), and a review of answers
   (`src/lib/scoring.ts`, `src/features/results`).
6. **Persistence** — attempts and profile persist across reload via Jotai `atomWithStorage` keys
   `"quizapp:attempts"` and `"quizapp:profile"` (`src/state/atoms.ts`).
7. **Data contracts honored** — `Option`, `Question`, `Category`, `Quiz`, `Answer`, `Attempt`,
   `Profile` match `specs/02-data-contracts.md` exactly (`src/types`).
8. **Content data** — `specs/quiz-content.json`: 3 categories, exactly 5 questions each, 4 options
   each, exactly one correct, every `correctOptionId` references an option in the same question.
9. **Engagement / dashboard** — optional username/profile, progress dashboard over past attempts,
   motivational/visual feedback (`src/features/dashboard`).
10. **Form validation + feedback** — username/profile validation with user-visible feedback
    (`src/lib/validation.ts`).
11. **Errors & edge cases** — API failure shows an error state; empty attempt history shows an
    `EmptyState`; retake resets the session; last question transitions to results; no crash on
    refresh.
12. **Styling** — consistent Tailwind styling across screens; shared components reused
    (`src/components`).
13. **Extensibility** — adding categories/questions requires editing only `specs/quiz-content.json`
    (no code changes); a placeholder/stub exists for the future "Create Your Own Quiz".

## Step 3 — Summary

End with a compact table: **criterion → PASS/FAIL**, a count of passes/fails, and a prioritized
fix list for any failures. If everything passes, state that the app meets the acceptance criteria.
