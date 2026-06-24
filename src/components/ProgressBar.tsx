// src/components/ProgressBar.tsx

export interface ProgressBarProps {
  /** 0..1 fraction of completion */
  value: number;
  className?: string;
}

export function ProgressBar({ value, className = "" }: ProgressBarProps) {
  const clampedValue = Math.min(1, Math.max(0, value));
  const percentage = Math.round(clampedValue * 100);

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
      aria-label={`Progress: ${percentage}%`}
      className={["w-full h-2.5 bg-gray-200 rounded-full overflow-hidden", className]
        .join(" ")
        .trim()}
    >
      <div
        className="h-full bg-brand-500 rounded-full transition-all duration-500 ease-out"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
