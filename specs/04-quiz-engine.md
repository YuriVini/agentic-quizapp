# Spec 04 — Quiz Engine

> **Agent:** `quiz-engine`
> **Contract source of truth:** [`specs/02-data-contracts.md`](./02-data-contracts.md). Types come from `src/types` (owned by `data-layer`) — import them, never redeclare.
> **Parallelism:** You own `src/lib/*` and `src/state/useQuizSession.ts`. Do NOT touch `src/types`, `src/data`, `src/api`, `src/state/atoms.ts` (data-layer), nor `src/components`/`src/features`/`App.tsx` (ui-components). Publish your hook + helper signatures early in `COORDINATION.md`.

## 1. Mission

You are the brain of the active quiz. You provide:

1. **Scoring & feedback** (`src/lib/scoring.ts`) — pure functions, no React, no I/O.
2. **Validation helpers** (`src/lib/validation.ts`) — username rules + answer guards.
3. **The session reducer hook** (`src/state/useQuizSession.ts`) — drives one playthrough from start to finish and produces an `Attempt`.

All scoring/validation logic must be pure and unit-testable in isolation. The hook orchestrates them and hands the finished `Attempt` to the persistence layer.

## 2. Files you own

| File | Purpose |
| --- | --- |
| `src/lib/scoring.ts` | `scoreAttempt`, `feedbackFor`. |
| `src/lib/validation.ts` | `validateUsername`, `isAnswerCorrect`, small guards. |
| `src/state/useQuizSession.ts` | `useQuizSession` reducer hook for the active quiz. |

## 3. Scoring — `src/lib/scoring.ts`

### 3.1 `scoreAttempt`

```ts
import type { Answer } from "../types";

export interface ScoreResult {
  score: number;      // count of correct answers
  total: number;      // answers.length
  percentage: number; // Math.round(score / total * 100); 0 when total === 0
}

export function scoreAttempt(answers: Answer[]): ScoreResult;
```

- `score` = number of `answers` where `correct === true`.
- `total` = `answers.length`.
- `percentage` = `total === 0 ? 0 : Math.round((score / total) * 100)`. (Guard divide-by-zero.)

### 3.2 `feedbackFor` — EXACT messages (frozen)

```ts
export function feedbackFor(percentage: number): string;
```

| Condition | Returned string (verbatim) |
| --- | --- |
| `percentage >= 90` | `"Excellent! 🎉"` |
| `percentage >= 70` | `"Good job! You are getting there!"` |
| `percentage >= 50` | `"Keep practicing!"` |
| `percentage < 50` | `"Needs review — give it another go!"` |

Implement as a top-down `if` chain (highest threshold first). Do not paraphrase the strings — the UI and QA assert on them exactly.

> Optional helper, only if the UI asks for it: `feedbackToneFor(percentage): "great" | "good" | "ok" | "low"` for color-coding. Keep it additive; it must not change the message strings above.

## 4. Validation — `src/lib/validation.ts`

### 4.1 Username validation

```ts
export interface ValidationResult {
  valid: boolean;
  error?: string; // human-readable, shown under the input when invalid
}

export function validateUsername(raw: string): ValidationResult;
```

Rules (apply to the **trimmed** value):
- Empty after trim → `{ valid: false, error: "Please enter a username." }`
- Length < 2 → `{ valid: false, error: "Username must be at least 2 characters." }`
- Length > 20 → `{ valid: false, error: "Username must be 20 characters or fewer." }`
- Contains chars outside `[A-Za-z0-9 _-]` → `{ valid: false, error: "Use only letters, numbers, spaces, hyphens, or underscores." }`
- Otherwise → `{ valid: true }`

The UI uses `error` directly for inline feedback. Trimming is the caller's/consumer's responsibility to persist, but validation operates on the trimmed view.

### 4.2 Answer guard

```ts
import type { Question } from "../types";

export function isAnswerCorrect(question: Question, selectedOptionId: string): boolean;
```

- Returns `selectedOptionId === question.correctOptionId`.
- This is the single place "correctness" is decided, so the reducer and any tests agree.

## 5. Session hook — `src/state/useQuizSession.ts`

A `useReducer`-based hook that models ONE quiz playthrough. It is UI-agnostic: it does not render, fetch, or navigate. It does NOT persist directly — it produces an `Attempt` and the caller passes it to `addAttemptAtom`.

### 5.1 State shape

```ts
import type { Answer, Quiz } from "../types";

type SessionStatus = "idle" | "active" | "finished";

interface SessionState {
  status: SessionStatus;
  quiz: Quiz | null;
  currentIndex: number;        // 0-based index into quiz.questions
  selectedOptionId: string | null; // current pick before confirm
  isAnswered: boolean;         // true once the current question is confirmed
  answers: Answer[];           // accumulated, one per confirmed question
  startedAt: string | null;    // ISO, set on start()
}
```

### 5.2 Actions (reducer)

| Action | Payload | Effect |
| --- | --- | --- |
| `START` | `{ quiz: Quiz }` | reset to a fresh session: `status: "active"`, `currentIndex: 0`, `answers: []`, `selectedOptionId: null`, `isAnswered: false`, `startedAt: now`. |
| `SELECT` | `{ optionId: string }` | ignore if `isAnswered`; else set `selectedOptionId`. |
| `CONFIRM` | — | ignore if no `selectedOptionId` or already `isAnswered`. Compute correctness via `isAnswerCorrect`, push an `Answer` onto `answers`, set `isAnswered: true`. |
| `NEXT` | — | only valid when `isAnswered`. If `currentIndex < lastIndex` → advance, clear `selectedOptionId`, `isAnswered: false`. If on last question → `status: "finished"`. |
| `RESET` | — | back to the initial `idle` state (used by "Retake"/leaving). |

> `CONFIRM` is the immediate-feedback moment: after it, the UI reveals correct/incorrect + explanation. `NEXT` moves on (or finishes).

### 5.3 Public hook API

The hook returns ergonomic, named methods + a small derived view so the UI never reaches into the reducer:

```ts
export interface UseQuizSession {
  // state
  status: SessionStatus;
  quiz: Quiz | null;
  currentQuestion: Question | null; // quiz.questions[currentIndex] or null
  currentIndex: number;
  questionNumber: number;           // currentIndex + 1 (1-based, for "Question X of Y")
  totalQuestions: number;           // quiz?.questions.length ?? 0
  selectedOptionId: string | null;
  isAnswered: boolean;
  isLastQuestion: boolean;
  answers: Answer[];
  progress: number;                 // 0..1 = questionNumber / totalQuestions

  // actions
  start: (quiz: Quiz) => void;
  select: (optionId: string) => void;
  confirm: () => void;
  next: () => void;
  reset: () => void;

  // finalize
  finish: () => Attempt; // assemble Attempt from current state; safe to call when status === "finished"
}

export function useQuizSession(): UseQuizSession;
```

### 5.4 `finish()` — assembling the `Attempt`

`finish()` is a pure builder over the current state. It does NOT write to storage. It returns an `Attempt`:

```ts
import { scoreAttempt } from "../lib/scoring";

function buildAttempt(state: SessionState): Attempt {
  const { score, total, percentage } = scoreAttempt(state.answers);
  return {
    id: crypto.randomUUID(),
    categoryId: state.quiz!.categoryId,
    categoryTitle: state.quiz!.title,
    score,
    total,
    percentage,
    answers: state.answers,
    startedAt: state.startedAt!,
    finishedAt: new Date().toISOString(),
  };
}
```

Notes:
- Use `crypto.randomUUID()` for `id` (available in modern browsers; acceptable for this template).
- `categoryTitle` is sourced from `quiz.title` (the human label the Results/Dashboard show).
- Guard: if called before any answers exist, still return a valid `Attempt` with `score: 0, total: 0, percentage: 0` rather than throwing — but in normal flow `finish()` is called once `status === "finished"`.

### 5.5 How the Attempt reaches persistence (cross-agent handoff)

The **UI agent** wires this together (documented here so the contract is unambiguous):

```ts
const session = useQuizSession();
const addAttempt = useSetAtom(addAttemptAtom); // from src/state/atoms.ts (data-layer)

// when status flips to "finished" (e.g. on entering the Results page):
const attempt = session.finish();
addAttempt(attempt); // persists via atomWithStorage -> "quizapp:attempts"
```

- `useQuizSession` MUST NOT import `atoms.ts` itself — keep the hook free of persistence so it stays pure/testable. The wiring lives in the UI layer.
- Calling `finish()` must be idempotent enough that calling it twice yields equivalent attempts except for `id`/`finishedAt`; the UI is responsible for persisting exactly once (e.g. persist on mount of Results, or via an effect keyed on the attempt id).

## 6. Public interface you MUST publish (for the other agents)

Log this in `COORDINATION.md` under "Published by quiz-engine" once it compiles:

```ts
// src/lib/scoring.ts
export interface ScoreResult { score: number; total: number; percentage: number; }
export function scoreAttempt(answers: Answer[]): ScoreResult;
export function feedbackFor(percentage: number): string;

// src/lib/validation.ts
export interface ValidationResult { valid: boolean; error?: string; }
export function validateUsername(raw: string): ValidationResult;
export function isAnswerCorrect(question: Question, selectedOptionId: string): boolean;

// src/state/useQuizSession.ts
export interface UseQuizSession { /* see §5.3 */ }
export function useQuizSession(): UseQuizSession;
```

## 7. Definition of done

- [ ] `scoreAttempt` handles the empty-array case (percentage 0, no NaN).
- [ ] `feedbackFor` returns the four EXACT strings at the 90/70/50 thresholds.
- [ ] `validateUsername` enforces all five rules with the exact error messages.
- [ ] `useQuizSession` implements start/select/confirm/next/reset and the derived view (`currentQuestion`, `questionNumber`, `totalQuestions`, `isLastQuestion`, `progress`).
- [ ] `finish()` returns a well-formed `Attempt` and does NOT write to storage.
- [ ] No imports from `src/api`, `src/data`, `src/state/atoms.ts`, `src/components`, or `src/features`.
- [ ] Interface block published in `COORDINATION.md`.
