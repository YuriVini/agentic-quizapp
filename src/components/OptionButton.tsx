// src/components/OptionButton.tsx
import { KeyboardEvent } from "react";
import type { Option } from "../types";

export type OptionState = "idle" | "correct" | "incorrect" | "muted";

export interface OptionButtonProps {
  option: Option;
  selected: boolean;
  state: OptionState;
  disabled?: boolean;
  onSelect: (id: string) => void;
}

const stateConfig: Record<
  OptionState,
  { base: string; selected: string; icon: string | null }
> = {
  idle: {
    base: "border-gray-200 bg-white text-gray-800 hover:border-brand-400 hover:bg-brand-50",
    selected:
      "border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-300",
    icon: null,
  },
  correct: {
    base: "border-green-500 bg-green-50 text-green-800",
    selected: "border-green-600 bg-green-100 text-green-900 ring-2 ring-green-300",
    icon: "✓",
  },
  incorrect: {
    base: "border-gray-200 bg-gray-50 text-gray-500",
    selected: "border-red-500 bg-red-50 text-red-800 ring-2 ring-red-300",
    icon: "✗",
  },
  muted: {
    base: "border-gray-200 bg-gray-50 text-gray-400",
    selected: "border-gray-300 bg-gray-100 text-gray-500",
    icon: null,
  },
};

export function OptionButton({
  option,
  selected,
  state,
  disabled = false,
  onSelect,
}: OptionButtonProps) {
  const config = stateConfig[state];
  const isDisabled = disabled || state !== "idle";
  const appliedClass = selected ? config.selected : config.base;

  const handleClick = () => {
    if (!isDisabled) {
      onSelect(option.id);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-pressed={selected}
      className={[
        "w-full min-h-[44px] flex items-center gap-3 px-4 py-3 text-left",
        "rounded-xl border-2 font-medium text-sm",
        "transition-all duration-200",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-500",
        appliedClass,
        isDisabled ? "cursor-not-allowed" : "cursor-pointer",
      ]
        .join(" ")
        .trim()}
    >
      {config.icon && (
        <span
          className="shrink-0 w-5 h-5 flex items-center justify-center rounded-full text-xs font-bold"
          aria-hidden="true"
        >
          {config.icon}
        </span>
      )}
      <span className="flex-1">{option.text}</span>
    </button>
  );
}
