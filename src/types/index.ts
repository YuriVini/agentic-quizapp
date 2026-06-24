// src/types/index.ts
// Single source of truth for all domain types.
// Other modules import from here — never redeclare.

export interface Option {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  categoryId: string;
  prompt: string;
  options: Option[];
  correctOptionId: string;
  explanation: string;
  difficulty?: "easy" | "medium" | "hard";
}

export interface Category {
  id: string;
  title: string;
  description: string;
  icon?: string;
  questionCount: number;
}

export interface Quiz {
  categoryId: string;
  title: string;
  description: string;
  questions: Question[];
}

export interface Answer {
  questionId: string;
  selectedOptionId: string;
  correct: boolean;
}

export interface Attempt {
  id: string;
  categoryId: string;
  categoryTitle: string;
  score: number;
  total: number;
  percentage: number;
  answers: Answer[];
  startedAt: string; // ISO 8601
  finishedAt: string; // ISO 8601
}

export interface Profile {
  username: string;
  createdAt: string; // ISO 8601
}
