# Agentic React — QuizApp (template do desafio)

> **Desafio:** Agentic React — QuizApp (FSL V2.0.0). Take único e contínuo, **máximo 60 minutos**,
> sem recursos externos além de docs oficiais. A IA é o **desenvolvedor principal** (~80%+ do código
> gerado por IA): você **conduz** a IA por prompts e workflows de agentes, em vez de codar à mão.

---

## 1. O que é

Este repositório é um **template pronto** para construir, ao vivo, um **AI Development Quiz App** —
um produto educacional onde a pessoa testa e reforça conceitos de desenvolvimento de software com IA
(design de agentes, prompt engineering, model selection). O fluxo do produto:

```
Home (lista de categorias) → escolher categoria → quiz começa → responder →
ver certo/errado + explicação → próxima → resultados → revisar respostas ou refazer
```

O que **já vem pronto** no template (autoria pré-gravação):

- Scaffold Vite + React 18 + TypeScript + Tailwind (`package.json`, `vite.config.ts`,
  `tailwind.config.js`, `tsconfig.json`, `index.html`, `.eslintrc.cjs`).
- **Specs** em `specs/` — incluindo o **contrato congelado** `specs/02-data-contracts.md` e o
  conteúdo semente `specs/quiz-content.json` (3 categorias × 5 perguntas × 4 opções).
- **Config de multi-agente** em `.claude/` — `CLAUDE.md`, o comando `/build`, e os subagentes.
- **`COORDINATION.md`** — o quadro de status compartilhado entre os agentes.

O que é gerado **ao vivo durante a gravação** (a IA escreve): **todo o `src/`** — `src/types`,
`src/data`, `src/api`, `src/state`, `src/lib`, `src/components`, `src/features/*`, `App.tsx`,
`main.tsx`, `index.css`.

**Stack (congelada — não substituir):** Vite + React 18 + TypeScript · Tailwind CSS · Jotai
(`atomWithStorage` para estado persistido) + hook `useQuizSession` baseado em `useReducer` para a
sessão ativa · react-router-dom v6 · Mock API assíncrona em `src/api` (lê a semente, simula
latência de ~300–600ms e consegue rejeitar para testar tratamento de erro) · persistência via
`localStorage`.

---

## 2. Setup ANTES de gravar

Tudo o que é **permitido** preparar antes de apertar o rec. Faça e deixe pronto:

- [ ] `cd /Users/yuri/Projects/agentic-quizapp`
- [ ] `npm install` — instalar dependências (sem isso o `npm run dev`/`build` falha na gravação).
- [ ] `git init && git add -A && git commit -m "template: scaffold + specs + .claude"` — base limpa
      para mostrar o diff do que a IA gerou.
- [ ] Abrir o **Claude Code** na raiz do projeto e confirmar que ele lê `.claude/CLAUDE.md`,
      o comando `/build` e os subagentes (`/agents`).
- [ ] Conferir que `specs/02-data-contracts.md` e `specs/quiz-content.json` existem e estão coerentes.
- [ ] **Não** escrever nada em `src/` ainda — esse código é o que a IA produz no take.
- [ ] Iniciar a gravação e o log de interação (`.chat-history`) **antes** da primeira mensagem.

---

## 3. Como rodar o desafio

Durante a gravação, conduza a IA por prompts (veja `FIRST-PROMPT.md` para o texto exato):

1. **MESSAGE 1 — orientar.** Cole a MESSAGE 1 do `FIRST-PROMPT.md`. Ela manda a IA ler
   `CLAUDE.md`, as `specs/` (sobretudo o contrato congelado `specs/02-data-contracts.md`) e o
   `COORDINATION.md`, e confirmar o plano antes de codar.
2. **MESSAGE 2 — construir.** Cole a MESSAGE 2 / rode **`/build`**. O orquestrador congela os
   contratos, dispara os **três subagentes em paralelo** em diretórios disjuntos, integra e roda o
   build.
3. **Verificar.** Rode **`/verify`** (ou peça a revisão de QA) para validar os critérios de aceite
   contra `specs/06-acceptance-criteria.md`, exercitar edge cases (histórico vazio, falha da API,
   refazer reseta a sessão, refresh persiste perfil + tentativas, arredondamento do percentual,
   última pergunta → resultados) e rodar `npm run build`.

Para inspecionar o app a qualquer momento: `npm run dev`. Para validar o build de produção:
`npm run build` (type-check + build). Conforme `CLAUDE.md`, **`npm run build` verde é a definição
de pronto** de cada mudança.

---

## 4. Como o multi-agente funciona

A ideia central é simples: **congelar o contrato primeiro, depois paralelizar com segurança.**

1. **Contratos congelados.** `specs/02-data-contracts.md` é a **fonte única da verdade** (tipos,
   superfície da Mock API, chaves de `localStorage`, regras de scoring/feedback). Uma vez congelado,
   ninguém edita o contrato — as implementações é que se ajustam a ele.
2. **Três subagentes em paralelo, em diretórios disjuntos** (zero conflito de arquivos):
   - **`data-layer`** → `src/types`, `src/data`, `src/api`, `src/state/atoms.ts` (atoms de persistência).
   - **`quiz-engine`** → `src/lib` (scoring/feedback/validação) + `src/state/useQuizSession.ts`.
   - **`ui-components`** → `src/components`, `src/features/*`, `App.tsx`, `main.tsx`, roteamento, Tailwind.
3. **`qa-reviewer`** → verifica os critérios de aceite, roda o build e checa edge cases.

**`COORDINATION.md` é o quadro compartilhado** e é o mecanismo de **manter os agentes atualizados das
alterações de cada um**: como os agentes trabalham em diretórios disjuntos e **não leem o código uns
dos outros**, eles se enxergam só por duas coisas — (a) o contrato congelado em `specs/02` e (b) as
**interfaces publicadas** que cada agente registra na sua linha do `COORDINATION.md`. Por isso a
regra é: **todo agente atualiza sua linha antes e depois de trabalhar** — status, arquivos tocados,
interface publicada (nomes exportados + assinaturas) e qualquer bloqueio. Se um agente precisa de
algo fora dos seus diretórios, ele **anota em `COORDINATION.md`** em vez de editar o arquivo de
outro. Mudança de contrato? Para tudo, registra em *Open questions / conflicts*, sobe a versão e o
orquestrador recongela — nunca diverge em silêncio.

---

## 5. Estrutura de pastas

```
agentic-quizapp/
├─ .claude/
│  ├─ CLAUDE.md              # memória do projeto (stack, contratos, workflow)
│  ├─ settings.json
│  ├─ agents/                # subagentes (data-layer, quiz-engine, ui-components, qa-reviewer)
│  ├─ commands/              # /build (orquestrador), /verify, ...
│  └─ workflows/
├─ specs/                    # FONTE DA VERDADE — congelada antes do build
│  ├─ 00-overview.md         # produto, fluxo, features
│  ├─ 01-architecture.md     # arquitetura, roteamento
│  ├─ 02-data-contracts.md   # contrato congelado (tipos, API, chaves, scoring)
│  ├─ 03-data-layer.md       # spec do agente data-layer
│  ├─ 04-quiz-engine.md      # spec do agente quiz-engine
│  ├─ 05-ui-views.md         # spec do agente ui-components
│  ├─ 06-acceptance-criteria.md
│  └─ quiz-content.json      # conteúdo semente (3 cat. × 5 perguntas × 4 opções)
├─ FIRST-PROMPT.md           # MESSAGE 1 / MESSAGE 2 para colar na gravação
├─ COORDINATION.md           # quadro de status compartilhado dos agentes
├─ README.md                 # este arquivo
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tailwind.config.js
├─ postcss.config.js
├─ tsconfig.json · tsconfig.node.json · .eslintrc.cjs · .gitignore
└─ src/                      # GERADO AO VIVO pela IA durante a gravação
   ├─ types/                 # tipos do domínio (fonte única) — data-layer
   ├─ data/                  # import da semente — data-layer
   ├─ api/quizApi.ts         # mock API assíncrona — data-layer
   ├─ state/
   │  ├─ atoms.ts            # atoms persistidos (Jotai) — data-layer
   │  └─ useQuizSession.ts   # sessão ativa (useReducer) — quiz-engine
   ├─ lib/                   # scoring/feedback/validação — quiz-engine
   ├─ components/            # Button, Card, ProgressBar, OptionButton, Badge, EmptyState — ui-components
   ├─ features/              # home | quiz | results | dashboard — ui-components
   ├─ App.tsx · main.tsx · index.css
```

---

## 6. Submissão

Entregue um **`.zip` sem `node_modules`** que inclua o **`.chat-history` / logs de interação** —
é exigência do desafio. Passo a passo:

- [ ] Garantir que o build passa: `npm run build`.
- [ ] **Exportar o transcript do Claude Code** (logs de interação) para o projeto:
  - Use o histórico da sessão do Claude Code (ex.: comando de export da sessão / arquivo de
    transcript) e salve como **`.chat-history`** (ou `chat-history/` com os logs) **na raiz** do
    projeto. Sem isso a submissão é inválida.
- [ ] Confirmar que `node_modules/` está fora (já listado no `.gitignore`).
- [ ] Zipar **sem** `node_modules`, por exemplo:

  ```bash
  cd /Users/yuri/Projects
  zip -r agentic-quizapp.zip agentic-quizapp \
    -x 'agentic-quizapp/node_modules/*' \
    -x 'agentic-quizapp/dist/*' \
    -x 'agentic-quizapp/.git/*'
  ```

- [ ] Conferir o conteúdo do zip (deve conter `src/`, `specs/`, `.claude/`, `COORDINATION.md`,
      `README.md` e o `.chat-history`):

  ```bash
  unzip -l agentic-quizapp.zip | grep -E 'chat-history|src/|specs/' | head
  ```

- [ ] Sanidade final: o zip **descompacta**, `npm install && npm run build` roda do zero, e os logs
      de interação estão presentes.
