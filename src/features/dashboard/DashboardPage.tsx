// src/features/dashboard/DashboardPage.tsx
// Reads attemptsAtom (newest first, prepended by addAttemptAtom).
// Shows summary tiles, a mini progress-over-time sparkline, and an attempt list.
// Uses EmptyState when no attempts exist.
import { useNavigate } from "react-router-dom";
import { useAtomValue } from "jotai";
import { attemptsAtom, profileAtom } from "../../state/atoms";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import type { BadgeTone } from "../../components/Badge";

function percentageTone(pct: number): BadgeTone {
  if (pct >= 90) return "great";
  if (pct >= 70) return "good";
  if (pct >= 50) return "ok";
  return "low";
}

function formatDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return isoString;
  }
}

export function DashboardPage() {
  const navigate = useNavigate();
  const attempts = useAtomValue(attemptsAtom);
  const profile = useAtomValue(profileAtom);

  if (attempts.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Dashboard</h1>
        <EmptyState
          icon="📊"
          title="No attempts yet — take your first quiz!"
          description="Complete a quiz to start tracking your progress here."
          action={
            <Button variant="primary" onClick={() => navigate("/")}>
              Browse quizzes
            </Button>
          }
        />
      </main>
    );
  }

  // Compute aggregates
  const total = attempts.length;
  const best = Math.max(...attempts.map((a) => a.percentage));
  const average = Math.round(
    attempts.reduce((sum, a) => sum + a.percentage, 0) / total
  );
  const lastAttempt = attempts[0]; // newest first

  // Sparkline data: up to last 10 attempts, left = oldest, right = newest
  const sparklineData = [...attempts].reverse().slice(-10);

  return (
    <main className="max-w-3xl mx-auto px-4 py-10 space-y-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          {profile && (
            <p className="text-sm text-gray-500 mt-0.5">
              Welcome, {profile.username}
            </p>
          )}
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate("/")}>
          Take a quiz
        </Button>
      </div>

      {/* Summary tiles */}
      <section aria-label="Summary statistics">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <SummaryTile label="Total attempts" value={String(total)} />
          <SummaryTile label="Best score" value={`${best}%`} />
          <SummaryTile label="Average" value={`${average}%`} />
          <SummaryTile label="Last played" value={formatDate(lastAttempt.finishedAt)} small />
        </div>
      </section>

      {/* Progress sparkline */}
      <section aria-label="Progress over time">
        <h2 className="text-base font-semibold text-gray-700 mb-3">
          Recent progress
        </h2>
        <Card className="p-5">
          <Sparkline data={sparklineData.map((a) => a.percentage)} />
          <div className="flex justify-between text-xs text-gray-400 mt-2">
            <span>Oldest</span>
            <span>Most recent</span>
          </div>
        </Card>
      </section>

      {/* Attempt history table */}
      <section aria-label="Attempt history">
        <h2 className="text-base font-semibold text-gray-700 mb-3">
          History
        </h2>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-semibold text-gray-600">
                    Category
                  </th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600">
                    Score
                  </th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-600">
                    Percentage
                  </th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-600">
                    Date
                  </th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-600">
                    Review
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {attempts.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-800 font-medium">
                      {attempt.categoryTitle}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">
                      {attempt.score}/{attempt.total}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge tone={percentageTone(attempt.percentage)}>
                        {attempt.percentage}%
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-500">
                      {formatDate(attempt.finishedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/results/${attempt.id}`)}
                        className="text-brand-600 hover:text-brand-800 text-xs font-medium underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>
    </main>
  );
}

interface SummaryTileProps {
  label: string;
  value: string;
  small?: boolean;
}

function SummaryTile({ label, value, small = false }: SummaryTileProps) {
  return (
    <Card className="p-4 text-center space-y-1">
      <p className={["font-bold text-brand-700", small ? "text-lg" : "text-2xl"].join(" ")}>
        {value}
      </p>
      <p className="text-xs text-gray-500">{label}</p>
    </Card>
  );
}

interface SparklineProps {
  /** Array of percentages (0-100), left = oldest, right = newest */
  data: number[];
}

function Sparkline({ data }: SparklineProps) {
  if (data.length === 0) return null;

  const height = 60;
  const width = 300;
  const padding = 8;
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;

  const points = data.map((pct, i) => {
    const x = padding + (data.length === 1 ? usableWidth / 2 : (i / (data.length - 1)) * usableWidth);
    const y = padding + usableHeight - (pct / 100) * usableHeight;
    return { x, y, pct };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="w-full overflow-hidden" aria-hidden="true">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height: `${height}px` }}
      >
        {/* Grid lines */}
        {[0, 50, 100].map((pct) => {
          const y = padding + usableHeight - (pct / 100) * usableHeight;
          return (
            <line
              key={pct}
              x1={padding}
              y1={y}
              x2={width - padding}
              y2={y}
              stroke="#e5e7eb"
              strokeWidth="1"
            />
          );
        })}

        {/* Sparkline */}
        <polyline
          points={polylinePoints}
          fill="none"
          stroke="#6366f1"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill="#6366f1" />
        ))}
      </svg>

      {/* Value labels below bars */}
      <div className="flex justify-between mt-1 gap-1">
        {data.map((pct, i) => (
          <span
            key={i}
            className="text-xs text-gray-500 text-center"
            style={{ flex: "1 1 0" }}
          >
            {pct}%
          </span>
        ))}
      </div>
    </div>
  );
}
