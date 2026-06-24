// src/components/CategoryIcon.tsx
// Maps Category.icon semantic names (from quiz-content.json) to display glyphs.
// The JSON stores names like "robot", "sparkles", "scale" — this component
// resolves them to visual representations without needing an icon library.

const ICON_MAP: Record<string, string> = {
  robot: "🤖",
  sparkles: "✨",
  scale: "⚖️",
  brain: "🧠",
  lightbulb: "💡",
  code: "💻",
  gear: "⚙️",
  chart: "📊",
  book: "📚",
  question: "❓",
};

export function resolveCategoryIcon(iconName?: string): string {
  if (!iconName) return "📝";
  return ICON_MAP[iconName] ?? "📝";
}

export interface CategoryIconProps {
  icon?: string;
  className?: string;
}

export function CategoryIcon({ icon, className = "" }: CategoryIconProps) {
  return (
    <span className={className} aria-hidden="true" role="img">
      {resolveCategoryIcon(icon)}
    </span>
  );
}
