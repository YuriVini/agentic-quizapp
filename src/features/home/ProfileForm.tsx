// src/features/home/ProfileForm.tsx
// Controlled username form with validation via validateUsername.
// Writes to profileAtom on valid submission.
// Profile is OPTIONAL — quiz flow is never gated on having a profile.
import { useState, useId } from "react";
import { useAtom } from "jotai";
import { profileAtom } from "../../state/atoms";
import { validateUsername } from "../../lib/validation";
import { Button } from "../../components/Button";
import type { Profile } from "../../types";

export function ProfileForm() {
  const [profile, setProfile] = useAtom(profileAtom);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const inputId = useId();
  const errorId = useId();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateUsername(input);
    if (!result.valid) {
      setError(result.error);
      return;
    }
    const newProfile: Profile = {
      username: input.trim(),
      createdAt: new Date().toISOString(),
    };
    setProfile(newProfile);
    setInput("");
    setError(undefined);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    if (error) setError(undefined);
  };

  const handleSwitchUser = () => {
    setProfile(null);
    setInput("");
    setError(undefined);
  };

  if (profile) {
    return (
      <div className="flex items-center gap-3 py-3 px-4 bg-brand-50 border border-brand-200 rounded-xl">
        <span className="text-2xl" aria-hidden="true">
          👋
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-brand-800">
            Welcome back, {profile.username}!
          </p>
          <p className="text-xs text-brand-600">
            Your quiz progress is being tracked.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSwitchUser}
          className="text-xs text-brand-600 hover:text-brand-800 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          Switch user
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <h2 className="text-base font-semibold text-gray-800 mb-1">
        Set your name (optional)
      </h2>
      <p className="text-sm text-gray-500 mb-4">
        Save your username to track progress across sessions.
      </p>
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex gap-2">
          <div className="flex-1">
            <label htmlFor={inputId} className="sr-only">
              Username
            </label>
            <input
              id={inputId}
              type="text"
              value={input}
              onChange={handleChange}
              placeholder="Enter username…"
              aria-invalid={error ? "true" : "false"}
              aria-describedby={error ? errorId : undefined}
              className={[
                "w-full px-3 py-2 rounded-xl border text-sm",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
                "transition-colors",
                error ? "border-red-400 bg-red-50" : "border-gray-300",
              ]
                .join(" ")
                .trim()}
            />
            {error && (
              <p
                id={errorId}
                role="alert"
                className="mt-1.5 text-xs text-red-600 font-medium"
              >
                {error}
              </p>
            )}
          </div>
          <Button type="submit" size="md" variant="primary">
            Save
          </Button>
        </div>
      </form>
    </div>
  );
}
