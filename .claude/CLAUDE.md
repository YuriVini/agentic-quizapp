# CLAUDE.md — Agentic React: QuizApp

Project memory for Claude Code. Read this first, every session.

## What we are building

An **AI Development Quiz App** — an educational product where users test and reinforce
understanding of AI software-development concepts (agent design, prompt engineering,
workflow automation, model selection). It must feel like a complete, extensible product,
not a demo.

**Core user flow:** quiz selection → pick a category → quiz begins → select answer →
see correct/incorrect + explanation → next question → final results → review answers or retake.

**Core features (must ship):**
- Home with a list of categories; start a quiz immediately; nav between home / quiz / results.
- Quiz: ≥5 multiple-choice questions, one correct answer; immediate correct/incorrect +
  explanation after answering; progress indicator ("Question 3 of 5"); Retake button.
- Scoring & results: total correct + percentage; performance feedback; persisted attempt
  history; review of previous answers.
- Persistence: quiz content from seed JSON; user progress in `localStorage` via Jotai.
- Engagement: optional username/profile; simple dashboard of progress over time.
- Content expansion: add categories/questions **without code changes** (edit the seed JSON).
- A `Create Your Own Quiz` placeholder for the future.

## Challenge constraints (non-negotiable)

- **One continuous take, max 60 minutes.** Move fast; keep changes small and verifiable.
- **AI is the primary developer (~80%+ of code AI-generated).** Iterate by prompting, not
  manual editing. Prefer agent-like workflows.
- **No external resources except official docs.** No copy-pasting from random sites.
- The submitted zip must include `.chat-history` / interaction logs and exclude `node_modules`.

## Frozen stack — do not substitute

- Build: **Vite + React 18 + TypeScript** (strict mode).
- Styling: **Tailwind CSS**.
- State: **Jotai** (`atomWithStorage` for persisted state) + a `useReducer`-based
  `useQuizSession` hook for the active quiz session.
- Routing: **react-router-dom v6**.
- Mock API: async TS module under `src/api` that reads seeded content
  (`src/data` → imports `specs/quiz-content.json`), simulates ~300–600ms latency, and can
  reject to exercise error handling.
- Persistence: browser `localStorage` via Jotai `atomWithStorage`.
- No backend server required. A tiny Express server is **optional stretch only**.

Do **not** add unrelated dependencies. If you think a new dep is needed, justify it in
`COORDINATION.md` first.

## Contract source of truth — freeze before parallel work

`specs/02-data-contracts.md` is the **single source of truth** for all TypeScript types,
the Mock API surface, `localStorage` keys, and scoring/feedback rules. It MUST be frozen
**before** any parallel implementation begins. Every agent honors it exactly — same type
names, file paths, API names, keys, and thresholds. If a contract must change, update
`specs/02-data-contracts.md` first and announce it in `COORDINATION.md`; never diverge silently.

Key contracts (full detail in `specs/02-data-contracts.md`):

- Types: `Option`, `Question`, `Category`, `Quiz`, `Answer`, `Attempt`, `Profile`.
- Mock API (`src/api/quizApi.ts`):
  `getCategories(): Promise<Category[]>` and `getQuiz(categoryId: string): Promise<Quiz>` —
  both simulate latency and both can reject.
- `localStorage` keys: `"quizapp:profile"` → `Profile | null`; `"quizapp:attempts"` → `Attempt[]`.
- Scoring (`src/lib/scoring.ts`): `scoreAttempt(answers)` →
  `{ score, total, percentage }` with `percentage = Math.round(score/total*100)`.
- Feedback thresholds: ≥90 `"Excellent! 🎉"`; ≥70 `"Good job! You are getting there!"`;
  ≥50 `"Keep practicing!"`; <50 `"Needs review — give it another go!"`.

## Multi-agent workflow

1. **Freeze contracts** — confirm `specs/02-data-contracts.md` is complete and stable.
2. **Three implementation subagents in parallel**, on **disjoint directories** (no file conflicts):
   - `data-layer` → `src/types`, `src/data`, `src/api`, `src/state` (persistence atoms).
   - `quiz-engine` → `src/lib` (scoring/feedback/validation), `src/state/useQuizSession` hook,
     quiz flow logic.
   - `ui-components` → `src/components`, `src/features/*`, `App.tsx`, routing, Tailwind styling.
3. **`qa-reviewer`** — verifies acceptance criteria, runs the build, checks edge cases.

Subagents must stay inside their assigned directories. Cross-directory needs go through the
frozen contract, not by editing another agent's files.

## COORDINATION.md protocol

`COORDINATION.md` is the shared status board. **Every agent**, on every meaningful change:

- Logs the **files it touched**.
- Publishes the **interfaces it exposed** (exported names + signatures) so other agents can
  consume them without reading the implementation.
- Notes any **blockers** or contract questions.

Read `COORDINATION.md` before starting and after another agent reports a published interface.

## Coding conventions

- TypeScript **strict**; no `any` unless justified inline.
- **Functional components** + hooks only. No class components.
- Tailwind utility classes for styling; shared primitives live in `src/components`
  (Button, Card, ProgressBar, OptionButton, Badge, EmptyState).
- `src/types` is the only place TS domain types are declared — import from there.
- Keep diffs small and focused. Handle loading, empty, and error states explicitly.
- Validate user input (e.g. username) and give clear feedback.

## Commands

- `npm run dev` — start the Vite dev server.
- `npm run build` — type-check + production build. **Run this to verify before declaring done.**
- `npm run preview` — preview the production build.

## Definition of done (per change)

Build passes (`npm run build`), the touched feature works in `npm run dev`, edge cases
(empty history, API failure, last question) are handled, and `COORDINATION.md` is updated.
Keep it small, verify, log it.
