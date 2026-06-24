// src/features/quiz/QuizPage.tsx
// Drives the active quiz session via useQuizSession.
// Fetches quiz data via getQuiz(categoryId) from useParams.
//
// QA tip: to force the API error state (including unknown categoryId error), call:
//   __setFailureRate(1)  — from the browser console after importing the module
// Or navigate to /quiz/nonexistent-id to trigger the "unknown categoryId" rejection.
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSetAtom } from "jotai";
import { getQuiz } from "../../api/quizApi";
import { addAttemptAtom } from "../../state/atoms";
import { useQuizSession } from "../../state/useQuizSession";
import type { Attempt, Option, Quiz } from "../../types";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ProgressBar } from "../../components/ProgressBar";
import { OptionButton } from "../../components/OptionButton";
import type { OptionState } from "../../components/OptionButton";

type FetchState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "success"; quiz: Quiz };

export function QuizPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();
  const addAttempt = useSetAtom(addAttemptAtom);
  const session = useQuizSession();

  const [fetchState, setFetchState] = useState<FetchState>({ kind: "loading" });
  // Ref to guard against calling start() more than once for the same quiz
  const startedQuizId = useRef<string | null>(null);
  // Ref to hold the finalized attempt so we persist+navigate exactly once.
  // finish() calls crypto.randomUUID() — must call it only once.
  const finalizedAttempt = useRef<Attempt | null>(null);

  // Fetch quiz on mount (or when categoryId changes)
  useEffect(() => {
    if (!categoryId) {
      setFetchState({ kind: "error", message: "No category specified." });
      return;
    }
    setFetchState({ kind: "loading" });
    getQuiz(categoryId)
      .then((quiz) => setFetchState({ kind: "success", quiz }))
      .catch((err: unknown) =>
        setFetchState({
          kind: "error",
          message:
            err instanceof Error ? err.message : "Failed to load quiz",
        })
      );
  }, [categoryId]);

  // Start the session ONCE when quiz loads — guarded by startedQuizId ref
  useEffect(() => {
    if (fetchState.kind !== "success") return;
    const quiz = fetchState.quiz;
    if (startedQuizId.current === quiz.categoryId) return;
    startedQuizId.current = quiz.categoryId;
    session.start(quiz);
  }, [fetchState, session]);

  // When the session finishes, build and persist the attempt exactly once, then navigate.
  // finish() generates a new randomUUID on each call — we capture it in a ref so
  // subsequent re-renders don't produce duplicate atoms entries or different IDs.
  useEffect(() => {
    if (session.status !== "finished") return;
    if (finalizedAttempt.current !== null) return; // already handled
    const attempt = session.finish();
    finalizedAttempt.current = attempt;
    addAttempt(attempt);
    navigate(`/results/${attempt.id}`, { replace: true });
  }, [session, addAttempt, navigate]);

  if (fetchState.kind === "loading") {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10">
        <div className="space-y-4 animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3" />
          <div className="h-2.5 bg-gray-200 rounded" />
          <div className="h-24 bg-gray-200 rounded-2xl" />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 bg-gray-200 rounded-xl" />
          ))}
        </div>
      </main>
    );
  }

  if (fetchState.kind === "error") {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10 text-center space-y-4">
        <div className="text-4xl" aria-hidden="true">
          ⚠️
        </div>
        <h2 className="text-xl font-semibold text-gray-800">
          Could not load quiz
        </h2>
        <p className="text-sm text-gray-500">{fetchState.message}</p>
        <Button variant="secondary" onClick={() => navigate("/")}>
          Back to Home
        </Button>
      </main>
    );
  }

  // Success path — show the active question
  const { quiz } = fetchState;

  // Guard: session might briefly be in "idle" before the start effect fires,
  // or "finished" before the navigate effect fires.
  if (session.status === "idle" || session.currentQuestion === null) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10 flex justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-brand-500 border-t-transparent rounded-full" />
      </main>
    );
  }

  if (session.status === "finished") {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10 flex justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-brand-500 border-t-transparent rounded-full" />
      </main>
    );
  }

  const { currentQuestion, questionNumber, totalQuestions, selectedOptionId, isAnswered, isLastQuestion, progress } = session;

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Quiz header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span className="font-medium text-brand-700">{quiz.title}</span>
          <span>
            Question {questionNumber} of {totalQuestions}
          </span>
        </div>
        <ProgressBar value={progress} />
      </div>

      {/* Question prompt */}
      <Card className="p-6">
        <p className="text-gray-900 font-medium text-base leading-relaxed">
          {currentQuestion.prompt}
        </p>
      </Card>

      {/* Options */}
      <div className="space-y-3" role="group" aria-label="Answer options">
        {currentQuestion.options.map((option: Option) => {
          const optState = resolveOptionState(option, currentQuestion, selectedOptionId, isAnswered);
          return (
            <OptionButton
              key={option.id}
              option={option}
              selected={selectedOptionId === option.id}
              state={optState}
              disabled={isAnswered}
              onSelect={session.select}
            />
          );
        })}
      </div>

      {/* Explanation (shown after confirming) */}
      {isAnswered && (
        <Card className="p-4 border-l-4 border-l-brand-400">
          <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-1">
            Explanation
          </p>
          <p className="text-sm text-gray-700 leading-relaxed">
            {currentQuestion.explanation}
          </p>
        </Card>
      )}

      {/* Action button */}
      <div className="flex gap-3">
        {!isAnswered ? (
          <Button
            variant="primary"
            size="lg"
            className="flex-1"
            disabled={!selectedOptionId}
            onClick={session.confirm}
          >
            Confirm Answer
          </Button>
        ) : (
          <>
            <Button
              variant="ghost"
              size="lg"
              onClick={() => {
                session.reset();
                // Same-route navigation does NOT remount QuizPage, so clear the
                // start-guard ref (and the finalize ref) by hand — otherwise the
                // start effect bails and the session is stuck in "idle" (I8).
                startedQuizId.current = null;
                finalizedAttempt.current = null;
                navigate(`/quiz/${categoryId}`);
              }}
            >
              Retake
            </Button>
            <Button
              variant="primary"
              size="lg"
              className="flex-1"
              onClick={session.next}
            >
              {isLastQuestion ? "See Results" : "Next Question"}
            </Button>
          </>
        )}
      </div>
    </main>
  );
}

/**
 * Determine the visual state for each option after answer reveal.
 */
function resolveOptionState(
  option: Option,
  question: { correctOptionId: string },
  selectedOptionId: string | null,
  isAnswered: boolean
): OptionState {
  if (!isAnswered) return "idle";
  if (option.id === question.correctOptionId) return "correct";
  if (option.id === selectedOptionId) return "incorrect";
  return "muted";
}
