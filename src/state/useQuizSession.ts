// src/state/useQuizSession.ts
// useReducer-based hook that models ONE active quiz playthrough.
// UI-agnostic: no rendering, no fetch, no navigation.
// Does NOT import atoms.ts, src/api, or src/data.

import { useReducer, useCallback, useMemo } from "react";
import type { Quiz, Question, Answer, Attempt } from "../types";
import { scoreAttempt } from "../lib/scoring";
import { isAnswerCorrect } from "../lib/validation";

// ---------------------------------------------------------------------------
// Session types
// ---------------------------------------------------------------------------

type SessionStatus = "idle" | "active" | "finished";

interface SessionState {
  status: SessionStatus;
  quiz: Quiz | null;
  currentIndex: number;           // 0-based index into quiz.questions
  selectedOptionId: string | null; // current pick before confirm
  isAnswered: boolean;            // true once the current question is confirmed
  answers: Answer[];              // accumulated, one per confirmed question
  startedAt: string | null;       // ISO 8601, set on start()
}

// ---------------------------------------------------------------------------
// Public hook interface
// ---------------------------------------------------------------------------

export interface UseQuizSession {
  // state + derived view
  status: SessionStatus;
  quiz: Quiz | null;
  currentQuestion: Question | null; // quiz.questions[currentIndex] or null
  currentIndex: number;
  questionNumber: number;           // currentIndex + 1 (1-based, "Question X of Y")
  totalQuestions: number;           // quiz?.questions.length ?? 0
  selectedOptionId: string | null;
  isAnswered: boolean;
  isLastQuestion: boolean;
  answers: Answer[];
  progress: number;                 // 0..1 = questionNumber / totalQuestions (0 when total === 0)

  // actions
  start: (quiz: Quiz) => void;
  select: (optionId: string) => void;
  confirm: () => void;
  next: () => void;
  reset: () => void;

  // finalization
  finish: () => Attempt; // assembles Attempt from state; does NOT write to storage
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

type Action =
  | { type: "START"; quiz: Quiz }
  | { type: "SELECT"; optionId: string }
  | { type: "CONFIRM" }
  | { type: "NEXT" }
  | { type: "RESET" };

const INITIAL_STATE: SessionState = {
  status: "idle",
  quiz: null,
  currentIndex: 0,
  selectedOptionId: null,
  isAnswered: false,
  answers: [],
  startedAt: null,
};

function sessionReducer(state: SessionState, action: Action): SessionState {
  switch (action.type) {
    case "START": {
      return {
        status: "active",
        quiz: action.quiz,
        currentIndex: 0,
        selectedOptionId: null,
        isAnswered: false,
        answers: [],
        startedAt: new Date().toISOString(),
      };
    }

    case "SELECT": {
      // Ignore selection once the current question is already answered
      if (state.isAnswered) return state;
      return { ...state, selectedOptionId: action.optionId };
    }

    case "CONFIRM": {
      // Ignore if nothing selected or already answered
      if (!state.selectedOptionId || state.isAnswered) return state;
      if (!state.quiz) return state;

      const question = state.quiz.questions[state.currentIndex];
      if (!question) return state;

      const correct = isAnswerCorrect(question, state.selectedOptionId);
      const newAnswer: Answer = {
        questionId: question.id,
        selectedOptionId: state.selectedOptionId,
        correct,
      };

      return {
        ...state,
        isAnswered: true,
        answers: [...state.answers, newAnswer],
      };
    }

    case "NEXT": {
      // Only valid when the current question has been answered
      if (!state.isAnswered || !state.quiz) return state;

      const lastIndex = state.quiz.questions.length - 1;

      if (state.currentIndex < lastIndex) {
        // Advance to the next question
        return {
          ...state,
          currentIndex: state.currentIndex + 1,
          selectedOptionId: null,
          isAnswered: false,
        };
      }

      // On the last question — finish the session
      return { ...state, status: "finished" };
    }

    case "RESET": {
      return { ...INITIAL_STATE };
    }

    default: {
      // Exhaustive check: TypeScript will error if an action type is unhandled
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useQuizSession(): UseQuizSession {
  const [state, dispatch] = useReducer(sessionReducer, INITIAL_STATE);

  // Actions — stable references via useCallback
  const start = useCallback((quiz: Quiz) => {
    dispatch({ type: "START", quiz });
  }, []);

  const select = useCallback((optionId: string) => {
    dispatch({ type: "SELECT", optionId });
  }, []);

  const confirm = useCallback(() => {
    dispatch({ type: "CONFIRM" });
  }, []);

  const next = useCallback(() => {
    dispatch({ type: "NEXT" });
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: "RESET" });
  }, []);

  // finish() is a pure builder that assembles an Attempt from the current state.
  // It does NOT write to storage — the UI is responsible for persisting exactly once.
  const finish = useCallback((): Attempt => {
    const { score, total, percentage } = scoreAttempt(state.answers);
    return {
      id: crypto.randomUUID(),
      categoryId: state.quiz?.categoryId ?? "",
      categoryTitle: state.quiz?.title ?? "",
      score,
      total,
      percentage,
      answers: state.answers,
      startedAt: state.startedAt ?? new Date().toISOString(),
      finishedAt: new Date().toISOString(),
    };
  }, [state.answers, state.quiz, state.startedAt]);

  // Derived view — recompute only when relevant state slices change
  const totalQuestions = state.quiz?.questions.length ?? 0;
  const currentQuestion: Question | null =
    state.quiz?.questions[state.currentIndex] ?? null;
  const questionNumber = state.currentIndex + 1;
  const isLastQuestion =
    totalQuestions > 0 && state.currentIndex === totalQuestions - 1;
  const progress = totalQuestions === 0 ? 0 : questionNumber / totalQuestions;

  return useMemo(
    () => ({
      // state
      status: state.status,
      quiz: state.quiz,
      currentQuestion,
      currentIndex: state.currentIndex,
      questionNumber,
      totalQuestions,
      selectedOptionId: state.selectedOptionId,
      isAnswered: state.isAnswered,
      isLastQuestion,
      answers: state.answers,
      progress,

      // actions
      start,
      select,
      confirm,
      next,
      reset,
      finish,
    }),
    [
      state.status,
      state.quiz,
      currentQuestion,
      state.currentIndex,
      questionNumber,
      totalQuestions,
      state.selectedOptionId,
      state.isAnswered,
      isLastQuestion,
      state.answers,
      progress,
      start,
      select,
      confirm,
      next,
      reset,
      finish,
    ],
  );
}
