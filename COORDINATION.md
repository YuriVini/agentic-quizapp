# COORDINATION.md — Shared Status Board

> **This file is the single shared status board for the multi-agent build.**
> **EVERY agent MUST update its own row before it starts working and again after it
> finishes (or reaches a stable checkpoint).** This is the only way the parallel agents
> stay aware of each other's changes: the three implementation agents work on **disjoint
> directories** and never read each other's source — they consume each other through the
> **published interfaces recorded here** plus the frozen contract in
> [`specs/02-data-contracts.md`](./specs/02-data-contracts.md).
>
> Protocol for every meaningful change:
> 1. **Read** this whole file (and re-read it whenever another agent reports a new
>    published interface).
> 2. **Set your status** in the Agent log (`pending` → `in-progress` → `blocked`/`done`).
> 3. **List the files you touched.**
> 4. **Publish the interface** you exposed — exported names + signatures — so other agents
>    can import it without reading your implementation.
> 5. **Log blockers / contract questions** under *Open questions / conflicts*.
>
> Rules of the road:
> - `specs/02-data-contracts.md` is **frozen** once the Contract status below says `FROZEN`.
>   Conform implementations to the contract; never edit the contract to match code.
> - If a contract change is truly unavoidable, **stop**, write it under *Open questions /
>   conflicts*, bump the contract **version**, and let the orchestrator re-freeze. Never
>   diverge silently.
> - Stay inside your assigned directories. Cross-directory needs go through the contract +
>   this board, not by editing another agent's files.

---

## Contract status

| Field | Value |
|---|---|
| Source of truth | [`specs/02-data-contracts.md`](./specs/02-data-contracts.md) |
| Seed content | [`specs/quiz-content.json`](./specs/quiz-content.json) |
| Frozen? | **FROZEN** ✅ — do not edit contracts after this point |
| Version | `v1` |
| Frozen by / at | orchestrator (`/build` Step 1) @ 2026-06-24 |

**Seed validated** ✅ — 3 categories (`agent-fundamentals`, `prompt-engineering`, `model-selection`),
exactly 5 questions each, 4 options each, exactly one correct, every `correctOptionId` resolves to an
option `id` in the **same** question, all question ids unique, `questionCount` matches.

**Scaffold integration constraints (read before writing `src/`):**
- `tsconfig.json` already has `resolveJsonModule: true` and includes `specs/quiz-content.json` →
  `data-layer` can `import rawContent from "../../specs/quiz-content.json"` directly. **Open question #1 RESOLVED.**
- **No `@` path alias is configured** (not in `tsconfig` or `vite.config.ts`). All agents use **relative
  imports** (`../types`, `../api/quizApi`, `../state/atoms`, `../lib/scoring`, etc.). Do not introduce `@/…`.
- **`src/main.tsx` already wraps `<App/>` in `<BrowserRouter>`.** `ui-components` MUST author `App.tsx`
  with `<Routes>`/`<Route>` only — **do NOT add a second `BrowserRouter`** (nested routers break routing).
- Build is strict: `noUnusedLocals` + `noUnusedParameters` are on. Don't leave unused imports/vars.

**Frozen invariants (do not drift):**

- **Types:** `Option`, `Question`, `Category`, `Quiz`, `Answer`, `Attempt`, `Profile`
  — declared once in `src/types`, imported everywhere else.
- **Mock API (`src/api/quizApi.ts`):** `getCategories(): Promise<Category[]>` and
  `getQuiz(categoryId: string): Promise<Quiz>` — both simulate ~300–600ms latency and both
  can reject for error-handling tests.
- **localStorage keys (Jotai `atomWithStorage`):** `"quizapp:profile"` → `Profile | null`;
  `"quizapp:attempts"` → `Attempt[]`.
- **Scoring (`src/lib/scoring.ts`):** `scoreAttempt(answers)` → `{ score, total, percentage }`
  with `percentage = Math.round(score / total * 100)`.
- **Feedback thresholds (`feedbackFor(percentage)`):** `>=90` `"Excellent! 🎉"`;
  `>=70` `"Good job! You are getting there!"`; `>=50` `"Keep practicing!"`;
  `<50` `"Needs review — give it another go!"`.

---

## Agent log

> Update **your** row before and after working. Keep "Published interface" terse but precise
> (exported names + signatures) — it is the contract other agents code against.

| Agent | Status | Files touched | Published interface | Notes |
|---|---|---|---|---|
| **contracts** (orchestrator) | **done** | `specs/02-data-contracts.md`, `specs/quiz-content.json`, this file | The frozen contract + seed (v1) | Contracts FROZEN v1 @ 2026-06-24. Seed validated. Scaffold constraints documented above (no `@` alias; `App.tsx` uses `<Routes>` only; strict unused checks). |
| **data-layer** | **done** | `src/types/index.ts`, `src/data/seed.ts`, `src/api/quizApi.ts`, `src/state/atoms.ts` | `src/types`: 7 contract types. `seed.ts`: `categories: Category[]`, `quizzes: Record<string,Quiz>` (derives `questionCount`, injects `categoryId`, load-time validation throws on malformed). `quizApi.ts`: `getCategories()`, `getQuiz(categoryId)` (300–600ms, structuredClone, rejects unknown id), `__setFailureRate(rate)`. `atoms.ts`: `profileAtom` (`quizapp:profile`), `attemptsAtom` (`quizapp:attempts`), `addAttemptAtom` (newest-first), `attemptCountAtom`, `bestPercentageAtom`. I7: custom `createJSONStorage` getItem try/catches corrupt JSON → default. | Clean tsc on its 4 files. |
| **quiz-engine** | **done** | `src/lib/scoring.ts`, `src/lib/validation.ts`, `src/state/useQuizSession.ts` | `scoring.ts`: `ScoreResult`, `scoreAttempt(answers)`, `feedbackFor(percentage)` (exact frozen strings), `feedbackToneFor(percentage)` (additive). `validation.ts`: `ValidationResult`, `validateUsername(raw)` (5 rules, exact msgs), `isAnswerCorrect(question, id)`. `useQuizSession.ts`: `UseQuizSession` view + `start/select/confirm/next/reset/finish`; `finish()` builds `Attempt` (crypto.randomUUID, ISO finishedAt), no storage writes; never imports atoms. | Clean tsc on its 3 files. |
| **ui-components** | **done** | `App.tsx`; `src/components/*` (Button, Card, ProgressBar, OptionButton, Badge, EmptyState, CategoryIcon, index.ts); `src/features/{home,quiz,results,dashboard}/*` | 6 shared components (+ `CategoryIcon` maps robot/sparkles/scale → glyph). Routes `/`, `/quiz/:categoryId`, `/results/:attemptId`, `/dashboard`, `*`→`/` (uses `<Routes>` only, no nested router). Pages: `HomePage`+`ProfileForm`, `QuizPage`, `ResultsPage`, `DashboardPage` (SVG sparkline). Loading/error/empty states throughout; finishing flow persists once via `addAttempt` then navigates. | Clean tsc; **⚠ ResultsPage review gap — see Open question #2.** |
| **qa-reviewer** | **done** | _(read-only; no files modified)_ | PASS/FAIL report per acceptance criterion — see review summary section below | VERDICT was **PASS WITH NITS** (2 blockers: D4, I8). Build green, 64/64 logic assertions pass. **Both blockers now FIXED by orchestrator (Step 5) and runtime-verified — see "Post-QA fixes" below. Re-verdict: PASS.** |
| **orchestrator** (post-QA fixes) | **done** | `src/features/results/ResultsPage.tsx`, `src/features/quiz/QuizPage.tsx`, `.claude/launch.json` | D4 + I8 fixes (in ui-components-owned dirs) | Applied the two QA fixes + a defensive fix (no infinite review-refetch loop on error; review resets on attempt change; retry affordance). Drove the full app in a real browser to confirm. |

---

## Open questions / conflicts

> Log blockers, contract questions, and any change you think is needed **outside** your
> directories here. Do not silently edit another agent's files or the frozen contract.

| # | Raised by | Topic | Detail | Status |
|---|---|---|---|---|
| 1 | data-layer | JSON import config | `resolveJsonModule` is already `true` in `tsconfig.json` and `specs/quiz-content.json` is in `include`. No config change needed — import directly. | **resolved** (orchestrator) |
| _…_ | | | | |

| 2 | ui-components | Results review depth | `Attempt.answers` stores only `{questionId, selectedOptionId, correct}`, so ResultsPage review showed just "Your answer: a" + correct/incorrect — **no prompt/option text/explanation** (fails D4 + spec 05 §5.3). **Resolution (no contract change):** ResultsPage now re-fetches the quiz via `getQuiz(attempt.categoryId)` (lazy, on review open; loading/error/retry states) and renders full review — prompt + all options in `OptionButton` reveal mode (✓ correct / ✗ chosen-wrong / muted) + explanation. | **RESOLVED** ✅ fixed & runtime-verified |

**Integrated build:** `npm run build` → GREEN (tsc + vite, 60 modules, first try). |

---

## QA Review — 2026-06-24

**VERDICT: PASS WITH NITS** — Build is green; all 64 logic/seed assertions pass; most exit-gate sections clear. Two blocker findings remain for the `ui-components` agent.

### Blockers (exit-gate items that FAIL)

| # | Criterion | Severity | File | What's wrong | Fix |
|---|---|---|---|---|---|
| 1 | **D4** — review previous answers | major | `src/features/results/ResultsPage.tsx` (AnswerRow) | `AnswerRow` shows only the raw option ID (`"a"`, `"b"`, etc.) plus correct/incorrect. No question prompt text, no option text, and no explanation are rendered. The spec requires "per-question view: your pick vs. correct answer + explanation". Already flagged in Open question #2. | `ResultsPage` must re-fetch the quiz via `getQuiz(attempt.categoryId)` (track as local state: loading/error/success), then in each `AnswerRow` cross-reference `answer.questionId` → question, look up `answer.selectedOptionId` → option text, and `question.correctOptionId` → correct option text. Render question prompt, both option texts, and `question.explanation` beneath. |
| 2 | **I8** — retake resets cleanly | major | `src/features/quiz/QuizPage.tsx` lines 196–204 | The in-quiz "Retake" button calls `session.reset()` then `navigate(\`/quiz/${categoryId}\`)`. Because React Router v6 reuses the same component instance when navigating to the same route, `startedQuizId.current` still holds the old categoryId. The start-guard (line 61: `if (startedQuizId.current === quiz.categoryId) return`) therefore blocks `start()` from being called again. The session stays in "idle" status and the user sees an infinite loading spinner with no way to continue. | Before `navigate(...)`, add `startedQuizId.current = null;` to clear the guard. One-line fix. (Note: retake from the ResultsPage works correctly because it navigates from a different route, causing a fresh mount.) |

### Per-agent action list

- **ui-components**: fix the two blockers above.
  - D4: add quiz re-fetch in `ResultsPage` and enrich `AnswerRow` with full question/option/explanation text.
  - I8: add `startedQuizId.current = null;` before the `navigate()` call in the Retake `onClick` handler inside `QuizPage`.

### Exit-gate pass/fail summary (A, C, D, E, H, I)

- A (Build & health): ALL PASS
- C (Quiz experience): ALL PASS
- D (Scoring & results): D1/D2/D3/D5 PASS; **D4 FAIL** → **FIXED ✅**
- E (Persistence & data): ALL PASS
- H (Form validation): ALL PASS
- I (Edge cases): I1/I2/I3/I4/I5/I6/I7 PASS; **I8 FAIL** → **FIXED ✅**

---

## Post-QA fixes (orchestrator, Step 5) — 2026-06-24

Both QA blockers fixed in the `ui-components`-owned directories, contracts untouched. Then the
running app was driven end-to-end in a real browser (Vite dev server) to verify behaviour, not
just the type-check.

**D4 — full answer review** · `src/features/results/ResultsPage.tsx`
- `ResultsPage` now lazily re-fetches the quiz via `getQuiz(attempt.categoryId)` the first time the
  user opens "Review Answers" (deterministic seed ⇒ ids match the stored answers). Each question
  renders its prompt, all four options in `OptionButton` reveal mode (✓ correct / ✗ chosen-wrong /
  muted) and the explanation. Loading spinner + error card **with Retry**; graceful fallback to the
  compact summary if a question can't be matched.
- Defensive: fetch fires only from the `idle` state (a failed fetch settles on `error` instead of
  retrying forever); review resets when the `:attemptId` param changes (re-review from the dashboard).
- **Runtime-verified:** review shows 5 cards, each with prompt + 4 options (✓ on the correct one) +
  explanation.

**I8 — mid-quiz retake** · `src/features/quiz/QuizPage.tsx`
- The in-quiz "Retake" button now clears `startedQuizId.current = null` (and `finalizedAttempt.current`)
  before `navigate()`, so the same-route navigation re-fires the start effect instead of leaving the
  session stuck `idle` on an infinite spinner.
- **Runtime-verified:** answering to "Question 2 of 5" then clicking mid-quiz Retake returns to a fresh
  "Question 1 of 5", Confirm disabled, no leftover answers — no spinner hang.

**End-to-end runtime checks performed (real browser):** home lists 3 categories + counts + "Create
Your Own Quiz" placeholder · quiz progress "Question N of 5" + progressbar · Confirm gated on selection ·
correct/incorrect reveal + locked options + explanation · finish → `/results/:id` with score `1/5`,
`20%`, `"Needs review — give it another go!"` · full review (D4) · mid-quiz retake (I8) · dashboard
tiles + SVG sparkline + history table · profile persists across reload (`Welcome back, Ada_99!`) +
attempts persist · unknown category → error + Back to Home · username validation inline errors
(`only letters…`, `at least 2…`) with `aria-invalid`, invalid input not persisted. Final
`npm run build` → GREEN.

---

## Integration checklist

> The orchestrator works this list in `/build` Step 3 (integrate & build) and Step 5 (fix).
> Check an item only when it is verified green.

- [x] `specs/02-data-contracts.md` frozen; Contract status above says `FROZEN` + version bumped.
- [x] `specs/quiz-content.json` validated: 3 categories, exactly 5 questions each, 4 options each,
      exactly one correct, every `correctOptionId` references an option id in the **same** question.
- [x] `src/types` exports all 7 contract types; every other module imports types from there
      (no duplicate local type declarations).
- [x] `src/data` imports the seed JSON as typed `Quiz[]` and derives `Category.questionCount`
      from the real questions (no hard-coded counts).
- [x] `src/api/quizApi.ts` exposes `getCategories` + `getQuiz`, both with ~300–600ms latency;
      failure-simulation switch (`__setFailureRate`) documented in the Agent log and exercised by QA.
- [x] `getQuiz` rejects with a clear `Error` for an unknown `categoryId` (runtime-verified: I6).
- [x] `src/state/atoms.ts` uses keys `"quizapp:profile"` and `"quizapp:attempts"` exactly,
      with safe fallback to defaults when stored JSON is missing/corrupt (I7 custom storage guard).
- [x] `useQuizSession` drives the active session (load → select → reveal explanation → advance →
      finish → produce an `Attempt`) and does not touch `src/state/atoms.ts`.
- [x] `scoreAttempt` + `feedbackFor` match the frozen rules and thresholds (incl. `Math.round`).
- [x] UI consumes the published interfaces only (types, api, atoms, session hook, lib) — no
      cross-agent file reads, no contract drift.
- [x] Loading / empty / error states are visible (API failure path shows an error UI;
      empty attempt history shows `EmptyState`).
- [x] Routing wired: Home → Quiz → Results → Dashboard, with working nav and Retake (incl. mid-quiz, I8).
- [x] `npm install` clean; `npm run build` green (type-check + production build).
- [x] Acceptance criteria in `specs/06-acceptance-criteria.md` all PASS (D4 + I8 fixed & re-verified).
- [x] "Create Your Own Quiz" placeholder present (disabled) for the future stretch.
- [x] Final pass: every Agent log row `done`, all phases marked `DONE`, build status recorded.
