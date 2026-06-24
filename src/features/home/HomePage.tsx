// src/features/home/HomePage.tsx
// Landing page: hero + optional profile form + category list.
// Fetches categories via getCategories(); shows loading/error/success states.
//
// QA: to force the API error state, open the browser console and run:
//   import { __setFailureRate } from '/src/api/quizApi.ts'; __setFailureRate(1);
// Then click "Retry". Reset with __setFailureRate(0).
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCategories } from "../../api/quizApi";
import type { Category } from "../../types";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { CategoryIcon } from "../../components/CategoryIcon";
import { ProfileForm } from "./ProfileForm";

type FetchState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "success"; categories: Category[] };

export function HomePage() {
  const navigate = useNavigate();
  const [fetchState, setFetchState] = useState<FetchState>({ kind: "loading" });

  const load = useCallback(() => {
    setFetchState({ kind: "loading" });
    getCategories()
      .then((cats) => setFetchState({ kind: "success", categories: cats }))
      .catch((err: unknown) =>
        setFetchState({
          kind: "error",
          message: err instanceof Error ? err.message : "Failed to load categories",
        })
      );
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main className="max-w-3xl mx-auto px-4 py-10 space-y-10">
      {/* Hero */}
      <section className="text-center space-y-3">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
          AI Development Quiz
        </h1>
        <p className="text-lg text-gray-500 max-w-xl mx-auto">
          Test and reinforce your AI development knowledge.
        </p>
      </section>

      {/* Profile */}
      <ProfileForm />

      {/* Category list */}
      <section aria-label="Quiz categories">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-gray-800">
            Choose a category
          </h2>
          <a
            href="/dashboard"
            onClick={(e) => {
              e.preventDefault();
              navigate("/dashboard");
            }}
            className="text-sm text-brand-600 hover:text-brand-800 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            View progress
          </a>
        </div>

        {fetchState.kind === "loading" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-40 bg-gray-100 rounded-2xl animate-pulse"
                aria-hidden="true"
              />
            ))}
          </div>
        )}

        {fetchState.kind === "error" && (
          <EmptyState
            icon="⚠️"
            title="Could not load categories"
            description={fetchState.message}
            action={
              <Button variant="primary" onClick={load}>
                Retry
              </Button>
            }
          />
        )}

        {fetchState.kind === "success" && (
          <>
            {fetchState.categories.length === 0 ? (
              <EmptyState
                icon="📭"
                title="No categories available"
                description="Check back later for new content."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {fetchState.categories.map((cat) => (
                  <CategoryCard
                    key={cat.id}
                    category={cat}
                    onStart={() => navigate(`/quiz/${cat.id}`)}
                  />
                ))}

                {/* "Create Your Own Quiz" coming-soon placeholder */}
                <Card className="p-5 flex flex-col gap-3 opacity-60">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl" aria-hidden="true">
                      ✏️
                    </span>
                    <Badge tone="neutral">Coming soon</Badge>
                  </div>
                  <h3 className="font-semibold text-gray-700">
                    Create Your Own Quiz
                  </h3>
                  <p className="text-sm text-gray-500 flex-1">
                    Build and share custom quizzes on any AI topic. Coming in a
                    future update.
                  </p>
                  <Button variant="secondary" disabled className="w-full">
                    Create Quiz
                  </Button>
                </Card>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}

interface CategoryCardProps {
  category: Category;
  onStart: () => void;
}

function CategoryCard({ category, onStart }: CategoryCardProps) {
  return (
    <Card className="p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        <CategoryIcon
          icon={category.icon}
          className="text-2xl mt-0.5 shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate">{category.title}</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {category.questionCount}{" "}
            {category.questionCount === 1 ? "question" : "questions"}
          </p>
        </div>
      </div>
      <p className="text-sm text-gray-600 flex-1">{category.description}</p>
      <Button variant="primary" size="md" className="w-full" onClick={onStart}>
        Start Quiz
      </Button>
    </Card>
  );
}
