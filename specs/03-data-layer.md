# Spec 03 — Data Layer

> **Agent:** `data-layer`
> **Contract source of truth:** [`specs/02-data-contracts.md`](./02-data-contracts.md). If anything here conflicts with the contracts file, the contracts file wins — flag the discrepancy in `COORDINATION.md` instead of guessing.
> **Parallelism:** You own a DISJOINT set of directories. Do not touch `src/lib`, `src/components`, `src/features`, `App.tsx`, `main.tsx`, or `index.css`. Publish your exported interface early in `COORDINATION.md` so `quiz-engine` and `ui-components` can build against it.

## 1. Mission

You are the foundation. You provide:

1. The **single source of truth for TypeScript types** (`src/types`).
2. The **seed data import** (`src/data`) that reads `specs/quiz-content.json`.
3. The **mock API** (`src/api/quizApi.ts`) with simulated latency and failure injection.
4. The **persistence atoms** (`src/state/atoms.ts`) backed by `localStorage` through Jotai's `atomWithStorage`.

Everything you ship must be importable, typed, and runnable with no UI present.

## 2. Files you own

| File | Purpose |
| --- | --- |
| `src/types/index.ts` | All shared TS types, re-exported from one barrel. |
| `src/data/seed.ts` | Imports `specs/quiz-content.json`, validates shape at module load, exposes typed seed. |
| `src/api/quizApi.ts` | Async mock API: `getCategories`, `getQuiz`, latency + failure simulation. |
| `src/state/atoms.ts` | `profileAtom`, `attemptsAtom`, plus derived helpers + a write-only `addAttemptAtom`. |

> Do NOT create `src/state/useQuizSession.ts` — that hook belongs to `quiz-engine`. You only own the persisted atoms in `src/state/atoms.ts`.

## 3. Types — `src/types/index.ts`

Define EXACTLY these types. Names, casing, and optionality are frozen by the contracts.

```ts
export interface Option {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  categoryId: string;
  prompt: string;
  options: Option[];
  correctOptionId: string;
  explanation: string;
  difficulty?: "easy" | "medium" | "hard";
}

export interface Category {
  id: string;
  title: string;
  description: string;
  icon?: string;
  questionCount: number;
}

export interface Quiz {
  categoryId: string;
  title: string;
  description: string;
  questions: Question[];
}

export interface Answer {
  questionId: string;
  selectedOptionId: string;
  correct: boolean;
}

export interface Attempt {
  id: string;
  categoryId: string;
  categoryTitle: string;
  score: number;
  total: number;
  percentage: number;
  answers: Answer[];
  startedAt: string; // ISO 8601
  finishedAt: string; // ISO 8601
}

export interface Profile {
  username: string;
  createdAt: string; // ISO 8601
}
```

Rules:
- This barrel is the ONLY place these types are declared. Other agents import from `@/types` (or relative `../types`) — never redeclare.
- `startedAt`, `finishedAt`, `createdAt` are ISO strings (`new Date().toISOString()`), so they serialize cleanly into `localStorage`.

## 4. Seed data — `src/data/seed.ts`

### 4.1 Source shape

`specs/quiz-content.json` uses the **nested** shape (categories own their questions). `Category.icon` carries a **semantic name** (e.g. `"robot"`, `"sparkles"`, `"scale"`) that the UI maps to a glyph — not the emoji itself:

```jsonc
{
  "categories": [
    {
      "id": "agent-fundamentals",
      "title": "Agent Fundamentals",
      "description": "…",
      "icon": "robot",
      "questions": [
        {
          "id": "af-1",
          "prompt": "…",
          "options": [
            { "id": "a", "text": "…" },
            { "id": "b", "text": "…" },
            { "id": "c", "text": "…" },
            { "id": "d", "text": "…" }
          ],
          "correctOptionId": "b",
          "explanation": "…",
          "difficulty": "easy"
        }
        // … exactly 5 questions
      ]
    }
    // … exactly 3 categories
  ]
}
```

> Note: in the JSON, questions are nested under their category and do NOT repeat `categoryId` (it is implied by the parent). The seed module is responsible for flattening/deriving the public-facing shapes below.

### 4.2 What `seed.ts` must do

1. `import rawContent from "../../specs/quiz-content.json"` (ensure `resolveJsonModule` + `allowImportingTsExtensions`/JSON imports are enabled in `tsconfig`; if not, coordinate — do not copy the JSON by hand).
2. Type the raw import against a private `RawContent` interface that mirrors the nested shape.
3. Derive and export:
   - `categories: Category[]` — map each raw category to a `Category`, computing `questionCount = rawCategory.questions.length`. Drop the nested `questions` field from the `Category` object.
   - `quizzes: Record<string, Quiz>` — keyed by `categoryId`. Each `Quiz` carries `title`, `description`, and the fully-hydrated `questions` array where every `Question` has `categoryId` injected from its parent category.
4. Run a **load-time validation** (see §4.3). Throw a descriptive `Error` if the seed is malformed so problems surface immediately, not at runtime in the UI.

### 4.3 Load-time validation (defensive, cheap)

For each question, assert:
- `options.length >= 2` (content guarantees 4, but be permissive-but-safe).
- `correctOptionId` matches the `id` of exactly one option in the SAME question. If not, throw `Error("Invalid seed: question <id> has correctOptionId '<x>' with no matching option")`.
- `id`, `prompt`, `explanation` are non-empty strings.

For each category: `id`, `title`, `description` non-empty; at least 1 question.

Keep validation in a small helper so `quizApi` can reuse it if desired.

## 5. Mock API — `src/api/quizApi.ts`

This module satisfies the challenge's **Mock API** requirement. It is async and pretends to be a network.

### 5.1 Public surface (frozen)

```ts
export function getCategories(): Promise<Category[]>;
export function getQuiz(categoryId: string): Promise<Quiz>;
```

Both:
- Import their data from `src/data/seed.ts` (NOT directly from the JSON — go through the seed so derivation/validation happens once).
- Simulate latency of **300–600 ms** (random within range) before resolving.
- Can **reject** to exercise error handling in the UI.
- Return **deep copies** (e.g. `structuredClone`) so callers cannot mutate the seed in memory.

### 5.2 Latency + failure injection

Implement a private helper:

```ts
function delay(ms: number): Promise<void>;
function randomLatency(): number; // 300–600
```

Failure injection — expose a small, explicit switch so QA and the UI error states can be tested deterministically:

```ts
// module-level, mutable, defaults to 0 (never fail)
export function __setFailureRate(rate: number): void; // 0..1, for tests/QA only
```

- Internally each call rolls `Math.random() < failureRate` AFTER the latency delay and, if true, rejects with `new Error("Network error: failed to load quiz data")`.
- Default `failureRate = 0` so normal app runs are reliable.
- Document in a comment that `__setFailureRate(1)` forces failure and `__setFailureRate(0)` restores success — this is the hook QA uses to verify error UI.

### 5.3 `getQuiz` not-found behavior

If `categoryId` has no matching quiz in the seed, reject with `new Error("Quiz not found for category: " + categoryId)` (after latency). Do NOT resolve with an empty quiz — the UI must be able to render a real error state.

### 5.4 Reference skeleton

```ts
import { categories as seedCategories, quizzes } from "../data/seed";
import type { Category, Quiz } from "../types";

let failureRate = 0;
export function __setFailureRate(rate: number) {
  failureRate = Math.min(1, Math.max(0, rate));
}

const randomLatency = () => 300 + Math.floor(Math.random() * 301); // 300–600
const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function simulate(): Promise<void> {
  await delay(randomLatency());
  if (Math.random() < failureRate) {
    throw new Error("Network error: failed to load quiz data");
  }
}

export async function getCategories(): Promise<Category[]> {
  await simulate();
  return structuredClone(seedCategories);
}

export async function getQuiz(categoryId: string): Promise<Quiz> {
  await simulate();
  const quiz = quizzes[categoryId];
  if (!quiz) throw new Error("Quiz not found for category: " + categoryId);
  return structuredClone(quiz);
}
```

## 6. Persistence atoms — `src/state/atoms.ts`

Use Jotai's `atomWithStorage`. The keys are FROZEN:

| Atom | localStorage key | Type | Default |
| --- | --- | --- | --- |
| `profileAtom` | `"quizapp:profile"` | `Profile \| null` | `null` |
| `attemptsAtom` | `"quizapp:attempts"` | `Attempt[]` | `[]` |

```ts
import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";
import type { Attempt, Profile } from "../types";

export const profileAtom = atomWithStorage<Profile | null>(
  "quizapp:profile",
  null
);

export const attemptsAtom = atomWithStorage<Attempt[]>(
  "quizapp:attempts",
  []
);
```

> **Graceful degradation (acceptance I7).** `atomWithStorage` runs `JSON.parse` on the stored
> value and will THROW on corrupt/malformed JSON. Guard storage access so a bad value falls back to
> the default instead of crashing — e.g. pass a custom storage built with `createJSONStorage` whose
> `getItem` is wrapped in `try/catch` (return the default on parse error), or clear the offending
> key. A *missing* key already yields the default; this guard covers the *corrupt* case (I7).

### 6.1 Write-only helper for appending attempts

So `quiz-engine`/UI never have to read-modify-write the array by hand, expose a write-only atom:

```ts
export const addAttemptAtom = atom(null, (get, set, attempt: Attempt) => {
  set(attemptsAtom, [attempt, ...get(attemptsAtom)]); // newest first
});
```

- Newest-first ordering keeps the Dashboard "recent attempts" trivial.
- The consumer pattern is `const addAttempt = useSetAtom(addAttemptAtom); addAttempt(attempt);`.

### 6.2 Optional derived read helpers (nice-to-have, keep small)

If time allows, also export derived read atoms the Dashboard can consume directly (otherwise leave selection to the UI agent):

```ts
export const attemptCountAtom = atom((get) => get(attemptsAtom).length);
export const bestPercentageAtom = atom((get) => {
  const a = get(attemptsAtom);
  return a.length ? Math.max(...a.map((x) => x.percentage)) : 0;
});
```

Do not over-build here — the UI agent can derive its own selectors. Keep this file lean and dependency-free beyond `jotai` and `../types`.

## 7. Public interface you MUST publish (for the other agents)

Log this block in `COORDINATION.md` under "Published by data-layer" as soon as it compiles:

```ts
// src/types
export type { Option, Question, Category, Quiz, Answer, Attempt, Profile };

// src/data/seed.ts
export const categories: Category[];
export const quizzes: Record<string, Quiz>;

// src/api/quizApi.ts
export function getCategories(): Promise<Category[]>;
export function getQuiz(categoryId: string): Promise<Quiz>;
export function __setFailureRate(rate: number): void; // QA/test only

// src/state/atoms.ts
export const profileAtom;      // Profile | null   @ "quizapp:profile"
export const attemptsAtom;     // Attempt[]        @ "quizapp:attempts"
export const addAttemptAtom;   // write-only: (attempt: Attempt) => void
```

## 8. Definition of done

- [ ] `src/types/index.ts` exports all 7 types, used by everyone.
- [ ] `src/data/seed.ts` reads `specs/quiz-content.json`, derives `categories` + `quizzes`, validates at load, throws on malformed seed.
- [ ] `src/api/quizApi.ts` exposes `getCategories`/`getQuiz` with 300–600 ms latency, returns deep copies, rejects on unknown category, and supports `__setFailureRate`.
- [ ] `src/state/atoms.ts` exposes `profileAtom`, `attemptsAtom`, `addAttemptAtom` with the exact localStorage keys.
- [ ] No imports from `src/lib`, `src/components`, or `src/features` (no upward dependencies).
- [ ] Interface block published in `COORDINATION.md`.
