# 🎙️ Script de Narração (verbatim, técnico) — Agentic QuizApp

> **Como usar:** os trechos **🎙** são o que falar — leia em voz natural, pode adaptar.
> **[colchetes]** são ações na tela. Registro técnico: nomeie os padrões e os identificadores reais.
> Deixe este arquivo numa tela/aba que NÃO está sendo gravada. Se a IA está trabalhando, você está
> explicando uma decisão de arquitetura — nunca silêncio.

---

## CENA 1 — Abertura  ·  ~0:00–0:02

**[Gravação rodando. Editor na raiz do projeto, árvore de pastas visível.]**

🎙 "Fala, pessoal. Gravação rodando, relógio na tela. O desafio é um quiz app de conceitos de engenharia com IA, com a IA como dev principal e teto de sessenta minutos. A métrica de avaliação é o quão bem eu **conduzo** a IA, não quanto código eu digito — então eu otimizei pra isso."

🎙 "Em vez de um prompt monolítico do tipo 'gera o app inteiro', eu montei uma **orquestração multi-agente contract-first**. Eu sou o orquestrador; a IA executa em paralelo dentro de fronteiras que eu defini."

🎙 "No setup pré-gravação, que é permitido, eu provisionei só a camada de contrato e orquestração: as specs, o data contract congelado, as definições dos subagentes e os slash commands. O código de aplicação eu não toquei."

**[Clica na pasta `src/`, mostra que só tem o entrypoint do scaffold.]**

🎙 "O `src` está vazio de propósito — só o `main.tsx` e o `index.css` do scaffold do Vite. Todo o código de domínio é gerado ao vivo agora. Bora."

---

## CENA 2 — MESSAGE 1: o brief  ·  ~0:02–0:05

**[Abre `FIRST-PROMPT.md`, seleciona a MESSAGE 1.]**

🎙 "O kickoff são duas mensagens. A primeira é o enunciado colado verbatim — requisito do desafio. Eu mantenho ele sem instrução minha pra não enviesar o contexto inicial e pra o `.chat-history` registrar a âncora limpa."

**[Cola a MESSAGE 1 e envia.]**

🎙 "Com isso a IA já tem o domínio do problema: o user flow, as features e os acceptance criteria que vão virar o checklist de verificação lá no fim."

---

## CENA 3 — MESSAGE 2 + tour pelas specs  ·  ~0:05–0:12

**[Seleciona a MESSAGE 2, cola e envia.]**

🎙 "A segunda mensagem é a orquestração. Repara que ela não especifica feature nenhuma — ela aponta pro **processo**: ler as specs, congelar o contrato, e disparar o pipeline de build. É a diferença entre 'gerar código' e 'orquestrar agentes contra uma interface'."

**[Enquanto a IA indexa os arquivos, navega pela árvore.]**

🎙 "Enquanto ela carrega o contexto, deixa eu mostrar o layout. São duas camadas: a de especificação, que já existe, e o código de implementação, que ainda não."

**[Abre `specs/02-data-contracts.md`.]**

🎙 "Esse arquivo é o núcleo: o **data contract**, e ele é a single source of truth. Define os sete tipos do domínio — `Option`, `Question`, `Category`, `Quiz`, `Answer`, `Attempt` e `Profile` — a superfície da mock API, as chaves de persistência, e o contrato de scoring com os thresholds exatos."

🎙 "Como é TypeScript em strict mode, esse contrato não é documentação morta — ele vira tipo verificável em compile time. Se um agente divergir do shape, o `tsc` quebra. O contrato se auto-impõe."

**[Clica na pasta `.claude/`.]**

🎙 "Aqui em `.claude` ficam os executores: quatro subagentes com escopo de diretório, mais os slash commands `/build` e `/verify`."

**[Abre `COORDINATION.md` rapidamente.]**

🎙 "E esse `COORDINATION` funciona como um **registry de interfaces publicadas** entre os agentes — é o mecanismo de integração. Já volto nele."

---

## CENA 4 — Congelar o contrato  ·  ~0:12–0:15

**[Volta no `specs/02-data-contracts.md`.]**

🎙 "Antes de qualquer implementação, eu congelo o contrato. Essa é a decisão de arquitetura que destrava tudo o resto, então deixa eu justificar."

🎙 "Eu vou fazer **fan-out de três agentes concorrentes**. O risco clássico de paralelizar é race condition de design: dois agentes decidindo shapes incompatíveis pra mesma fronteira. Congelando o contrato antes, eu elimino esse risco — cada agente programa contra uma interface estável e imutável."

🎙 "É essencialmente programação por interface aplicada a agentes: a fronteira é fixada primeiro, a implementação vem depois e atrás dela."

**[A IA marca o contrato como FROZEN no `COORDINATION.md`.]**

🎙 "Contrato congelado e versionado. Invariante a partir daqui: implementação conforma ao contrato; o contrato nunca muda pra acomodar implementação. Se for inevitável mudar, o protocolo é parar, registrar, subir versão e recongelar."

---

## CENA 5 — `/build`: o coração  ·  ~0:15–0:42  ⭐

**[Roda `/build`.]**

🎙 "Rodo o `/build`. O pipeline tem quatro estágios: valida e congela o contrato, faz fan-out de três subagentes em paralelo, integra, e por fim dispara um agente de QA como gate de verificação."

🎙 "Enquanto roda, deixa eu explicar por que o paralelismo é seguro aqui."

> **Vá falando estes blocos, um a um, no ritmo do build:**

**[Bloco A — write-sets disjuntos]**
🎙 "A chave é que cada agente tem **ownership exclusivo de um conjunto de diretórios disjunto**. O `data-layer` é dono de `types`, `data`, `api` e dos atoms de persistência. O `quiz-engine` é dono de `lib` — scoring e validação — e do hook de sessão. O `ui-components` é dono de `components`, `features`, rotas e estilo."

🎙 "Como os write-sets não têm interseção, não existe edição concorrente do mesmo arquivo. Zero merge conflict por construção — não é sorte, é a topologia que garante."

**[Bloco B — o registry de coordenação]**
🎙 "Olha o quadro de coordenação preenchendo. Cada agente atualiza a linha dele: status, arquivos tocados, e — o mais importante — a **interface que publicou**, com os símbolos exportados e as assinaturas."

**[Bloco C — como a sincronização funciona de fato]**
🎙 "Aqui está o ponto não-trivial: os agentes têm contextos isolados, eles **não leem o código-fonte um do outro**. Então como o `ui-components` consome a API que o `data-layer` acabou de escrever?"

🎙 "Por duas referências, só: o contrato congelado e esse registry. O `ui-components` programa contra a assinatura publicada — `getCategories` retornando `Promise<Category[]>`, `getQuiz(categoryId)` retornando `Promise<Quiz>` — sem nunca abrir o `quizApi.ts`. O contrato dá o shape; o registry dá a interface concreta. É loose coupling levado pro nível de agente."

🎙 "Efeito colateral disso: a integração no fim é praticamente mecânica, porque as fronteiras já estavam fixadas antes de uma linha ser escrita."

**[Bloco D — decisões de implementação, se sobrar fala]**
🎙 "Algumas decisões técnicas que valem citar. A mock API é assíncrona com latência simulada de trezentos a seiscentos milissegundos e um `__setFailureRate` injetável — assim eu consigo forçar o caminho de erro de forma determinística e provar os estados de loading e de falha. E ela retorna `structuredClone` dos dados, pra nenhum consumidor mutar o seed em memória."

🎙 "O estado da partida é uma **máquina de estados num `useReducer`** — status `idle`, `active`, `finished`, com as ações `start`, `select`, `confirm`, `next`, `reset`. O `confirm` é que dispara o feedback imediato. E o `finish` é um builder puro: monta o `Attempt` mas **não persiste** — quem persiste é a camada de UI, via um atom write-only. Isso mantém o reducer puro e testável, sem acoplar I/O."

🎙 "E a persistência é Jotai com `atomWithStorage` serializando pro localStorage nas chaves `quizapp:profile` e `quizapp:attempts`. Conteúdo todo em JSON, então adicionar categoria ou pergunta é data change, não code change."

---

## CENA 6 — Integrar e validar de pé  ·  ~0:42–0:50

**[Os três voltaram. Orquestrador roda `npm run build`.]**

🎙 "Os três fan-outs retornaram. O orquestrador reconcilia os imports nas fronteiras e roda o `npm run build`, que é `tsc` seguido do build do Vite — ou seja, type-check completo. Se os agentes respeitaram o contrato, isso passa direto."

**[Build verde. Roda `npm run dev`, abre no navegador.]**

🎙 "Verde. Type-check limpo. Vamos exercitar em runtime."

**[Home → escolhe categoria → responde uma pergunta.]**

🎙 "Home renderizando as categorias a partir do `getCategories`. Seleciono uma categoria, o que navega pra rota `quiz/:categoryId`, que faz fetch do quiz e inicializa a sessão com `start`."

**[Responde, mostra o feedback.]**

🎙 "Seleciono uma opção, confirmo — e o reducer resolve a correção comparando com o `correctOptionId`, marca como respondida e revela o feedback com a explicação na hora."

🎙 "Repara na separação de estado: a sessão é efêmera no reducer; quando ela transiciona pra `finished`, eu monto o `Attempt` com `finish`, persisto via o atom write-only, e navego pra `results/:attemptId`. A tela de resultado lê a tentativa de volta pelo id, do atom persistido — sem depender de router state."

**[Mostra a tela de resultado.]**

🎙 "Resultado: score, porcentagem via `Math.round`, e a mensagem de `feedbackFor` de acordo com o threshold de desempenho."

---

## CENA 7 — `/verify`  ·  ~0:50–0:57

**[Roda `/verify`.]**

🎙 "Agora o `/verify`, que é um **gate de aceitação automatizado**. Ele roda o build e percorre cada acceptance criterion — quiz UI, gestão de estado, persistência, mock API, validação, error handling, estilo — emitindo PASS ou FAIL com o arquivo responsável por cada item, incluindo edge cases tipo falha de API, histórico vazio e reset no retake."

**[Se tudo passar:]**
🎙 "Passou em todos os critérios. O build é verde e o checklist de aceite está coberto."

**[Se aparecer FAIL:]**
🎙 "Apareceu um FAIL aqui — esperado num fan-out. E é exatamente onde o meu papel aparece: eu não corrijo na mão, eu roteio o fix pro agente dono daquele diretório, mantendo o contrato congelado. O conserto fica dentro do ownership de quem causou."

---

## CENA 8 — Fecho  ·  ~0:57–1:00

**[Navegador. Recarrega a página inteira.]**

🎙 "Pra fechar, a prova de persistência. Recarrego a página inteira, derrubando todo o estado em memória..."

**[Mostra tentativas e perfil persistidos.]**

🎙 "...e o histórico e o perfil continuam, porque foram hidratados do localStorage pelos atoms. Tem o retake, que reinicializa a sessão, e o dashboard agregando as tentativas ao longo do tempo."

🎙 "Recapitulando a engenharia: contract-first como single source of truth, fan-out de agentes com write-sets disjuntos pra zerar conflito, e um registry de interfaces publicadas como camada de integração — com um gate de QA no fim."

🎙 "Eu escrevi quase nenhum código à mão. O trabalho foi arquitetar as fronteiras e reger a execução. É esse o sentido de IA como dev principal. Valeu!"

---

## 🆘 Falas de emergência

**Build falhou:**
🎙 "Erro de integração — esperado em fan-out concorrente. Vou ler o stack trace e rotear o fix pro agente dono do diretório, sem tocar no contrato congelado."

**Agente divergiu do contrato:**
🎙 "Esse agente desviou do shape do contrato. Pra mim isso é não-negociável: o `02-data-contracts` é a single source of truth. Volto e mando conformar exatamente à assinatura publicada."

**Travou / muito lento:**
🎙 "Enquanto processa, deixa eu reforçar o invariante central da arquitetura..." → [repete o Bloco C da Cena 5].

**Tempo acabando:**
🎙 "De olho no tempo, vou priorizar o caminho crítico — home, quiz e results. Dashboard e profile são aditivos e não estão no caminho crítico do fluxo."
