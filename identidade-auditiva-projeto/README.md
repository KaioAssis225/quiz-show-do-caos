# 🎧 Bíblia Auditiva do Projeto — Quiz do Caos!

Guia oficial de **Direção Sonora, Trilha Adaptativa (BGM), Efeitos Sonoros (SFX), Narrador, Plateia e Engenharia Web Audio** do **Quiz do Caos!** — cocriado em alinhamento direto com a arquitetura do jogo e as 4 bíblias visuais do projeto.

> **Escopo desta pasta:** 100% identidade auditiva do jogo (sem alterar o código-fonte diretamente).  
> **Documentação irmã:**  
> - Visual do Projeto: [../identidade-visual-projeto/README.md](../identidade-visual-projeto/README.md)  
> - Visual das Cartas: [../identidade-visual-cartas/README.md](../identidade-visual-cartas/README.md)  
> - Visual dos Personagens: [../identidade-visual-personagens/README.md](../identidade-visual-personagens/README.md)  
> - Visual dos Chefões: [../identidade-visual-chefoes/README.md](../identidade-visual-chefoes/README.md)

---

## 1. Conceito Central: "Auditório Brasileiro em Alta Voltagem"

Se o visual do **Quiz do Caos!** é um **Estúdio de TV 2.5D Vivo**, o áudio é o que dá **pulso, humor e tensão cinematográfica** a cada segundo da partida.

A identidade auditiva combina quatro referências principais:
1. **Suspense de Auditório Clássico (*Show do Milhão*):** baixos pulsantes na hora da pergunta, pausas dramáticas de `180ms` antes da revelação e plateia reagindo como um personagem vivo.
2. **Groove e Metais Estilizados (*Persona 5*):** Acid Jazz / Big Band Brass energético no Lobby, Loja e transições — dá cara de produção premium e nunca cansa os ouvidos.
3. **Impacto Cômico de Game Show Japonês:** gongos de *"VALENDO!"*, carimbos secos no Veto, *record scratches* nas trapaças e tambores *taiko* no Caos Global.
4. **Dopamina Tátil e Escalada (*Balatro* / *WarioWare*):** *pitch escalation* a cada acerto consecutivo em 1º lugar (`+2 semitons`), estilhaços progressivos nos minigames e cliques físicos gostosos nas cartas.

---

## 2. Os 4 Pilares da Direção Auditiva

1. **Dual-Screen Sem Cacofonia (Palco vs. Controle):**
   - O **Telão (`HostView`)** é o sistema de som do estúdio (BGM, Narrador, Plateia, Chefões, Tigrinho, Pódio).
   - O **Celular (`PlayerView`)** é silencioso no plano de fundo e dispara apenas **micro-SFX táteis secos (`< 250ms`) + vibração háptica (`navigator.vibrate`)**, evitando eco infernal com vários celulares na mesma sala.
2. **Silêncio Também é Som (Dinâmica & *Ducking*):**
   - A música nunca disputa espaço com a voz do narrador (**ducking automático de `-14dB` + filtro low-pass** durante `QUESTION_READING`).
   - Momentos de clímax usam **micro-silêncio de `180ms`** antes do acorde de revelação para multiplicar o impacto.
   - No minigame **Relógio Cego (`blind_clock`)**, a música **cala completamente** após `1,8s` para impedir o jogador de contar o tempo pelo BPM!
3. **Leitura Instantânea de Olhos Fechados:**
   - Só pelo som, qualquer pessoa na sala sabe: *quem jogou uma carta lendária vs. trapaça*, *que faltam 5 segundos*, *qual chefão invadiu o palco* e *quem está pegando fogo no streak*.
4. **Engenharia Híbrida (Zero-Quebra na Web):**
   - **Procedural Web Audio API** garante 100% do jogo sonorizado sem dependências externas;
   - **Slots opcionais de Samples (`.ogg`/`.webm`)** permitem plugar plateia real, metais e jingles em `client/public/audio/` com *fallback* automático para síntese procedural.

---

## 3. Mapa da Documentação

| Arquivo | O que define |
| :--- | :--- |
| [01-arquitetura-dual-screen-mixagem.md](./01-arquitetura-dual-screen-mixagem.md) | Separação Telão vs. Celular, modo Host-Jogador, modo Remoto/Discord, topologia de buses (`Master` / `BGM` / `SFX` / `Crowd`), *ducking* e háptico |
| [02-trilha-adaptativa-fases.md](./02-trilha-adaptativa-fases.md) | Direção musical, BPMs, instrumentação e Máquina de Estados mapeada nas **11 fases reais** do `GameRoom.js` + Chefões + Tigrinho + Relógio Cego |
| [03-narrador-plateia-idiomas.md](./03-narrador-plateia-idiomas.md) | Direção do `voiceHost.js`, timing de `QUESTION_READING`, catálogo de reações de Plateia e tratamento dos **11 idiomas** (`purple_owl` e `babel_curse`) |
| [04-sfx-cartas-humores-chefoes.md](./04-sfx-cartas-humores-chefoes.md) | Assinaturas sonoras das **5 famílias de cartas**, **5 humores/auras**, minigames de sabotagem, **9 chefões** e casting de voz dos **13 personagens** |
| [05-engenharia-web-audio-handoff.md](./05-engenharia-web-audio-handoff.md) | Spec técnica do `soundEngine.js` v2 + `voiceHost.js` v2, estrutura de assets, mapa de eventos/diffs do servidor e checklist de implementação |
| [06-roteiro-falas-quiz-do-caos.md](./06-roteiro-falas-quiz-do-caos.md) | Roteiro completo de falas do **Narrador** (todas as fases) e dos **9 Chefões** (com memória de visitas, entrada e revelação) |
| [07-roteiro-falas-personagens-quiz-do-caos.md](./07-roteiro-falas-personagens-quiz-do-caos.md) | Roteiro completo de personalidade, direção vocal e **624 takes fixos** dos **13 personagens jogáveis/bots** |
