// src/App.tsx
// App shell with persistent top nav and react-router-dom v6 routes.
// NOTE: <BrowserRouter> is already provided by src/main.tsx — do NOT add another one here.
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { useAtomValue } from "jotai";
import { profileAtom } from "./state/atoms";
import { HomePage } from "./features/home/HomePage";
import { QuizPage } from "./features/quiz/QuizPage";
import { ResultsPage } from "./features/results/ResultsPage";
import { DashboardPage } from "./features/dashboard/DashboardPage";

export default function App() {
  const profile = useAtomValue(profileAtom);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top navigation */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <nav
          className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between"
          aria-label="Main navigation"
        >
          <NavLink
            to="/"
            className="font-bold text-brand-700 text-lg tracking-tight hover:text-brand-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            AI Quiz
          </NavLink>

          <div className="flex items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                [
                  "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                  isActive
                    ? "bg-brand-100 text-brand-800"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100",
                ].join(" ")
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                [
                  "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                  isActive
                    ? "bg-brand-100 text-brand-800"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100",
                ].join(" ")
              }
            >
              Dashboard
            </NavLink>

            {profile && (
              <span className="ml-2 pl-2 border-l border-gray-200 text-xs text-gray-500">
                {profile.username}
              </span>
            )}
          </div>
        </nav>
      </header>

      {/* Page content */}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/quiz/:categoryId" element={<QuizPage />} />
          <Route path="/results/:attemptId" element={<ResultsPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          {/* Catch-all: redirect unknown paths to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}
