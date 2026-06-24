// build-quizapp.js — OPTIONAL deterministic Workflow for the Agentic QuizApp.
//
// This file is an *alternative* to the /build slash command. The slash command
// (.claude/commands/build.md) is the primary, recommended orchestration path for
// the recorded challenge. This Workflow exists for a fully deterministic, scripted
// run of the same multi-agent pipeline.
//
// HOW TO RUN (Claude Code Workflow tool):
//   /workflow build-quizapp
// or invoke it from the Workflow picker. Each phase runs in order; the Implement
// phase fans out three subagents in parallel on disjoint directories.
//
// CONTRACT: specs/02-data-contracts.md is the single source of truth and is frozen
// before any implementation phase. Seed content lives in specs/quiz-content.json.
//
// Notes for maintainers: keep this valid plain JS — no TypeScript types, and no
// nondeterministic calls (no Date.now, no Math.random). meta must be a pure literal.

export const meta = {
  name: "build-quizapp",
  description:
    "Multi-agent build of the Agentic QuizApp: freeze contracts, implement data-layer + quiz-engine + ui-components in parallel on disjoint directories, then qa-review the build against the acceptance criteria.",
  phases: ["Contracts", "Implement", "Verify"],
};

export default function build() {
  // -------------------------------------------------------------------------
  // Phase 1 — Contracts: confirm specs/02 is complete and freeze it.
  // -------------------------------------------------------------------------
  phase("Contracts", () => {
    agent({
      name: "contract-freezer",
      prompt: [
        "You are freezing the data contracts for the Agentic QuizApp.",
        "Read specs/02-data-contracts.md and specs/quiz-content.json.",
        "Confirm the contracts are defined EXACTLY: Option, Question, Category, Quiz,",
        "Answer, Attempt, Profile.",
        "Confirm the Mock API surface: getCategories(): Promise<Category[]> and",
        "getQuiz(categoryId: string): Promise<Quiz>, both with simulated latency and a",
        "failure path.",
        "Confirm localStorage keys 'quizapp:profile' and 'quizapp:attempts'.",
        "Confirm scoring: percentage = Math.round(score/total*100), and feedbackFor",
        "thresholds >=90 / >=70 / >=50 / <50.",
        "Sanity-check specs/quiz-content.json: 3 categories, exactly 5 questions each,",
        "4 options each, exactly one correct, every correctOptionId references an option",
        "id within the same question.",
        "If anything is missing or inconsistent, STOP and report it.",
        "Otherwise mark the Contracts row in COORDINATION.md as FROZEN. Do not modify",
        "any contract after this point.",
      ].join(" "),
    });
  });

  // -------------------------------------------------------------------------
  // Phase 2 — Implement: three subagents in parallel on disjoint directories.
  // Every subagent reads specs/02-data-contracts.md + its domain spec, implements
  // only its directories, and logs published interfaces + touched files in
  // COORDINATION.md. No two agents write the same file.
  // -------------------------------------------------------------------------
  phase("Implement", () => {
    parallel([
      agent({
        name: "data-layer",
        prompt: [
          "Implement the data layer for the Agentic QuizApp. Owned directories:",
          "src/types, src/data, src/api, src/state (persistence atoms only).",
          "Read specs/02-data-contracts.md, specs/03-data-layer.md, and",
          "specs/quiz-content.json. Treat specs/02 as the frozen source of truth.",
          "Deliver: src/types/index.ts exporting every contract type (Option, Question,",
          "Category, Quiz, Answer, Attempt, Profile) as the single source of truth;",
          "src/data/seed.ts importing specs/quiz-content.json and deriving",
          "Category.questionCount; src/api/quizApi.ts exposing getCategories() and",
          "getQuiz(categoryId) with 300-600ms simulated latency and an injectable failure",
          "mode for error-handling tests; src/state/atoms.ts with Jotai atomWithStorage",
          "profileAtom -> 'quizapp:profile' (Profile | null) and attemptsAtom ->",
          "'quizapp:attempts' (Attempt[]).",
          "Do NOT create src/state/useQuizSession.ts (quiz-engine owns it).",
          "Append your published interfaces and touched files to COORDINATION.md.",
        ].join(" "),
      }),
      agent({
        name: "quiz-engine",
        prompt: [
          "Implement the quiz engine for the Agentic QuizApp. Owned directories:",
          "src/lib and the file src/state/useQuizSession.ts.",
          "Read specs/02-data-contracts.md and specs/04-quiz-engine.md. Treat specs/02",
          "as the frozen source of truth. Import all types from src/types.",
          "Deliver: src/lib/scoring.ts with scoreAttempt(answers) ->",
          "{ score, total, percentage } where percentage = Math.round(score/total*100),",
          "and feedbackFor(percentage) returning >=90 'Excellent! \u{1F389}',",
          ">=70 'Good job! You are getting there!', >=50 'Keep practicing!',",
          "<50 'Needs review — give it another go!'; src/lib/validation.ts with",
          "username/profile validation and answer-selection guards; and",
          "src/state/useQuizSession.ts, a useReducer-based hook for the active session",
          "(load quiz, select answer, reveal explanation, advance, finish -> build an",
          "Attempt). Do NOT modify src/state/atoms.ts (data-layer owns it).",
          "Append your published interfaces and touched files to COORDINATION.md.",
        ].join(" "),
      }),
      agent({
        name: "ui-components",
        prompt: [
          "Implement the UI for the Agentic QuizApp. Owned directories: src/components,",
          "src/features/*, plus App.tsx, main.tsx, and index.css.",
          "Read specs/02-data-contracts.md and specs/05-ui-views.md. Treat specs/02",
          "as the frozen source of truth.",
          "Deliver shared components in src/components (Button, Card, ProgressBar,",
          "OptionButton, Badge, EmptyState); feature folders src/features/home,",
          "src/features/quiz, src/features/results, src/features/dashboard; App.tsx with",
          "react-router-dom v6 routing across home/quiz/results/dashboard; main.tsx; and",
          "index.css with Tailwind directives.",
          "Consume types from src/types, the mock API from src/api/quizApi, persistence",
          "atoms from src/state/atoms, the session hook from src/state/useQuizSession,",
          "and scoring/feedback/validation from src/lib. Render loading, error, and empty",
          "states so the API failure path is visible. Include a stub placeholder for the",
          "future 'Create Your Own Quiz' feature.",
          "Append your published interfaces and touched files to COORDINATION.md.",
        ].join(" "),
      }),
    ]);
  });

  // -------------------------------------------------------------------------
  // Phase 3 — Verify: one qa-reviewer runs the build and checks specs/06.
  // -------------------------------------------------------------------------
  phase("Verify", () => {
    agent({
      name: "qa-reviewer",
      prompt: [
        "Verify the Agentic QuizApp. Read specs/06-acceptance-criteria.md and",
        "specs/02-data-contracts.md.",
        "Run npm install if needed, then npm run build, and fix or report any errors.",
        "Walk every acceptance criterion and report PASS/FAIL per item with concrete",
        "file references: intuitive quiz UI; quiz state (progress, scoring, persistence",
        "via localStorage keys 'quizapp:profile' and 'quizapp:attempts'); mock API fetch",
        "via getCategories/getQuiz; start/finish/retake; form validation + user feedback;",
        "error and edge-case handling; consistent Tailwind styling.",
        "Exercise edge cases: empty attempt history, API failure state, retake resets the",
        "session, refresh persists profile + attempts, percentage rounding, and the",
        "last-question -> results transition.",
        "For any FAIL, apply the smallest correct fix in the owning directory (never",
        "change the frozen contracts), then re-run npm run build until it is green.",
        "Finally update COORDINATION.md: mark phases DONE and record the build status.",
      ].join(" "),
    });
  });
}
