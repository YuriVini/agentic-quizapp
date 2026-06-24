# 02 — Data Contracts (SINGLE SOURCE OF TRUTH)

> **Status:** FROZEN. Este arquivo é a fonte única de verdade para todos os agentes de implementação.
> Antes de escrever qualquer código, **todo agente DEVE ler este arquivo** e honrar exatamente os
> nomes de tipos, assinaturas, chaves de `localStorage`, atoms do Jotai e limiares de feedback aqui definidos.
>
> Os agentes `data-layer`, `quiz-engine` e `ui-components` trabalham em paralelo contra esta interface
> congelada, em diretórios **disjuntos**. A consistência entre eles depende inteiramente da fidelidade a
> este contrato. Identificadores de código, nomes de arquivo/diretório e chaves JSON são **English, verbatim**.

---

## 1. TypeScript Types

Fonte única dos tipos: `src/types/index.ts`. Os demais módulos importam destes tipos — **não** redefinem.
Cole as definições abaixo **verbatim**.

```ts
// src/types/index.ts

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
  startedAt: string; // ISO 8601 timestamp
  finishedAt: string; // ISO 8601 timestamp
}

export interface Profile {
  username: string;
  createdAt: string; // ISO 8601 timestamp
}
```

### Invariantes dos dados

- `correctOptionId` **DEVE** referenciar o `id` de uma `Option` existente dentro da **mesma** `Question`.
- Cada `Question` tem exatamente **4** `options` e exatamente **1** resposta correta.
- `Category.questionCount` reflete o número real de questões da categoria no conteúdo seedado.
- Todos os `id` são **slug strings estáveis** (ex.: `"agent-fundamentals"`, `"q-agent-1"`, `"opt-a"`).
- `percentage = Math.round(score / total * 100)`.
- Timestamps (`startedAt`, `finishedAt`, `createdAt`) são strings ISO 8601 (`new Date().toISOString()`).

---

## 2. Mock API Surface

Módulo: `src/api/quizApi.ts`. Lê do conteúdo seedado (`src/data`, que importa `specs/quiz-content.json`)
e simula latência de rede (~300–600ms). Ambas as funções **podem rejeitar** para exercitar o tratamento de erro.

```ts
// src/api/quizApi.ts

import type { Category, Quiz } from "../types";

export function getCategories(): Promise<Category[]>;

export function getQuiz(categoryId: string): Promise<Quiz>;
```

### Contrato de comportamento

- **Latência:** cada chamada resolve após um atraso simulado de ~300–600ms.
- **Erros:**
  - `getQuiz(categoryId)` rejeita se `categoryId` não existir no conteúdo seedado.
  - O módulo expõe um mecanismo para **forçar falha** (ex.: flag/variável `SIMULATE_FAILURE`),
    permitindo testar estados de erro na UI. Quando ativo, as funções rejeitam com um `Error` legível.
- **Imutabilidade:** a API retorna cópias/dados serializáveis; consumidores não devem mutar o conteúdo seedado.

---

## 3. localStorage Keys

Persistência via Jotai `atomWithStorage`. Chaves **verbatim**:

| Chave                 | Tipo            | Descrição                                  |
| --------------------- | --------------- | ------------------------------------------ |
| `"quizapp:profile"`   | `Profile \| null` | Perfil opcional do usuário.                |
| `"quizapp:attempts"`  | `Attempt[]`     | Histórico de tentativas concluídas.        |

Valores iniciais: `profile` → `null`; `attempts` → `[]`.

---

## 4. Jotai Atoms

Módulo: `src/state/atoms.ts`. Nomes de atoms **verbatim**:

```ts
// src/state/atoms.ts

import { atomWithStorage } from "jotai/utils";
import type { Profile, Attempt } from "../types";

export const profileAtom = atomWithStorage<Profile | null>(
  "quizapp:profile",
  null
);

export const attemptsAtom = atomWithStorage<Attempt[]>(
  "quizapp:attempts",
  []
);
```

- `profileAtom` → persiste em `"quizapp:profile"`.
- `attemptsAtom` → persiste em `"quizapp:attempts"`.

Novas tentativas são **prepend/append** em `attemptsAtom` ao finalizar um quiz (decisão de ordenação fica a cargo
do `ui-components`/`quiz-engine`, mas o tipo armazenado é sempre `Attempt[]`).

---

## 5. Scoring & Feedback

Módulo: `src/lib/scoring.ts`. Assinaturas e mensagens **verbatim**.

```ts
// src/lib/scoring.ts

import type { Answer } from "../types";

export function scoreAttempt(answers: Answer[]): {
  score: number;
  total: number;
  percentage: number;
};

export function feedbackFor(percentage: number): string;
```

### Contrato de `scoreAttempt`

- `total` = `answers.length`.
- `score` = número de `answers` com `correct === true`.
- `percentage` = `Math.round(score / total * 100)`.
- Caso de borda: `total === 0` → retorna `{ score: 0, total: 0, percentage: 0 }` (sem divisão por zero).

### Contrato de `feedbackFor` (limiares exatos)

| Condição          | Mensagem retornada                          |
| ----------------- | ------------------------------------------- |
| `percentage >= 90` | `"Excellent! 🎉"`                           |
| `percentage >= 70` | `"Good job! You are getting there!"`        |
| `percentage >= 50` | `"Keep practicing!"`                        |
| `percentage < 50`  | `"Needs review — give it another go!"`      |

Avaliação em cascata (primeiro limiar satisfeito vence), do maior para o menor.

---

## 6. Validation

Módulo: `src/lib/` (junto de `scoring.ts`). Usada para validar entrada de formulário (ex.: username do perfil)
e para guardas defensivas. Contrato mínimo:

```ts
// src/lib/validation.ts

import type { Question } from "../types";

export interface ValidationResult {
  valid: boolean;
  error?: string; // mensagem legível, exibida sob o input quando inválido
}

export function validateUsername(raw: string): ValidationResult;

export function isAnswerCorrect(question: Question, selectedOptionId: string): boolean;
```

Regras de `validateUsername` (aplicadas ao valor **trimado**), com mensagens **verbatim**:

| Condição (sobre o valor trimado)       | Resultado                                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| Vazio após trim                        | `{ valid: false, error: "Please enter a username." }`                                     |
| Comprimento < 2                        | `{ valid: false, error: "Username must be at least 2 characters." }`                      |
| Comprimento > 20                       | `{ valid: false, error: "Username must be 20 characters or fewer." }`                     |
| Contém char fora de `[A-Za-z0-9 _-]`   | `{ valid: false, error: "Use only letters, numbers, spaces, hyphens, or underscores." }`  |
| Caso contrário                         | `{ valid: true }`                                                                          |

`isAnswerCorrect(question, selectedOptionId)` retorna `selectedOptionId === question.correctOptionId` —
é o **único** lugar onde a correção é decidida, para que reducer e testes concordem.

---

## 7. `useQuizSession` Hook

Módulo: `src/state/useQuizSession.ts`. Implementado com `useReducer` para gerenciar a sessão de quiz **ativa**
(estado efêmero em memória; persistência de histórico é via `attemptsAtom`).

### State shape

```ts
// src/state/useQuizSession.ts

import type { Quiz, Question, Answer, Attempt } from "../types";

type SessionStatus = "idle" | "active" | "finished";

export interface QuizSessionState {
  status: SessionStatus;
  quiz: Quiz | null;
  currentIndex: number;             // índice 0-based em quiz.questions
  selectedOptionId: string | null;  // seleção atual, ANTES de confirmar
  isAnswered: boolean;              // true após confirmar a questão atual
  answers: Answer[];                // acumulado, um por questão confirmada
  startedAt: string | null;        // ISO, setado em start()
}
```

### Actions (API do hook)

Modelo **select → confirm → next** (o feedback imediato acontece no `confirm`). O hook expõe métodos
nomeados + uma view derivada, para a UI nunca acessar o reducer diretamente:

```ts
export interface UseQuizSession {
  // estado + view derivada
  status: SessionStatus;
  quiz: Quiz | null;
  currentQuestion: Question | null; // quiz.questions[currentIndex] ou null
  currentIndex: number;
  questionNumber: number;           // currentIndex + 1 (1-based, "Question X of Y")
  totalQuestions: number;           // quiz?.questions.length ?? 0
  selectedOptionId: string | null;
  isAnswered: boolean;
  isLastQuestion: boolean;
  answers: Answer[];
  progress: number;                 // 0..1 = questionNumber / totalQuestions

  // ações
  start: (quiz: Quiz) => void;
  select: (optionId: string) => void;
  confirm: () => void;
  next: () => void;
  reset: () => void;

  // finalização
  finish: () => Attempt;            // monta o Attempt a partir do estado; NÃO persiste
}

export function useQuizSession(): UseQuizSession;
```

### Contrato de comportamento

- `start(quiz)`: `status = "active"`, `currentIndex = 0`, `answers = []`, `selectedOptionId = null`,
  `isAnswered = false`, `startedAt = now`.
- `select(optionId)`: ignora se `isAnswered`; senão fixa `selectedOptionId`.
- `confirm()`: ignora se não há `selectedOptionId` ou já `isAnswered`. Deriva `correct` via
  `isAnswerCorrect`, faz push de `{ questionId, selectedOptionId, correct }` em `answers`, `isAnswered = true`.
  É o momento do **feedback imediato** (a UI revela correto/incorreto + explicação).
- `next()`: válido apenas quando `isAnswered`. Se `currentIndex < última` → avança, zera `selectedOptionId`
  e `isAnswered`; se na última → `status = "finished"`.
- `reset()`: volta ao estado `idle` inicial (usado por "Retake"/sair).
- `finish()`: builder puro sobre o estado atual; retorna um `Attempt` (`id` via `crypto.randomUUID()`,
  `finishedAt = new Date().toISOString()`). **Não** escreve em storage — quem persiste é a UI, via
  `addAttemptAtom`. Detalhes em [`specs/04-quiz-engine.md`](./04-quiz-engine.md) §5.

---

## 8. Quiz Content (seed)

Arquivo: `specs/quiz-content.json`. Estrutura honra os tipos da seção 1.

- Exatamente **3 categorias**: Agent Fundamentals, Prompt Engineering, Model Selection.
- Exatamente **5 questões** por categoria, **4 opções** cada, **1 correta**, com `explanation` clara.
- `correctOptionId` referencia um `id` de `Option` existente na mesma questão.
- `id`s são slug strings estáveis.

`src/data` importa este JSON e o expõe à `src/api/quizApi.ts`. **Nenhuma** alteração de código é necessária
para adicionar/expandir categorias ou questões — basta editar o JSON (requisito de Content Expansion).

---

## 9. Change Protocol

Este arquivo é a **fonte única de verdade** dos contratos. Se algum agente precisar alterar um contrato
(tipo, assinatura, chave de storage, atom, limiar de feedback, ou shape/actions do `useQuizSession`):

1. **Atualize PRIMEIRO este arquivo** (`specs/02-data-contracts.md`) com a mudança.
2. **Anuncie em `COORDINATION.md`** (status board compartilhado): o que mudou, por quê, e quais diretórios/
   interfaces são afetados — **antes** que outros agentes passem a depender da mudança.
3. Só então implemente. Mudanças não anunciadas que quebrem a interface congelada são consideradas regressões.
