# FIRST-PROMPT — Kickoff playbook (Agentic React: QuizApp, FSL V2.0.0)

This is the kickoff script for the recorded 60-minute challenge. Open Claude Code in the project
root (`/Users/yuri/Projects/agentic-quizapp`) and send **two messages, in order**.

> **Pre-recording setup (allowed):** the `.claude/` configuration (CLAUDE.md, subagents, the
> `/build` and `/verify` commands, the optional `build-quizapp` workflow) and the `specs/` folder
> (frozen data contracts + seeded `quiz-content.json` + acceptance criteria) were prepared during
> the permitted setup window **before** recording started. No application source code under `src/`
> exists yet — it is generated live, on camera, by the AI. The interaction logs / `.chat-history`
> are part of the submitted zip.

---

## MESSAGE 1 — the challenge brief (paste verbatim as the literal first message)

```
CHALLENGE: Agentic React - QuizApp (FSL V2.0.0)

AI AGENTIC EXPECTATIONS: AI is the PRIMARY developer. Use AI to design the architecture and generate most of the code (~80%+ AI-generated). Iterate through prompting rather than manual coding. Create agent-like workflows where possible. Evaluation is about how effectively the human GUIDES the AI, not how much code is written manually. Recording is one continuous take, max 60 minutes, no external resources except official docs. Interaction logs / .chat-history must be in the submitted zip.

PRODUCT: An AI Development Quiz App — an educational product to help users test and reinforce understanding of AI software development concepts (agent design, prompt engineering, workflow automation, model selection). Should feel like a complete, extensible product.

USER FLOW: arrive at quiz selection -> select a category -> quiz begins -> select answer -> see correct/incorrect + explanation -> next question -> after final question see results -> review answers or retake.

CORE FEATURES:
- Home & Navigation: clear landing page; list of categories (Agent Fundamentals, Prompt Engineering, Model Selection); start a quiz immediately; nav between home/quiz/results.
- Quiz Experience: >=5 multiple-choice questions per quiz, one correct answer; immediate correct/incorrect + explanation after answering; progress indicator (Question 3 of 10); Retake button.
- Scoring & Results: total correct + percentage; performance feedback (Excellent / Keep practicing / Needs review); store past scores & attempt history; review previous quizzes/answers.
- Persistence & Data: quiz content + user progress stored (DB/JSON + localStorage); quizzes updatable/expandable WITHOUT code changes; scores/history persist across sessions.
- User Engagement: optional username/profile to track results; simple dashboard of progress over time; motivational messages / visual feedback.
- Content Expansion: add categories/questions without major refactors; placeholder for future "Create Your Own Quiz".
- Optional/Stretch: leaderboard; daily/weekly challenge; randomized question order; Learn Mode (explanations before answering).

BACKEND: Mock API — can be a simple object like const questions = []. Quiz data follows a JSON template.

ACCEPTANCE CRITERIA: clear intuitive quiz UI; manage quiz state (progress, scoring, persistence via localStorage); mock API to fetch quiz data; start/finish/retake; form validation + user feedback; handle errors and edge cases; basic consistent styling; submit zip (no node_modules) including .chat-history.
```

---

## MESSAGE 2 — the orchestration kickoff

```
You are the primary developer for this challenge. The .claude/ config and specs/ folder were
prepared during the allowed pre-recording setup. Work AI-first: design and generate the code,
iterate by prompting, and use the multi-agent workflow already wired up here.

Do this in order:

1. Read CLAUDE.md, COORDINATION.md, and everything under specs/ — especially
   specs/02-data-contracts.md (the frozen source of truth) and specs/quiz-content.json (seed data).
   Also read .claude/commands/build.md and .claude/commands/verify.md so you know the orchestration.

2. Confirm the data contracts in specs/02-data-contracts.md are complete and consistent, then treat
   them as FROZEN. Mark the Contracts row in COORDINATION.md as FROZEN.

3. If the Vite + React + TypeScript + Tailwind scaffold is not present yet, create it so the
   subagents have somewhere to write src/.

4. Run /build. This freezes contracts, dispatches the data-layer, quiz-engine, and ui-components
   subagents IN PARALLEL on their disjoint directories (one message, three Agent tool calls),
   integrates the result, runs npm run build, then dispatches qa-reviewer and fixes any issues.
   (If you prefer to drive it manually, dispatch those three subagents yourself in a single message
   with three parallel Agent tool calls, then build and integrate.)

5. When the build is green, run /verify to walk the acceptance-criteria checklist and report
   PASS/FAIL per item. Fix any failures and re-verify until everything passes.

Keep the contracts frozen throughout: exact type names, the getCategories/getQuiz API surface, the
localStorage keys quizapp:profile and quizapp:attempts, and the feedback thresholds
(>=90 / >=70 / >=50 / <50) must match specs/02-data-contracts.md exactly. Quiz content stays in
specs/quiz-content.json so categories/questions can be added without code changes.
```

---

## What "done" looks like

- `npm run build` is green.
- `/verify` reports PASS on every acceptance criterion (home/nav, quiz experience, scoring &
  results, localStorage persistence, mock API, validation + feedback, errors/edge cases, styling,
  extensibility via `specs/quiz-content.json`).
- `COORDINATION.md` shows all phases DONE with the published interfaces per domain.
- The submitted zip excludes `node_modules` and includes the `.chat-history` interaction log.
