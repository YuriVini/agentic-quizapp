# 01 — Architecture

> **Status:** Frozen. The stack, folder layout, data flow, routing table, and commands below are the
> binding reference for all implementation agents. Type/interface details live in
> [`02-data-contracts.md`](./02-data-contracts.md) and are the single source of truth for shapes.

## 1. Stack (frozen) & rationale

| Concern | Choice | Why |
|---|---|---|
| Build/dev | **Vite + React 18 + TypeScript** | Fast HMR, zero-config TS, tiny footprint; ideal for a 60-min build. |
| Styling | **Tailwind CSS** | Utility-first, consistent look without bespoke CSS; quick to compose. |
| Global/persisted state | **Jotai** + `atomWithStorage` | Minimal atomic state; `atomWithStorage` gives localStorage persistence for free. |
| Active-quiz state | **`useReducer`-based `useQuizSession` hook** | A quiz session is a state machine (answer → reveal → next → finish); a reducer keeps transitions explicit and testable, and is intentionally *not* persisted. |
| Routing | **react-router-dom v6** | Declarative routes for Home/Quiz/Results/Dashboard. |
| Mock API | **async TS module** (`src/api/quizApi.ts`) | Satisfies the "mock API" requirement with no server; simulates latency and failure. |
| Persistence | **browser localStorage** via Jotai | Profile + attempt history survive reloads/sessions. |
| Backend | **none required** | The mock API module is the backend. *Stretch only:* a tiny Express server. |

**Division of state — read this twice.**
- **Persisted, app-wide → Jotai atoms** (`profile`, `attempts`). Outlives the page.
- **Ephemeral, per-quiz → `useQuizSession` reducer**. Current question index, chosen option, whether
  the answer is revealed, the running list of answers. A mid-quiz refresh intentionally resets the
  session (see [`06-acceptance-criteria.md`](./06-acceptance-criteria.md), refresh edge case) while
  finished attempts remain in `attempts`.

## 2. Source folder layout

> Generated **during** the recorded build by the implementation subagents. Not pre-created in the
> template. Directories are **disjoint per agent** to avoid file conflicts (see CLAUDE.md / COORDINATION.md).

```
agentic-quizapp/
├── specs/                      # frozen product + contract docs (this folder)
│   └── quiz-content.json       # seed content: 3 categories × 5 questions
├── src/
│   ├── types/                  # [data-layer] single source of truth for TS types
│   │   └── index.ts            #   Option, Question, Category, Quiz, Answer, Attempt, Profile
│   ├── data/                   # [data-layer] seed import (imports specs/quiz-content.json)
│   │   └── seed.ts
│   ├── api/                    # [data-layer] mock API
│   │   └── quizApi.ts          #   getCategories(), getQuiz(categoryId)
│   ├── state/                  # [data-layer + quiz-engine]
│   │   ├── atoms.ts            #   [data-layer] profileAtom, attemptsAtom (atomWithStorage)
│   │   └── useQuizSession.ts   #   [quiz-engine] useReducer session hook
│   ├── lib/                    # [quiz-engine]
│   │   ├── scoring.ts          #   scoreAttempt(), feedbackFor()
│   │   └── validation.ts       #   username validation, content integrity checks
│   ├── features/               # [ui-components] route-level screens
│   │   ├── home/               #   category list, start quiz, "Create Your Own Quiz" stub
│   │   ├── quiz/               #   question view, options, feedback, progress
│   │   ├── results/            #   score, feedback message, review, retake
│   │   └── dashboard/          #   username, attempt history, progress over time
│   ├── components/             # [ui-components] shared UI primitives
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── ProgressBar.tsx
│   │   ├── OptionButton.tsx
│   │   ├── Badge.tsx
│   │   └── EmptyState.tsx
│   ├── App.tsx                 # [ui-components] routes + nav shell
│   ├── main.tsx                # [ui-components] React/Jotai/Router bootstrap
│   └── index.css               # [ui-components] Tailwind directives + base styles
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
└── vite.config.ts
```

`[data-layer]`, `[quiz-engine]`, `[ui-components]` mark which build subagent owns each path.

## 3. Data flow

```
specs/quiz-content.json
        │  (compile-time import)
        ▼
   src/data/seed.ts ──────────────► src/api/quizApi.ts
                                        │  async + simulated latency (~300–600ms)
                                        │  can reject (simulated failure)
                                        ▼
                          src/features/* (views call the API)
                                        │
              ┌─────────────────────────┼─────────────────────────┐
              ▼                         ▼                          ▼
   useQuizSession (reducer)     src/lib/scoring.ts          Jotai atoms (state/atoms.ts)
   ephemeral quiz state         score + feedback            profileAtom / attemptsAtom
              │                         │                          │  atomWithStorage
              └──────── on finish ──────┴──────────────────────────┤
                        build Attempt, push to attemptsAtom         ▼
                                                              localStorage
                                                       "quizapp:profile"
                                                       "quizapp:attempts"
```

- **Read path:** views call `getCategories()` / `getQuiz(categoryId)`; data originates from the JSON seed.
- **Session path:** `useQuizSession` drives the active quiz; it does not touch localStorage.
- **Write path:** on finish, `scoreAttempt(answers)` produces `{score, total, percentage}`, the view
  assembles an `Attempt`, and pushes it into `attemptsAtom`, which `atomWithStorage` persists.
- **Persistence keys** (Jotai `atomWithStorage`): `quizapp:profile` → `Profile | null`,
  `quizapp:attempts` → `Attempt[]`.

## 4. Routing table (react-router-dom v6)

| Path | Screen | Source | Notes |
|---|---|---|---|
| `/` | Home / category list | `src/features/home` | Landing page; cards start a quiz. |
| `/quiz/:categoryId` | Active quiz | `src/features/quiz` | Loads quiz via `getQuiz(categoryId)`; drives `useQuizSession`. |
| `/results/:attemptId` | Results for a finished attempt (read by id) | `src/features/results` | Score, feedback, review, retake. |
| `/dashboard` | Progress dashboard | `src/features/dashboard` | Username, attempt history, progress over time. |
| `*` | Not-found fallback | `src/features/home` (or a small NotFound) | Redirect/CTA back to Home. |

Navigation between Home / Quiz / Results / Dashboard is always available from the nav shell in `App.tsx`.

**Edge behaviour:** an unknown `:categoryId` makes `getQuiz` reject → the quiz view shows an error
state with a retry and a link home (see [`06-acceptance-criteria.md`](./06-acceptance-criteria.md)).

## 5. Data-driven content (no code changes to expand)

- All quiz content lives in **`specs/quiz-content.json`**, imported by `src/data/seed.ts` and served by
  `src/api/quizApi.ts`. Adding a category or question = editing JSON only.
- Each `Category.questionCount` must equal the number of questions for that category in the seed;
  `src/lib/validation.ts` provides an integrity check (every `correctOptionId` references an option id
  within the same question; ids are unique) so bad content fails loudly rather than silently.
- The UI renders categories and questions generically from data — no category names are hard-coded in
  components. A new fourth category appears on Home automatically.
- **"Create Your Own Quiz"** is a disabled placeholder on Home, the seam where user-authored content
  would later be appended to the same data source.

## 6. Build / run commands

```bash
npm install        # install dependencies (run once)
npm run dev        # Vite dev server with HMR  → http://localhost:5173
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build locally for a final check
```

`npm run build` must complete with no TypeScript errors — it is part of the qa-reviewer gate in
[`06-acceptance-criteria.md`](./06-acceptance-criteria.md).
