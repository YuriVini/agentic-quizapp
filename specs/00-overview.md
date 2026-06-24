# 00 — Product Overview

> **Status:** Frozen reference for the build. Implementation agents read this for *what* we are
> building and *why*; the binding *how* lives in [`01-architecture.md`](./01-architecture.md) and
> [`02-data-contracts.md`](./02-data-contracts.md).

## 1. What is it

**Agentic Quiz App** is an educational web product that lets a learner test and reinforce their
understanding of **AI software development** through short, focused multiple-choice quizzes.

Three curated quiz categories ship with the product:

| Category | `id` | What it covers |
|---|---|---|
| **Agent Fundamentals** | `agent-fundamentals` | Agent design, tool use, planning/acting loops, autonomy |
| **Prompt Engineering** | `prompt-engineering` | Prompt structure, context, few-shot, instruction design |
| **Model Selection** | `model-selection` | Choosing models, capability/cost/latency trade-offs |

Each category is a quiz of **exactly 5 questions**, each with **4 options**, **one correct answer**,
and a **written explanation** shown after answering. Content lives in
[`specs/quiz-content.json`](./quiz-content.json) and is served through a mock API, so the catalogue
can grow **without code changes**.

## 2. Target user

A **junior developer learning to build with AI** — someone who has heard terms like *agent*,
*prompt engineering*, and *model selection* and wants quick, low-stakes practice to check and solidify
their mental model. They want: fast feedback, a clear explanation of *why* an answer is right, and a
sense of progress over time.

## 3. Goals

- **Learn by doing.** Immediate correct/incorrect feedback plus an explanation after every answer.
- **Feel complete and polished.** A real product feel: landing page, navigation, results, history.
- **Track progress.** Persisted attempt history and a simple dashboard, surviving page reloads.
- **Be extensible.** New categories and questions are pure data; "Create Your Own Quiz" is stubbed
  for the future.
- **Be robust.** Handle the empty states, the API failures, the invalid input, the mid-quiz refresh.

## 4. Full user flow

```
Home (category list)
   │  pick a category
   ▼
Quiz begins  ── progress indicator "Question 3 of 5"
   │  select an answer
   ▼
Feedback     ── correct / incorrect + explanation, "Next" appears
   │  repeat until last question answered
   ▼
Results      ── score + percentage + performance feedback message
   │           ├─ Review answers (per-question, your pick vs. correct)
   │           ├─ Retake quiz  ──────────────► Quiz begins (same category, fresh session)
   │           └─ Back to Home
   ▼
Dashboard    ── optional username, attempt history, progress over time
```

Routing that backs this flow is defined in [`01-architecture.md` §Routing](./01-architecture.md).

## 5. Core features (grouped) and where they live

### Home & Navigation
- Clear landing page with the product pitch and a list of categories (title, description, question count).
- Start a quiz immediately from a category card.
- Persistent navigation between Home / Quiz / Results / Dashboard.
- **Lives in:** `src/features/home`, `src/components` (`Card`, `Button`, `Badge`), `App.tsx` (routing/nav).

### Quiz Experience
- ≥5 multiple-choice questions per quiz (ships with exactly 5), one correct answer each.
- Immediate correct/incorrect + explanation after answering.
- Progress indicator ("Question 3 of 5").
- Retake button.
- **Lives in:** `src/features/quiz`, `src/state` (`useQuizSession`), `src/components`
  (`OptionButton`, `ProgressBar`), `src/api/quizApi.ts` (`getQuiz`).

### Scoring & Results
- Total correct + percentage.
- Performance feedback (Excellent / Good job / Keep practicing / Needs review).
- Store past scores & attempt history.
- Review previous quizzes and answers.
- **Lives in:** `src/features/results`, `src/lib/scoring.ts` (`scoreAttempt`, `feedbackFor`),
  `src/state/atoms.ts` (`attemptsAtom`).

### Persistence & Data
- Quiz content + user progress stored (JSON seed + localStorage).
- Quizzes updatable/expandable without code changes (edit `specs/quiz-content.json`).
- Scores/history persist across sessions.
- **Lives in:** `specs/quiz-content.json` → `src/data` → `src/api/quizApi.ts`;
  `src/state/atoms.ts` (Jotai `atomWithStorage`, keys `quizapp:profile`, `quizapp:attempts`).

### User Engagement
- Optional username/profile to track results.
- Simple dashboard of progress over time.
- Motivational messages / visual feedback.
- **Lives in:** `src/features/dashboard`, `src/state/atoms.ts` (`profileAtom`),
  `src/lib/scoring.ts` (`feedbackFor`), `src/components` (`Badge`, `EmptyState`).

### Content Expansion
- Add categories/questions without major refactors (data-driven via JSON seed).
- Placeholder for future **"Create Your Own Quiz"**.
- **Lives in:** `specs/quiz-content.json`, `src/data`; a disabled "Create Your Own Quiz" entry point
  in `src/features/home`.

## 6. Stretch features (optional)

These are *not required* for acceptance but the architecture leaves room for them:

- **Randomized question order** — shuffle in `useQuizSession` on session start.
- **Learn Mode** — show explanations before answering (a flag on the quiz session).
- **Leaderboard** — derive from `attemptsAtom`; ranks best percentage per category.
- **Daily/weekly challenge** — pick a deterministic category by date in `src/features/home`.

Each is additive and maps to an existing module, so none requires a refactor of the frozen contracts.
