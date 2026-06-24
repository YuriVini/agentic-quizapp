// src/data/seed.ts
// Imports specs/quiz-content.json, validates the seed at module load time,
// and exports typed Category[] and Record<string, Quiz> for the mock API.

import rawContent from "../../specs/quiz-content.json";
import type { Category, Question, Quiz, Option } from "../types";

// ---------------------------------------------------------------------------
// Private shape matching the nested JSON structure
// ---------------------------------------------------------------------------

interface RawOption {
  id: string;
  text: string;
}

interface RawQuestion {
  id: string;
  categoryId?: string;
  prompt: string;
  options: RawOption[];
  correctOptionId: string;
  explanation: string;
  difficulty?: "easy" | "medium" | "hard";
}

interface RawCategory {
  id: string;
  title: string;
  description: string;
  icon?: string;
  questionCount?: number; // present in JSON but we derive it ourselves
  questions: RawQuestion[];
}

interface RawContent {
  categories: RawCategory[];
}

// ---------------------------------------------------------------------------
// Load-time validation helpers
// ---------------------------------------------------------------------------

function assertNonEmpty(value: string, label: string): void {
  if (!value || value.trim() === "") {
    throw new Error(`Invalid seed: ${label} must not be empty`);
  }
}

function validateQuestion(q: RawQuestion, categoryId: string): void {
  assertNonEmpty(q.id, `question id in category "${categoryId}"`);
  assertNonEmpty(q.prompt, `question "${q.id}" prompt`);
  assertNonEmpty(q.explanation, `question "${q.id}" explanation`);

  if (q.options.length < 2) {
    throw new Error(
      `Invalid seed: question "${q.id}" must have at least 2 options (found ${q.options.length})`
    );
  }

  const matchingOption = q.options.find((o) => o.id === q.correctOptionId);
  if (!matchingOption) {
    throw new Error(
      `Invalid seed: question ${q.id} has correctOptionId '${q.correctOptionId}' with no matching option`
    );
  }
}

function validateCategory(c: RawCategory): void {
  assertNonEmpty(c.id, "category id");
  assertNonEmpty(c.title, `category "${c.id}" title`);
  assertNonEmpty(c.description, `category "${c.id}" description`);

  if (c.questions.length < 1) {
    throw new Error(
      `Invalid seed: category "${c.id}" must have at least 1 question`
    );
  }

  for (const q of c.questions) {
    validateQuestion(q, c.id);
  }
}

// ---------------------------------------------------------------------------
// Derive typed exports from raw JSON
// ---------------------------------------------------------------------------

const raw = rawContent as RawContent;

// Validate all categories (and their questions) at module load.
for (const rawCat of raw.categories) {
  validateCategory(rawCat);
}

/**
 * Typed list of categories derived from the seed.
 * questionCount is computed from the actual questions array, not the JSON field.
 */
export const categories: Category[] = raw.categories.map((rawCat) => ({
  id: rawCat.id,
  title: rawCat.title,
  description: rawCat.description,
  ...(rawCat.icon !== undefined ? { icon: rawCat.icon } : {}),
  questionCount: rawCat.questions.length,
}));

/**
 * Typed quiz map keyed by categoryId.
 * Each Question has categoryId injected from the parent category.
 */
export const quizzes: Record<string, Quiz> = Object.fromEntries(
  raw.categories.map((rawCat) => {
    const questions: Question[] = rawCat.questions.map((q) => {
      const options: Option[] = q.options.map((o) => ({
        id: o.id,
        text: o.text,
      }));

      const question: Question = {
        id: q.id,
        categoryId: rawCat.id, // always derived from parent, never from JSON field
        prompt: q.prompt,
        options,
        correctOptionId: q.correctOptionId,
        explanation: q.explanation,
        ...(q.difficulty !== undefined ? { difficulty: q.difficulty } : {}),
      };

      return question;
    });

    const quiz: Quiz = {
      categoryId: rawCat.id,
      title: rawCat.title,
      description: rawCat.description,
      questions,
    };

    return [rawCat.id, quiz];
  })
);
