// src/state/atoms.ts
// Jotai persistence atoms backed by localStorage.
// Keys are FROZEN by specs/02-data-contracts.md — do not change them.

import { atom } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";
import type { Attempt, Profile } from "../types";

// ---------------------------------------------------------------------------
// Safe JSON storage — guards against corrupt localStorage values.
// If JSON.parse throws (corrupt / truncated data), falls back to the default
// value instead of crashing the app (acceptance criterion I7).
// ---------------------------------------------------------------------------

function makeSafeStorage<T>(defaultValue: T) {
  const base = createJSONStorage<T>(() => localStorage);
  return {
    ...base,
    getItem(key: string, initialValue: T): T {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) return initialValue;
        return JSON.parse(raw) as T;
      } catch {
        // Corrupt JSON — evict the bad value and fall back to the default.
        try {
          localStorage.removeItem(key);
        } catch {
          // If removeItem also fails (e.g. private-browsing quota edge case)
          // we can do nothing useful here; just return the default.
        }
        return defaultValue;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Persistence atoms
// ---------------------------------------------------------------------------

/**
 * User profile atom.
 * localStorage key: "quizapp:profile"
 * Type: Profile | null
 * Default: null
 */
export const profileAtom = atomWithStorage<Profile | null>(
  "quizapp:profile",
  null,
  makeSafeStorage<Profile | null>(null)
);

/**
 * Quiz attempt history atom.
 * localStorage key: "quizapp:attempts"
 * Type: Attempt[]
 * Default: []
 */
export const attemptsAtom = atomWithStorage<Attempt[]>(
  "quizapp:attempts",
  [],
  makeSafeStorage<Attempt[]>([])
);

// ---------------------------------------------------------------------------
// Write-only helper atom for appending a new attempt (newest first)
// ---------------------------------------------------------------------------

/**
 * Write-only atom for adding a completed attempt.
 * Usage: const addAttempt = useSetAtom(addAttemptAtom); addAttempt(attempt);
 * Prepends so the most recent attempt is always index 0.
 */
export const addAttemptAtom = atom(
  null,
  (get, set, attempt: Attempt) => {
    set(attemptsAtom, [attempt, ...get(attemptsAtom)]);
  }
);

// ---------------------------------------------------------------------------
// Optional derived read atoms (for Dashboard)
// ---------------------------------------------------------------------------

/** Total number of completed quiz attempts. */
export const attemptCountAtom = atom((get) => get(attemptsAtom).length);

/** Best (highest) percentage across all attempts; 0 if no attempts yet. */
export const bestPercentageAtom = atom((get) => {
  const attempts = get(attemptsAtom);
  return attempts.length ? Math.max(...attempts.map((a) => a.percentage)) : 0;
});
