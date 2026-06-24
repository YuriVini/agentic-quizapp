// src/lib/scoring.ts
// Pure scoring and feedback helpers — no React, no I/O.

import type { Answer } from "../types";

export interface ScoreResult {
  score: number;      // count of correct answers
  total: number;      // answers.length
  percentage: number; // Math.round(score / total * 100); 0 when total === 0
}

/**
 * Compute score, total, and percentage from a completed set of answers.
 * Guards against divide-by-zero when total === 0.
 */
export function scoreAttempt(answers: Answer[]): ScoreResult {
  const total = answers.length;
  if (total === 0) {
    return { score: 0, total: 0, percentage: 0 };
  }
  const score = answers.filter((a) => a.correct === true).length;
  const percentage = Math.round((score / total) * 100);
  return { score, total, percentage };
}

/**
 * Return a human-readable performance message for a given percentage.
 * Thresholds and strings are frozen in specs/02-data-contracts.md §5.
 */
export function feedbackFor(percentage: number): string {
  if (percentage >= 90) return "Excellent! 🎉";
  if (percentage >= 70) return "Good job! You are getting there!";
  if (percentage >= 50) return "Keep practicing!";
  return "Needs review — give it another go!";
}

/**
 * Optional additive helper for UI color-coding.
 * Does NOT change the feedback message strings above.
 */
export function feedbackToneFor(percentage: number): "great" | "good" | "ok" | "low" {
  if (percentage >= 90) return "great";
  if (percentage >= 70) return "good";
  if (percentage >= 50) return "ok";
  return "low";
}
