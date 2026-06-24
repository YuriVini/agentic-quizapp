// src/features/results/ResultsPage.tsx
// Reads the Attempt from attemptsAtom by :attemptId.
// Does NOT persist (persistence happened in QuizPage when the session finished).
// Shows score, percentage, motivational feedback, and a full per-question review.
//
// CONTRACT NOTE: The Attempt type (specs/02-data-contracts.md) stores Answer records
// with { questionId, selectedOptionId, correct } only — it does NOT embed the question
// prompt/option text/explanation. To render a full "review previous answers" view
// (acceptance D4 / spec 05 §5.3) we re-fetch the quiz for the attempt's category via
// getQuiz(attempt.categoryId) — the seed is deterministic, so the questions match the
// ids stored on the attempt. This stays fully within the frozen contract (no Attempt
// shape change). Review is fetched lazily, only when the user opens it.
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAtomValue } from "jotai";
import { attemptsAtom } from "../../state/atoms";
import { getQuiz } from "../../api/quizApi";
import { feedbackFor, feedbackToneFor } from "../../lib/scoring";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { OptionButton } from "../../components/OptionButton";
import type { OptionState } from "../../components/OptionButton";
import type { Answer, Question, Quiz } from "../../types";

type ReviewState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "success"; questions: Record<string, Question> };

export function ResultsPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const attempts = useAtomValue(attemptsAtom);
  const [showReview, setShowReview] = useState(false);
  const [review, setReview] = useState<ReviewState>({ kind: "idle" });

  const attempt = attempts.find((a) => a.id === attemptId);
  const categoryId = attempt?.categoryId;

  // If the route param changes to a different attempt (e.g. re-reviewing from the
  // dashboard without unmounting), collapse + reset the review so we don't show a
  // previous category's questions.
  useEffect(() => {
    setShowReview(false);
    setReview({ kind: "idle" });
  }, [attemptId]);

  // Lazily re-fetch the quiz the first time the review is opened, so we can show the
  // full prompt/options/explanation for each answered question. Fetch only from the
  // "idle" state so a failed fetch settles on "error" instead of retrying forever.
  useEffect(() => {
    if (!showReview || !categoryId) return;
    if (review.kind !== "idle") return;
    setReview({ kind: "loading" });
    getQuiz(categoryId)
      .then((quiz: Quiz) => {
        const byId: Record<string, Question> = {};
        for (const q of quiz.questions) byId[q.id] = q;
        setReview({ kind: "success", questions: byId });
      })
      .catch((err: unknown) =>
        setReview({
          kind: "error",
          message:
            err instanceof Error ? err.message : "Failed to load question details",
        })
      );
  }, [showReview, categoryId, review.kind]);

  if (!attempt) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-10">
        <EmptyState
          icon="🔍"
          title="Attempt not found"
          description="We could not find this quiz result. It may have been cleared or the link is invalid."
          action={
            <Button variant="primary" onClick={() => navigate("/")}>
              Start a quiz
            </Button>
          }
        />
      </main>
    );
  }

  const feedback = feedbackFor(attempt.percentage);
  const tone = feedbackToneFor(attempt.percentage);
  const percentLabel = `${attempt.percentage}%`;

  const finishedDate = (() => {
    try {
      return new Date(attempt.finishedAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return attempt.finishedAt;
    }
  })();

  return (
    <main className="max-w-2xl mx-auto px-4 py-10 space-y-8">
      {/* Score summary */}
      <div className="text-center space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">Quiz Complete!</h1>

        <Card className="p-8 inline-block w-full">
          <div className="space-y-3">
            <div className="text-6xl font-extrabold text-brand-600">
              {attempt.score}
              <span className="text-3xl text-gray-400 font-semibold">
                /{attempt.total}
              </span>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Badge tone={tone} className="text-base px-4 py-1">
                {percentLabel}
              </Badge>
            </div>
            <p className="text-xl font-semibold text-gray-700">{feedback}</p>
            <p className="text-sm text-gray-500">{attempt.categoryTitle}</p>
            <p className="text-xs text-gray-400">{finishedDate}</p>
          </div>
        </Card>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 justify-center">
        <Button
          variant="primary"
          size="lg"
          onClick={() => navigate(`/quiz/${attempt.categoryId}`)}
        >
          Retake Quiz
        </Button>
        <Button
          variant="secondary"
          size="lg"
          onClick={() => setShowReview((v) => !v)}
        >
          {showReview ? "Hide Review" : "Review Answers"}
        </Button>
        <Button variant="ghost" size="md" onClick={() => navigate("/")}>
          Back to Home
        </Button>
        <Button variant="ghost" size="md" onClick={() => navigate("/dashboard")}>
          View Dashboard
        </Button>
      </div>

      {/* Answer review */}
      {showReview && (
        <section className="space-y-4" aria-label="Answer review">
          <h2 className="text-lg font-semibold text-gray-800">Answer Review</h2>
          <p className="text-sm text-gray-500">
            Your response, the correct answer, and an explanation for each of the{" "}
            {attempt.total} questions.
          </p>

          {review.kind === "loading" && (
            <div className="flex justify-center py-6" aria-live="polite">
              <div className="animate-spin h-6 w-6 border-4 border-brand-500 border-t-transparent rounded-full" />
            </div>
          )}

          {review.kind === "error" && (
            <Card className="p-4 border-l-4 border-l-amber-400 flex items-center justify-between gap-3">
              <p className="text-sm text-gray-600">
                Couldn’t load the full question details ({review.message}). Showing
                a summary of your answers instead.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setReview({ kind: "idle" })}
              >
                Retry
              </Button>
            </Card>
          )}

          {attempt.answers.map((answer, idx) => (
            <AnswerReviewCard
              key={answer.questionId}
              index={idx}
              answer={answer}
              question={
                review.kind === "success"
                  ? review.questions[answer.questionId]
                  : undefined
              }
            />
          ))}
        </section>
      )}
    </main>
  );
}

interface AnswerReviewCardProps {
  index: number;
  answer: Answer;
  question?: Question;
}

/**
 * Full per-question review row. When the quiz has been re-fetched we render the
 * prompt, every option in read-only reveal mode (correct = green, the user's wrong
 * pick = red, others muted) and the explanation. Until then (or if the re-fetch
 * fails) we fall back to a compact correct/incorrect summary.
 */
function AnswerReviewCard({ index, answer, question }: AnswerReviewCardProps) {
  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center gap-3">
        <span
          className={[
            "inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold shrink-0",
            answer.correct
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700",
          ].join(" ")}
          aria-hidden="true"
        >
          {answer.correct ? "✓" : "✗"}
        </span>
        <p className="flex-1 min-w-0 text-sm font-semibold text-gray-700">
          Question {index + 1}
        </p>
        <Badge tone={answer.correct ? "great" : "low"}>
          {answer.correct ? "Correct" : "Incorrect"}
        </Badge>
      </div>

      {question ? (
        <>
          <p className="text-sm text-gray-900 font-medium leading-relaxed">
            {question.prompt}
          </p>
          <div className="space-y-2" role="group" aria-label="Options">
            {question.options.map((option) => (
              <OptionButton
                key={option.id}
                option={option}
                selected={answer.selectedOptionId === option.id}
                state={resolveReviewState(option.id, question, answer)}
                disabled
                onSelect={noop}
              />
            ))}
          </div>
          <div className="border-l-4 border-l-brand-400 pl-3">
            <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide mb-1">
              Explanation
            </p>
            <p className="text-sm text-gray-700 leading-relaxed">
              {question.explanation}
            </p>
          </div>
        </>
      ) : (
        <p className="text-xs text-gray-400 pl-11">
          Your answer: {answer.selectedOptionId}
        </p>
      )}
    </Card>
  );
}

function resolveReviewState(
  optionId: string,
  question: Question,
  answer: Answer
): OptionState {
  if (optionId === question.correctOptionId) return "correct";
  if (optionId === answer.selectedOptionId) return "incorrect";
  return "muted";
}

function noop() {
  /* options are read-only in review mode */
}
