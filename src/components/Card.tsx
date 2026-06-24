// src/components/Card.tsx
import { ElementType, HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  className?: string;
  children?: ReactNode;
}

export function Card({ as: Tag = "div", className = "", children, ...rest }: CardProps) {
  return (
    <Tag
      {...rest}
      className={[
        "bg-white rounded-2xl border border-gray-200 shadow-sm",
        className,
      ]
        .join(" ")
        .trim()}
    >
      {children}
    </Tag>
  );
}
