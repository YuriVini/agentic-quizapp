---
description: Orchestrate the full multi-agent build of the Agentic QuizApp — freeze contracts, dispatch data-layer + quiz-engine + ui-components subagents in parallel on disjoint directories, integrate, build, then run qa-reviewer and fix issues.
---

# /build — Multi-agent build orchestrator

You are the **orchestrator** for the Agentic QuizApp build. Drive the whole pipeline below.
Argument (optional): `$ARGUMENTS` may narrow the run (e.g. `data-layer`, `ui`, `qa-only`, `skip-qa`).
If empty, run the full pipeline.

The canonical contract is **`specs/02-data-contracts.md`** and the seed content is
**`specs/quiz-content.json`**. Every subagent MUST treat `specs/02-data-contracts.md` as the
single source of truth and MUST log its file changes + published interfaces in `COORDINATION.md`.

---

## Step 0 — Orient

1. Read `CLAUDE.md`, `COORDINATION.md`, and everything under `specs/` (especially
   `specs/02-data-contracts.md` and `specs/06-acceptance-criteria.md`).
2. Confirm the project scaffold exists (`package.json`, `vite.config.ts`, `tailwind.config.js`,
   `tsconfig.json`). If a clean Vite + React + TS scaffold is missing, create it first so the
   subagents have a place to write `src/` files.

## Step 1 — Freeze the contracts

1. Verify `specs/02-data-contracts.md` defines all data contracts exactly:
   `Option`, `Question`, `Category`, `Quiz`, `Answer`, `Attempt`, `Profile`.
2. Verify the Mock API surface is documented: `getCategories(): Promise<Category[]>` and
   `getQuiz(categoryId: string): Promise<Quiz>`, both with simulated latency and a failure path.
3. Verify the localStorage keys: `"quizapp:profile"` and `"quizapp:attempts"`.
4. Verify the scoring/feedback rules: `scoreAttempt`, `percentage = Math.round(score/total*100)`,
   and `feedbackFor` thresholds (>=90 / >=70 / >=50 / <50).
5. Sanity-check `specs/quiz-content.json`: 3 categories, exactly 5 questions each, 4 options each,
   exactly one correct, and every `correctOptionId` referencing an option id in the same question.
6. Mark the **Contracts** row in `COORDINATION.md` as `FROZEN`. **Do not edit contracts after this
   point.** If a subagent needs a contract change, it must stop and escalate to you.

## Step 2 — Dispatch the three implementation subagents IN PARALLEL

Send **one single message containing three Agent tool calls** so the subagents run concurrently.
Their directories are **disjoint** — there must be no file conflicts. Each subagent is told to read
`specs/02-data-contracts.md` plus its domain spec, implement only its directories, and append its
published interfaces + touched files to `COORDINATION.md`.

- **data-layer** → owns `src/types`, `src/data`, `src/api`, `src/state` (persistence atoms).
  - Read: `specs/02-data-contracts.md`, `specs/03-data-layer.md`, `specs/quiz-content.json`.
  - Deliver: `src/types/index.ts` (all contract types, single source of truth);
    `src/data/seed.ts` (imports `specs/quiz-content.json`, derives `Category.questionCount`);
    `src/api/quizApi.ts` (`getCategories`, `getQuiz`, 300–600ms latency, injectable failure mode);
    `src/state/atoms.ts` (`profileAtom` → `"quizapp:profile"`, `attemptsAtom` → `"quizapp:attempts"`
    via Jotai `atomWithStorage`).

- **quiz-engine** → owns `src/lib` and `src/state/useQuizSession.ts`.
  - Read: `specs/02-data-contracts.md`, `specs/04-quiz-engine.md`.
  - Deliver: `src/lib/scoring.ts` (`scoreAttempt`, `feedbackFor`); `src/lib/validation.ts`
    (profile/username validation + answer-selection guards); `src/state/useQuizSession.ts`
    (useReducer-based active-session hook: load quiz, select answer, reveal explanation, advance,
    finish → produce an `Attempt`). Import types from `src/types`. Do NOT touch `src/state/atoms.ts`.

- **ui-components** → owns `src/components`, `src/features/*`, `App.tsx`, `main.tsx`, routing, Tailwind.
  - Read: `specs/02-data-contracts.md`, `specs/05-ui-views.md`.
  - Deliver: shared `src/components` (`Button`, `Card`, `ProgressBar`, `OptionButton`, `Badge`,
    `EmptyState`); `src/features/home`, `src/features/quiz`, `src/features/results`,
    `src/features/dashboard`; `App.tsx` with `react-router-dom` v6 routes; `main.tsx`; `index.css`
    with Tailwind directives. Consume types from `src/types`, the API from `src/api/quizApi`, atoms
    from `src/state/atoms`, the session hook from `src/state/useQuizSession`, and scoring from
    `src/lib`. Use loading/error/empty states so the API failure path is visible.

While they run, do nothing that writes into their directories.

## Step 3 — Integrate & build

1. When all three return, reconcile imports across the boundaries (types, api, state, lib).
2. Run `npm install` if needed, then `npm run build`.
3. Fix integration errors (type mismatches, missing exports, route wiring). Keep the contracts
   frozen — adjust implementations to match the contract, never the other way around.
4. Re-run `npm run build` until it is green.

## Step 4 — Dispatch qa-reviewer

Unless `$ARGUMENTS` is `skip-qa`, dispatch the **qa-reviewer** subagent:

- Read `specs/06-acceptance-criteria.md` and `specs/02-data-contracts.md`.
- Run `npm run build` and walk the acceptance checklist (intuitive quiz UI; state/progress/scoring;
  persistence via localStorage; mock API fetch; start/finish/retake; form validation + user feedback;
  error and edge cases; consistent styling).
- Exercise edge cases: empty attempt history, API failure, retake resets session, refresh persists
  profile + attempts, percentage rounding, last-question → results transition.
- Report PASS/FAIL per criterion with concrete file references.

## Step 5 — Fix issues

For each FAIL, make the smallest correct fix in the **owning** directory, then re-run `npm run build`.
Repeat Steps 4–5 until every acceptance criterion passes.

## Step 6 — Update COORDINATION.md

Finalize `COORDINATION.md`: mark each phase `DONE`, list final published interfaces per domain,
record the build status, and note any follow-ups (e.g. the "Create Your Own Quiz" stretch stub).

---

**Guardrails**
- Subagents work on disjoint directories — never let two agents write the same file.
- `specs/02-data-contracts.md` is frozen after Step 1. Implementations conform to it.
- Exact names matter: types, `getCategories`/`getQuiz`, `quizapp:profile`/`quizapp:attempts`,
  feedback thresholds, `Math.round` percentage. Do not rename or improvise.
