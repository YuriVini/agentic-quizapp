# 🎬 Roteiro de Gravação — Agentic QuizApp

> **Para quê:** isto é o que você fala enquanto grava. Não é pra ler palavra por palavra —
> são pontos de apoio + falas sugeridas pra você não travar e não dar "tela morta".
> O desafio avalia **como você guia a IA e explica suas decisões**, então fale o *porquê*, sempre.
>
> Legenda: 💬 fala que você pode dizer quase verbatim · 🎯 pontos a tocar · ⏱ timing · 🖱 ação na tela

---

## ⏱ Visão geral do tempo (60 min, take único)

| Min | Fase | O que você faz | O que você fala |
|---|---|---|---|
| 0–3 | **Abertura** | Mostra a pasta no editor | A abordagem: AI-first, multi-agente, contract-first |
| 3–6 | **MESSAGE 1** | Cola o brief verbatim | Por que a 1ª mensagem é o enunciado puro |
| 6–13 | **MESSAGE 2 + specs** | Cola o kickoff; abre `specs/` | Passeia pelas specs e pelo contrato congelado |
| 13–16 | **Congelar contrato** | IA marca `FROZEN` | Por que congelar antes de paralelizar |
| 16–42 | **`/build`** ⭐ | Roda; acompanha os 3 agentes | O bloco principal: paralelismo + coordenação |
| 42–50 | **Integrar + rodar** | `npm run build` / `npm run dev` | Mostra o app de pé |
| 50–57 | **`/verify`** | Roda; corrige falhas | Critérios de aceite, edge cases |
| 57–60 | **Fecho** | Reload, retake, dashboard | Persistência + recap da abordagem |

> ⚠️ Os tempos são estimativa. O `/build` pode demorar — **enquanto roda, você narra** (blocos 4 e 5 abaixo têm assunto de sobra). Nunca fique em silêncio esperando.

---

## 🟢 Bloco 0 — Abertura (0–3 min)

🖱 Tela: projeto aberto no editor, mostrando a árvore de pastas.

💬 *"O desafio é construir um quiz app de conceitos de desenvolvimento com IA, em até 60 minutos, com a IA como desenvolvedora principal. A minha estratégia não é pedir 'escreve o app inteiro' — é montar um **sistema multi-agente** onde eu atuo como **orquestrador**. Antes de gravar, eu preparei só a camada de planejamento: as specs, o contrato de dados e a configuração dos agentes. O código do app, a pasta `src/`, está vazia de propósito — é o que vai ser gerado agora, ao vivo."*

🎯 Pontos:
- Setup permitido antes do rec = `.claude/` + `specs/` + scaffold do Vite + `npm install`.
- O que NÃO existe ainda: `src/` (o app). Isso é proposital — é o que o avaliador vê nascer.
- A tese: guiar IA > digitar código.

---

## 🟦 Bloco 1 — O prompt inicial (3–6 min)

🖱 Tela: abre `FIRST-PROMPT.md`.

💬 *"Eu separo o kickoff em duas mensagens. A primeira é o enunciado do desafio colado **verbatim** — a regra pede que a primeira mensagem seja o prompt original, então eu mantenho ele limpo, sem contaminar. Ele ancora a IA no problema."*

🖱 Cola a **MESSAGE 1** no Claude Code e envia.

💬 *"A segunda mensagem é a minha regência: eu mando a IA trabalhar AI-first e **usar o sistema que eu já montei** — ler as specs, congelar o contrato, e rodar o `/build`. Repara que eu não descrevo features aqui; eu aponto pro processo. É isso que transforma 'gerar código' em 'orquestrar agentes'."*

🎯 Pontos:
- MESSAGE 1 = brief puro (regra do desafio + fica bonito no `.chat-history`).
- MESSAGE 2 = 5 passos: ler → congelar contrato → scaffold → `/build` → `/verify`.

---

## 🟪 Bloco 2 — Arquitetura de pastas (6–13 min)

🖱 Cola a **MESSAGE 2** e envia. Enquanto a IA lê os arquivos, você passeia pela árvore.

💬 *"Enquanto a IA lê o contexto, deixa eu mostrar como o projeto está organizado. Tem duas camadas: a camada de raciocínio, que já existe, e o código do app, que ainda não."*

🎯 Use a metáfora (fala enquanto clica em cada pasta):
- 🧠 **`specs/` é o cérebro** — o "o quê" e o "como". Destaque o `02-data-contracts.md`: *"este é a **lei** do projeto — todos os tipos, a API, as chaves de storage, as regras de pontuação. É a fonte única da verdade."*
- ✋ **`.claude/` são as mãos** — `CLAUDE.md` (regras automáticas), os 4 subagentes, os comandos `/build` e `/verify`.
- 📋 **`COORDINATION.md` é o quadro compartilhado** — *"é aqui que os agentes deixam recado um pro outro."* (volto nisso no bloco do build.)
- 📦 **`src/` é o produto** — vazio agora, preenchido ao vivo.

💬 fecho do bloco: *"A regra mental é: o `specs/` define, o `.claude/` executa, o `COORDINATION.md` sincroniza, e o `src/` é o resultado."*

---

## 🟧 Bloco 3 — Congelar o contrato (13–16 min)

🖱 Tela: `specs/02-data-contracts.md` aberto.

💬 *"Antes de paralelizar qualquer coisa, eu congelo o contrato. Por quê? Porque vou ter três agentes escrevendo código ao mesmo tempo. Se eles não concordarem **antes** no formato dos dados — o que é uma `Question`, como se chama a função da API, qual a chave do localStorage — eles vão se contradizer. Com o contrato congelado, cada um programa contra uma interface fixa, sem precisar esperar o outro decidir nada."*

🎯 Pontos:
- Congelar = a IA marca a linha "Contracts" como `FROZEN` no `COORDINATION.md`.
- Daqui pra frente: implementação se ajusta ao contrato, nunca o contrário.
- Se precisar mudar o contrato: para tudo, anota, sobe versão, recongela.

---

## ⭐ Bloco 4 — `/build`: os 3 agentes em paralelo (16–42 min)

🖱 Roda `/build`. Este é o coração da apresentação. **Enquanto roda, você explica.**

💬 abertura: *"Agora eu rodo o `/build`. Ele faz quatro coisas: confirma o contrato congelado, dispara três subagentes **em paralelo**, integra o resultado e roda um agente de QA. Deixa eu explicar por que dá pra rodar os três ao mesmo tempo."*

🎯 O ponto central — **diretórios disjuntos**:
- *"Cada agente é dono de pastas que não se cruzam:"*
  - **`data-layer`** → tipos, dados, mock API, atoms de persistência.
  - **`quiz-engine`** → pontuação, validação, e o hook da sessão do quiz.
  - **`ui-components`** → componentes, telas, rotas, estilo.
- *"Como eles nunca tocam o mesmo arquivo, não tem conflito. Podem rodar simultâneos com segurança."*

🖱 Quando aparecerem atualizações, **abra o `COORDINATION.md`** e mostre as linhas sendo preenchidas.

💬 (este é o gancho da pergunta clássica "mas como os agentes ficam sabendo das mudanças um do outro?"):
*"Essa é a parte que eu mais gosto. Os agentes trabalham isolados — eles **não leem o código um do outro**. Então como o agente de UI sabe como chamar a API que o agente de dados acabou de escrever? Por duas coisas só: o **contrato congelado** e o **`COORDINATION.md`**. Cada agente publica aqui a interface que expôs — os nomes e assinaturas que ele exporta. O agente de UI lê esse recado, não o código. É assim que eles ficam sincronizados sem se atropelar."*

🎯 Se sobrar tempo de fala, justifique as escolhas de stack:
- **Vite + React + TS**: rápido, type-safe — e os tipos ajudam os agentes a não divergirem.
- **Jotai + `atomWithStorage`**: estado persistido com localStorage "de graça".
- **Mock API assíncrona** (não um objeto cru): simula latência e até falha, pra eu conseguir mostrar os estados de loading e de erro de verdade.
- **Conteúdo em JSON** (`quiz-content.json`): dá pra adicionar categoria/pergunta sem mexer em código — o requisito de "expansível".

---

## 🟨 Bloco 5 — Integrar e rodar (42–50 min)

🖱 Quando os 3 voltarem: o orquestrador reconcilia os imports e roda `npm run build`.

💬 *"Os três terminaram. Agora o orquestrador junta as pontas — confere que os imports entre as camadas batem — e roda o build pra garantir que compila sem erro de tipo."*

🖱 Roda `npm run dev` e abre no navegador. Mostra o fluxo:
- Home com as 3 categorias → começa um quiz → responde → **vê certo/errado + explicação** → progress "Question X of Y" → resultado com nota, % e mensagem motivacional.

💬 enquanto demonstra: *"Repara no fluxo de estado: a partida em si vive num `useReducer` efêmero — selecionar, confirmar, próxima. Quando termina, ele monta um `Attempt` e empurra pro Jotai, que persiste no localStorage."*

---

## 🟩 Bloco 6 — `/verify` (50–57 min)

🖱 Roda `/verify`.

💬 *"Por fim eu rodo o `/verify`. Ele percorre o checklist de critérios de aceite — UI clara, estado do quiz, persistência, mock API, validação, tratamento de erro, estilo — e reporta PASS ou FAIL item por item, com o arquivo responsável. Qualquer FAIL, eu conserto e rodo de novo."*

🎯 Se der FAIL: trate como parte do show. *"Achou um problema aqui — o avaliador quer ver eu guiando a correção, então vou pedir o fix no agente dono dessa pasta."*

---

## 🏁 Bloco 7 — Fecho (57–60 min)

🖱 Demonstra a persistência ao vivo:
- **Recarrega a página** → as tentativas e o usuário continuam lá.
- Mostra **Retake** e o **Dashboard** (histórico + progresso).

💬 fala de encerramento: *"Pra fechar: o app está completo e cumpre os critérios. Mas o que eu queria mostrar não era só o quiz — era o **método**. Eu congelei um contrato, paralelizei três agentes em territórios separados, e usei um quadro compartilhado pra eles se manterem em sincronia. Eu escrevi pouquíssimo código à mão; o meu trabalho foi **arquitetar e reger**. É assim que eu uso IA como desenvolvedora principal."*

---

## 🤔 Perguntas que o avaliador faz na cabeça (tenha a resposta pronta)

| Pergunta | Resposta de 1 frase |
|---|---|
| Por que multi-agente num app pequeno? | Demonstra workflow agentic (o que o desafio pede) e separa responsabilidades — escala melhor que um prompt gigante. |
| Como evita conflito entre agentes? | Diretórios disjuntos: nunca dois agentes no mesmo arquivo. |
| Como os agentes se mantêm sincronizados? | Contrato congelado (`specs/02`) + interfaces publicadas no `COORDINATION.md`. |
| Por que congelar o contrato antes? | Pra paralelizar com segurança — cada um programa contra uma interface fixa. |
| Por que mock API e não um objeto simples? | Pra simular latência e falha e mostrar loading/erro reais. |
| Como o conteúdo expande sem refatorar? | Tudo em `quiz-content.json`; a UI renderiza genérico a partir dos dados. |
| Onde está a persistência? | Jotai `atomWithStorage` → localStorage (`quizapp:profile`, `quizapp:attempts`). |

---

## 🗒 Cheat-sheet (se precisar consultar)

**Comandos:** `/build` (orquestra) · `/verify` (audita) · `npm run dev` · `npm run build`

**Agentes:** `data-layer` · `quiz-engine` · `ui-components` · `qa-reviewer`

**Contrato (`specs/02`):**
- Tipos: `Option`, `Question`, `Category`, `Quiz`, `Answer`, `Attempt`, `Profile`
- API: `getCategories(): Promise<Category[]>` · `getQuiz(categoryId): Promise<Quiz>` (300–600ms, pode rejeitar)
- Storage: `"quizapp:profile"` (Profile | null) · `"quizapp:attempts"` (Attempt[])
- Hook: `useQuizSession` → `start` · `select` · `confirm` · `next` · `reset` · `finish()`
- Scoring: `percentage = Math.round(score/total*100)`
- Feedback: ≥90 `"Excellent! 🎉"` · ≥70 `"Good job! You are getting there!"` · ≥50 `"Keep practicing!"` · <50 `"Needs review — give it another go!"`

**Rotas:** `/` · `/quiz/:categoryId` · `/results/:attemptId` · `/dashboard`

**Conteúdo:** `specs/quiz-content.json` — 3 categorias × 5 questões × 4 opções.

---

## 🆘 Plano B (se algo quebrar na gravação)

- **`npm run build` falha:** não entre em pânico — *"erro de integração é normal, vou pedir o fix no agente dono."* Mostra você lendo o erro e direcionando a correção. Isso conta a favor (você guiando).
- **Um agente sai do contrato:** aponte a divergência, cite o `specs/02` como lei, e peça o ajuste. Reforça a sua narrativa.
- **`/build` travou / muito lento:** rode os 3 subagentes manualmente (uma mensagem, três chamadas paralelas) — está descrito no `.claude/commands/build.md`.
- **Acabou o tempo no meio:** priorize Home → Quiz → Results (o fluxo central). Dashboard e perfil são "nice to have".

---

## ✅ Antes de apertar REC (checklist rápido)

- [ ] `npm install` já rodou (deps instaladas).
- [ ] `git init` + commit inicial (pra mostrar o diff do que a IA gerou).
- [ ] `src/` ainda **vazio** (a não ser pelo `main.tsx`/`index.css` do scaffold).
- [ ] Relógio do sistema visível na tela.
- [ ] Gravação de tela + `.chat-history`/log de interação ligados **antes** da MESSAGE 1.
- [ ] `FIRST-PROMPT.md` aberto num canto pra copiar as mensagens.
