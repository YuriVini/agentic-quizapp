// src/lib/validation.ts
// Input validation and answer-correctness helpers — pure functions, no React.

import type { Question } from "../types";

export interface ValidationResult {
  valid: boolean;
  error?: string; // human-readable message shown under the input when invalid
}

/**
 * Validate a username string.
 * Rules are applied to the TRIMMED value, in order:
 *   1. Empty after trim          → "Please enter a username."
 *   2. Length < 2                → "Username must be at least 2 characters."
 *   3. Length > 20               → "Username must be 20 characters or fewer."
 *   4. Chars outside [A-Za-z0-9 _-] → "Use only letters, numbers, spaces, hyphens, or underscores."
 *   5. Otherwise                 → { valid: true }
 */
export function validateUsername(raw: string): ValidationResult {
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    return { valid: false, error: "Please enter a username." };
  }

  if (trimmed.length < 2) {
    return { valid: false, error: "Username must be at least 2 characters." };
  }

  if (trimmed.length > 20) {
    return { valid: false, error: "Username must be 20 characters or fewer." };
  }

  if (/[^A-Za-z0-9 _-]/.test(trimmed)) {
    return {
      valid: false,
      error: "Use only letters, numbers, spaces, hyphens, or underscores.",
    };
  }

  return { valid: true };
}

/**
 * Single source of answer correctness.
 * Returns true iff selectedOptionId matches the question's correctOptionId.
 */
export function isAnswerCorrect(
  question: Question,
  selectedOptionId: string,
): boolean {
  return selectedOptionId === question.correctOptionId;
}
