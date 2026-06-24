// src/api/quizApi.ts
// Mock async API that reads from the typed seed and simulates network latency.
//
// QA failure-simulation hooks:
//   __setFailureRate(1)  — forces every call to reject ("100% failure")
//   __setFailureRate(0)  — restores normal success (default)
//   __setFailureRate(0.5) — 50% chance of failure per call
//
// Default failureRate is 0 (never fail) so normal app runs are reliable.

import { categories as seedCategories, quizzes } from "../data/seed";
import type { Category, Quiz } from "../types";

// ---------------------------------------------------------------------------
// Failure-rate switch (for QA / error-state testing)
// ---------------------------------------------------------------------------

let failureRate = 0;

/**
 * Set the probability [0..1] that the next API call will reject.
 * 0 = always succeed (default); 1 = always fail.
 * Intended for QA and error-UI testing only — do not call in production code.
 */
export function __setFailureRate(rate: number): void {
  failureRate = Math.min(1, Math.max(0, rate));
}

// ---------------------------------------------------------------------------
// Latency helpers
// ---------------------------------------------------------------------------

/** Returns a random integer in [300, 600] ms. */
const randomLatency = (): number => 300 + Math.floor(Math.random() * 301);

const delay = (ms: number): Promise<void> =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// Private simulate helper: delays then optionally rejects
// ---------------------------------------------------------------------------

async function simulate(): Promise<void> {
  await delay(randomLatency());
  if (Math.random() < failureRate) {
    throw new Error("Network error: failed to load quiz data");
  }
}

// ---------------------------------------------------------------------------
// Public API surface (frozen by specs/02-data-contracts.md)
// ---------------------------------------------------------------------------

/**
 * Returns a deep copy of all categories.
 * Rejects with Error("Network error: failed to load quiz data") when
 * failure simulation is active.
 */
export async function getCategories(): Promise<Category[]> {
  await simulate();
  return structuredClone(seedCategories);
}

/**
 * Returns a deep copy of the quiz for the given categoryId.
 * Rejects with Error("Quiz not found for category: <id>") when categoryId
 * does not exist in the seed.
 * Also rejects with Error("Network error: …") when failure simulation is active.
 */
export async function getQuiz(categoryId: string): Promise<Quiz> {
  await simulate();
  const quiz = quizzes[categoryId];
  if (!quiz) {
    throw new Error("Quiz not found for category: " + categoryId);
  }
  return structuredClone(quiz);
}
