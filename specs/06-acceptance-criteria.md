# 06 — Acceptance Criteria (qa-reviewer checklist)

> **Status:** Frozen. This is the **qa-reviewer's checklist**. Every challenge acceptance criterion and
> every core feature maps below to (a) the responsible file/module and (b) how to verify it. Run the
> build, click the flow, then check each row. References:
> [`00-overview.md`](./00-overview.md) · [`01-architecture.md`](./01-architecture.md) ·
> [`02-data-contracts.md`](./02-data-contracts.md).

Legend for **Status**: `[ ]` not verified · `[x]` verified · `[!]` failing / needs fix.

## A. Build & project health

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| A1 | App builds with no TS errors | whole repo, `tsconfig.json` | `npm run build` exits 0 | `[ ]` |
| A2 | Dev server runs | `vite.config.ts`, `src/main.tsx` | `npm run dev` → app loads at `localhost:5173` | `[ ]` |
| A3 | Production build serves | `npm run preview` | full flow works against `dist/` | `[ ]` |
| A4 | Types are single source of truth | `src/types/index.ts` | all modules import shapes from here; no duplicate local redefinitions | `[ ]` |
| A5 | Contracts honored exactly | `02-data-contracts.md` | every interface field/name matches the contract doc | `[ ]` |

## B. Home & Navigation

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| B1 | Clear landing page | `src/features/home` | `/` shows product pitch + intent | `[ ]` |
| B2 | Lists 3 categories (title, description, count) | `src/features/home`, `getCategories()`, `src/components/Card` | three cards render: Agent Fundamentals, Prompt Engineering, Model Selection, each "5 questions" | `[ ]` |
| B3 | Start a quiz immediately | `src/features/home`, route `/quiz/:categoryId` | clicking a card navigates to the quiz and Q1 appears | `[ ]` |
| B4 | Nav between Home/Quiz/Results/Dashboard | `App.tsx` (nav shell) | nav links reachable from every screen | `[ ]` |

## C. Quiz Experience

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| C1 | ≥5 MC questions per quiz, one correct | `specs/quiz-content.json`, `getQuiz()` | each category serves exactly 5 questions, 4 options, one `correctOptionId` | `[ ]` |
| C2 | Immediate correct/incorrect after answering | `src/features/quiz`, `useQuizSession` | selecting an option reveals right/wrong styling instantly | `[ ]` |
| C3 | Explanation shown after answering | `src/features/quiz` (renders `question.explanation`) | explanation text appears post-answer | `[ ]` |
| C4 | Progress indicator "Question N of M" | `src/features/quiz`, `src/components/ProgressBar` | counter + bar update each question | `[ ]` |
| C5 | "Next" advances; last question → Results | `useQuizSession`, route `/results/:attemptId` | Next moves forward; after Q5 you land on Results | `[ ]` |
| C6 | Retake button | `src/features/results` (and/or quiz) | Retake starts a fresh session for the same category | `[ ]` |
| C7 | Can't double-answer a question | `useQuizSession` (reducer guards) | once answered, options lock until Next | `[ ]` |

## D. Scoring & Results

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| D1 | Total correct + percentage | `src/lib/scoring.ts` (`scoreAttempt`) | `percentage === Math.round(score/total*100)` shown on Results | `[ ]` |
| D2 | Performance feedback message | `src/lib/scoring.ts` (`feedbackFor`) | ≥90 "Excellent! 🎉"; ≥70 "Good job! You are getting there!"; ≥50 "Keep practicing!"; <50 "Needs review — give it another go!" | `[ ]` |
| D3 | Past scores stored | `src/state/atoms.ts` (`attemptsAtom`), key `quizapp:attempts` | finishing a quiz appends an `Attempt` | `[ ]` |
| D4 | Review previous answers | `src/features/results` (and dashboard) | per-question view: your pick vs. correct + explanation | `[ ]` |
| D5 | Attempt shape correct | `src/types/index.ts` `Attempt` | has id, categoryId, categoryTitle, score, total, percentage, answers[], startedAt, finishedAt | `[ ]` |

## E. Persistence & Data

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| E1 | Quiz content stored as data | `specs/quiz-content.json` → `src/data/seed.ts` | content is JSON, not hard-coded in components | `[ ]` |
| E2 | Mock API fetches quiz data | `src/api/quizApi.ts` | `getCategories()` / `getQuiz()` are async, simulate ~300–600ms latency | `[ ]` |
| E3 | Expandable without code changes | `specs/quiz-content.json`, generic rendering | add a 4th category in JSON → it appears on Home with no component edits | `[ ]` |
| E4 | Scores/history persist across sessions | `atomWithStorage`, keys `quizapp:profile`, `quizapp:attempts` | reload browser → attempts and username still present | `[ ]` |
| E5 | Content integrity | `src/lib/validation.ts` | every `correctOptionId` matches an option id in the same question; ids unique; `questionCount` matches | `[ ]` |

## F. User Engagement

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| F1 | Optional username/profile | `src/features/home`, `src/state/atoms.ts` (`profileAtom`) | can set a username on Home; quiz still works without one | `[ ]` |
| F2 | Dashboard of progress over time | `src/features/dashboard` | shows attempts ordered by date + a trend (e.g. percentage over attempts) | `[ ]` |
| F3 | Motivational / visual feedback | `src/components/Badge`, `feedbackFor` | results and dashboard show encouraging messaging + visual cue | `[ ]` |

## G. Content Expansion

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| G1 | Add categories/questions without refactor | `specs/quiz-content.json`, `src/data` | editing JSON is sufficient (see E3) | `[ ]` |
| G2 | "Create Your Own Quiz" placeholder | `src/features/home` | a clearly-disabled "coming soon" entry point exists | `[ ]` |

## H. Form validation & user feedback

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| H1 | Username validation | `src/lib/validation.ts`, `src/features/home` | empty/whitespace/too-long username rejected with a clear inline message | `[ ]` |
| H2 | Must answer before "Next" | `src/features/quiz`, `useQuizSession` | Next is disabled/blocked until an option is selected | `[ ]` |
| H3 | Visible feedback on every action | `src/components/*` | selection, correctness, loading, and errors all have visible UI feedback | `[ ]` |

## I. Error & edge cases

| # | Edge case | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| I1 | **API failure** | `src/api/quizApi.ts` (simulated reject), `src/features/quiz` | trigger the failure path → error state with Retry + link Home, no crash | `[ ]` |
| I2 | **Loading state** | `src/features/quiz`, `src/features/home` | during the ~300–600ms latency a loading indicator shows | `[ ]` |
| I3 | **Empty history** | `src/features/dashboard`, `src/components/EmptyState` | brand-new user sees a friendly empty state, not a blank/broken page | `[ ]` |
| I4 | **Refresh mid-quiz** | `useQuizSession` (ephemeral by design) | reloading during a quiz resets the session cleanly (no half-state crash); finished attempts persist | `[ ]` |
| I5 | **Invalid username** | `src/lib/validation.ts` | see H1; invalid input never persists to `profileAtom` | `[ ]` |
| I6 | **Unknown categoryId in URL** | route `/quiz/:categoryId`, `getQuiz()` | bad id → error state (not a blank screen), link back Home | `[ ]` |
| I7 | **Corrupt/missing localStorage** | `src/state/atoms.ts` | malformed stored JSON degrades gracefully (falls back to default, no crash) | `[ ]` |
| I8 | **Retake resets cleanly** | `src/features/results`, `useQuizSession` | Retake yields a fresh session (index 0, no leftover answers) | `[ ]` |

## J. Styling & overall quality

| # | Criterion | Responsible file/module | How to verify | Status |
|---|---|---|---|---|
| J1 | Basic consistent styling | Tailwind, `src/components/*`, `src/index.css` | shared primitives reused; consistent spacing/colors across screens | `[ ]` |
| J2 | Intuitive quiz UI | `src/features/*` | a first-time user can complete the full flow without guidance | `[ ]` |
| J3 | Responsive enough | Tailwind utilities | usable at narrow and wide widths | `[ ]` |

## K. Submission

| # | Criterion | How to verify | Status |
|---|---|---|---|
| K1 | Zip excludes `node_modules` | inspect zip contents | `[ ]` |
| K2 | `.chat-history` / interaction logs included | present in the submitted zip | `[ ]` |
| K3 | Specs present | `specs/` included so the build is reproducible/extensible | `[ ]` |

---

**qa-reviewer exit gate:** every row in **A**, **C**, **D**, **E**, **H**, and **I** must be `[x]`.
Any `[!]` is a blocker; log it in `COORDINATION.md` with the owning subagent (`data-layer`,
`quiz-engine`, or `ui-components`) so it routes to the right fix.
