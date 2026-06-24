# Spec 05 — UI Components & Views

> **Agent:** `ui-components`
> **Contract source of truth:** [`specs/02-data-contracts.md`](./02-data-contracts.md). Types come from `src/types`; never redeclare them.
> **Parallelism:** You own `src/components/*`, `src/features/*`, `App.tsx`, `main.tsx`, `index.css`, routing, and Tailwind setup. You CONSUME (do not edit) the interfaces published by `data-layer` (`src/api`, `src/state/atoms.ts`, `src/data`, `src/types`) and `quiz-engine` (`src/lib`, `src/state/useQuizSession.ts`). Build against the frozen signatures below; mock them locally only if they aren't published yet, then swap to the real imports.

## 1. Mission

Deliver a clean, intuitive, accessible quiz product: landing → category select → quiz with immediate feedback → results → dashboard. Manage loading and error states, the username/profile form with validation, motivational messages, and consistent Tailwind styling.

## 2. Dependencies you consume (frozen interface)

```ts
// src/types
import type { Category, Quiz, Question, Attempt, Profile, Answer } from "@/types";

// src/api/quizApi.ts  (data-layer)
import { getCategories, getQuiz, __setFailureRate } from "@/api/quizApi";

// src/state/atoms.ts  (data-layer)
import { profileAtom, attemptsAtom, addAttemptAtom } from "@/state/atoms";

// src/state/useQuizSession.ts  (quiz-engine)
import { useQuizSession } from "@/state/useQuizSession";

// src/lib  (quiz-engine)
import { scoreAttempt, feedbackFor } from "@/lib/scoring";
import { validateUsername } from "@/lib/validation";
```

> Use a `@` path alias to `src` if configured; otherwise relative imports. Coordinate alias setup in `COORDINATION.md` so it's consistent.

## 3. Shared components — `src/components/`

Each is presentational, typed, and accessible. One file per component, named export + barrel `index.ts`.

| Component | Props (shape) | Responsibility |
| --- | --- | --- |
| `Button` | `{ variant?: "primary" \| "secondary" \| "ghost"; size?: "sm" \| "md" \| "lg"; loading?: boolean } & ButtonHTMLAttributes` | Styled button; disabled+spinner when `loading`; full keyboard focus ring. |
| `Card` | `{ as?: ElementType; className?: string; children }` | Rounded, bordered, subtle shadow surface used for sections/quizzes. |
| `ProgressBar` | `{ value: number }` (0..1) | Accessible progress (`role="progressbar"`, `aria-valuenow/min/max`); animated width. |
| `OptionButton` | `{ option: Option; selected: boolean; state: "idle" \| "correct" \| "incorrect" \| "muted"; disabled?: boolean; onSelect: (id: string) => void }` | A single answer choice; color/icon by `state`; full-width, large tap target. |
| `Badge` | `{ tone?: "great" \| "good" \| "ok" \| "low" \| "neutral"; children }` | Small pill for percentages, difficulty, status. |
| `EmptyState` | `{ icon?: ReactNode; title: string; description?: string; action?: ReactNode }` | Centered empty/zero-data state (e.g. no attempts yet). |

`OptionButton` state semantics (post-confirm reveal):
- `idle` — not yet answered, selectable.
- `correct` — this option is the correct answer (green).
- `incorrect` — this option was selected and is wrong (red).
- `muted` — answered, this option is neither selected nor correct (dimmed, non-interactive).

## 4. Routing — `App.tsx` + react-router-dom v6

| Path | Page | Notes |
| --- | --- | --- |
| `/` | `Home` | Landing + category list + profile form. |
| `/quiz/:categoryId` | `Quiz` | Loads quiz by param; runs session. |
| `/results/:attemptId` | `Results` | Loads the finished attempt by id from `attemptsAtom`. |
| `/dashboard` | `Dashboard` | History + progress over time. |
| `*` | redirect to `/` | Catch-all. |

- Use `createBrowserRouter` or `<BrowserRouter>` + `<Routes>` (either is fine; pick one, document it).
- A persistent top nav (Home / Dashboard) with the active route highlighted and the current `profile.username` shown when set.
- Navigating to `/quiz/:categoryId` with an unknown category must surface the API error state, then offer "Back to Home".
- Finishing flow: when `session.status === "finished"`, build the attempt via `session.finish()`, persist it **exactly once** via `addAttempt(attempt)` (`useSetAtom(addAttemptAtom)`), then `navigate("/results/" + attempt.id)`. The Results page re-reads that attempt from `attemptsAtom` by its `:attemptId` param — do not pass it via router state and do not re-run the session.

## 5. Pages — `src/features/`

### 5.1 `home/` — `HomePage`
- Hero: product name + one-line value prop ("Test and reinforce your AI development knowledge.").
- **Profile form** (see §6) when no profile exists; greeting + "Switch user" when one does.
- Category list: fetch via `getCategories()`. Each card shows `title`, `description`, `icon`, `questionCount`, and a **Start** button → `navigate("/quiz/" + category.id)`.
- States: loading skeleton/spinner while fetching; error state with **Retry** (re-calls `getCategories`); never a blank screen.
- Secondary CTA: link to `/dashboard`.
- A disabled "Create Your Own Quiz" card with a "Coming soon" `Badge` (future-feature placeholder — this is the intended stub, not a TODO).

### 5.2 `quiz/` — `QuizPage`
- Read `categoryId` from `useParams`. Fetch with `getQuiz(categoryId)`.
- On success, call `session.start(quiz)` ONCE (effect guarded so it doesn't restart on re-render).
- Render per question:
  - Header: category title + **progress indicator** "Question {questionNumber} of {totalQuestions}" + `<ProgressBar value={session.progress} />`.
  - `prompt`, then the four `OptionButton`s.
  - Before confirm: options are `idle`/selectable; a **Confirm** `Button` is enabled only when `selectedOptionId` is set.
  - After `confirm()`: reveal correct/incorrect coloring, show the **explanation** in a `Card`, and swap the action to **Next** (or **See Results** on the last question).
- States: loading while fetching; error state with **Back to Home**; guard against `currentQuestion === null`.
- When `session.status === "finished"`, build the attempt via `session.finish()`, persist it once via `addAttempt(attempt)`, then `navigate("/results/" + attempt.id)`.

### 5.3 `results/` — `ResultsPage`
- Read the `Attempt` from `attemptsAtom` by the `:attemptId` route param (`useParams`). If no attempt matches (unknown id / direct visit), show an `EmptyState` with "Start a quiz" → `/`.
- Persistence already happened in the finishing flow (§4 / §5.2): Results is **read-only** over `attemptsAtom` and does not insert. (If you instead persist on Results mount, guard against double-insert by `attempt.id`.)
- Display: big score `score/total`, percentage, a `Badge` toned by percentage, and the **motivational message** from `feedbackFor(percentage)` (verbatim from quiz-engine — do not re-author the strings).
- **Review answers**: list each question with the user's choice vs. correct answer and the explanation (reuse `OptionButton` in reveal mode, read-only).
- Actions: **Retake** (→ `/quiz/:categoryId`, fresh session) and **Back to Home** / **View Dashboard**.

### 5.4 `dashboard/` — `DashboardPage`
- Read `attemptsAtom`. If empty → `EmptyState` ("No attempts yet — take your first quiz!") + CTA to Home.
- Summary tiles: total attempts, best percentage, average percentage, last attempt date.
- A simple **progress-over-time** visual: a lightweight inline bar/sparkline of recent attempt percentages (CSS/SVG, no chart lib needed). Newest data is first in `attemptsAtom`.
- A table/list of past attempts: `categoryTitle`, `score/total`, percentage `Badge`, finished date. Optional row action to re-review.
- Show the current `profile.username` if set.

## 6. Profile form (username) — validation + feedback

- Lives on `HomePage` (component e.g. `ProfileForm` under `home/`).
- Controlled `<input>` for username; submit button.
- On submit (and optionally on blur), call `validateUsername(value)`:
  - If invalid → show `result.error` inline (red text, `aria-describedby` wired to the input, `aria-invalid="true"`), do not save.
  - If valid → set `profileAtom` to `{ username: value.trim(), createdAt: new Date().toISOString() }` and show a success greeting.
- "Switch user" clears `profileAtom` back to `null` and re-shows the form.
- Profile is OPTIONAL — quizzes must be fully playable without one (do not gate quiz start on profile).

## 7. Loading, error & edge-case handling (acceptance-critical)

- Every API-backed view has three explicit states: **loading**, **error (with retry/back)**, **success**.
- Error copy is human and actionable; expose the `__setFailureRate(1)` hook usage in a code comment so QA can force the error path.
- Edge cases to cover: unknown `categoryId`; navigation to `/results/:attemptId` with an unknown id (show a not-found `EmptyState`); empty dashboard; refusing to advance before confirming an answer; refusing to confirm with nothing selected.

## 8. Styling guidance (Tailwind)

- Configure Tailwind (`tailwind.config.js`, `postcss.config.js`, `index.css` with the three `@tailwind` directives). Document any theme extension in `COORDINATION.md`.
- Visual language: clean, modern, calm. A single accent color (e.g. indigo/violet), neutral grays, generous spacing, `rounded-xl`/`rounded-2xl`, subtle shadows.
- Feedback colors: correct = green-600 family, incorrect = red-600 family, neutral = gray. Keep them consistent everywhere via the `Badge`/`OptionButton` tone props.
- Accessibility: visible focus rings on all interactive elements; AA contrast; semantic elements (`<button>`, `<nav>`, `<main>`, headings in order); `aria-*` on progress and form errors; keyboard operable (Enter/Space on options).
- Responsive: mobile-first; category grid collapses to one column on small screens; comfortable tap targets (min ~44px height on options/buttons).
- Light, tasteful motion: option reveal and progress-bar transitions only — no distracting animation.

## 9. Definition of done

- [ ] Six shared components built, typed, accessible, exported from `src/components/index.ts`.
- [ ] Four pages implemented with loading/error/success states.
- [ ] Routing across `/`, `/quiz/:categoryId`, `/results/:attemptId`, `/dashboard`, with nav + catch-all.
- [ ] Quiz flow: start → select → confirm (immediate feedback + explanation) → next → results, with "Question X of Y" + `ProgressBar`.
- [ ] Results show score, percentage, `feedbackFor` message, review, Retake.
- [ ] Dashboard reads `attemptsAtom`, shows history + progress-over-time + empty state.
- [ ] Profile form uses `validateUsername`, gives inline feedback, persists to `profileAtom`; quizzes work without a profile.
- [ ] Tailwind configured; consistent, responsive, accessible styling.
- [ ] No edits to `src/types`, `src/data`, `src/api`, `src/state/atoms.ts`, or `src/lib`/`useQuizSession.ts` internals — consume only.
