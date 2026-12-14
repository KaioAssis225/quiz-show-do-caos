# 🎪 Documentação Mestre do Projeto — QUIZ DO CAOS!

> **Show do Milhão × Game Show Japonês × Munchkin**  
> Documento vivo consolidado com a arquitetura real do repositório pós-Ondas 1, 2 e 3: máquina de estados (11 fases), Modos de Baralho (Escada Progressiva / Clássico 18 / Caos Total 63), Copa da Noite Melhor de 3 & Revanche em 1 clique, Ritmo/Pausar/Escaleta, Anti-Focus-Fire & Torcida Grátis, elenco de **12 personagens** & **5 humores**, catálogo de **63 cartas** (48 normais / 110 cópias + 15 lendárias), Momento de Duelo automático, **9 chefões** com artes 2×2 & vozes lazy, Palco 2.5D + Game-Feel + A11y completa (Onda 2), Audio Engine v2 Web Audio + Plateia Real + Dual-Screen + Legendas (Onda 3), **11 idiomas** (i18n com **684 chaves** + RTL), pipeline WebP `< 12 MB`, Telemetria anônima opt-out (`TELEMETRY=off`), deploy único e **22 suítes de teste**.

---

## 📑 Índice
1. [Visão Geral & Pilares de Design](#1-visão-geral--pilares-de-design)
2. [Arquitetura Técnica & Máquina de Estados (11 Fases)](#2-arquitetura-técnica--máquina-de-estados-11-fases)
3. [Menu, Lobby, Personagens (12) & Sistema de Humores (5)](#3-menu-lobby-personagens-12--sistema-de-humores-5)
4. [Modos de Baralho, Atos 1–3 & Pacotes](#4-modos-de-baralho-atos-13--pacotes)
5. [Copa da Noite, Revanche Expressa & Prêmios da Noite](#5-copa-da-noite-revanche-expressa--prêmios-da-noite)
6. [Ritmo, Botão Pronto, Pausar & Orçamento de Interrupção](#6-ritmo-botão-pronto-pausar--orçamento-de-interrupção)
7. [Anti-Focus-Fire & Torcida Grátis](#7-anti-focus-fire--torcida-grátis)
8. [Segurança, Anti-Cheat & Resiliência](#8-segurança-anti-cheat--resiliência)
9. [Economia, Balanceamento & Momento de Duelo Automático](#9-economia-balanceamento--momento-de-duelo-automático)
10. [Catálogo Completo de 63 Cartas, Eventos & 9 Chefões](#10-catálogo-completo-de-63-cartas-eventos--9-chefões)
11. [Base de Perguntas, Dificuldade & 11 Idiomas (i18n + RTL)](#11-base-de-perguntas-dificuldade--11-idiomas-i18n--rtl)
12. [Pipeline de Assets WebP, Lazy Load & A11y Crítica](#12-pipeline-de-assets-webp-lazy-load--a11y-crítica)
13. [Onda 2 — Visual 2.5D, Game-Feel & A11y Completa](#13-onda-2--visual-25d-game-feel--a11y-completa)
14. [Onda 3 — Audio Engine v2, Plateia Real & Dublagem](#14-onda-3--audio-engine-v2-plateia-real--dublagem)
15. [Telemetria Anônima & Privacidade](#15-telemetria-anônima--privacidade)
16. [Direção Visual 2.5D & Identidade Auditiva (As 5 Bíblias)](#16-direção-visual-25d--identidade-auditiva-as-5-bíblias)
17. [Deploy Único, Estrutura do Repositório & Suítes de Teste](#17-deploy-único-estrutura-do-repositório--suítes-de-teste)
18. [Status Atual & Próximos Passos](#18-status-atual--próximos-passos)

---

## 1. Visão Geral & Pilares de Design

**Quiz do Caos!** é um party game multiplayer em tempo real (2 a 8 jogadores + Bots de Memes Brasileiros) com separação entre **Telão (Host)** e **Controles individuais (Jogadores)** via WebSocket (`Socket.IO`), além do modo integrado **Host + Jogador na mesma aba**.

### Modos de Jogo Suportados
- **Telão + Celulares na Rede Local / Web:** `?mode=host` na TV/PC projeta o palco; jogadores entram pelo QR Code gerado por `/api/qr` ou pelo código da sala.
- **Host + Jogador na Mesma Aba:** botão **"+ ME COLOCAR NA PARTIDA"** na barra superior do Host alterna entre o Telão e o controle individual mantendo a sessão viva via token.
- **Modo Solo / Treino com Bots:** `BotManager.js` preenche vagas com bots que vetam temas, respondem de acordo com dificuldade ★1–★5, jogam cartas respeitando o pool do Ato e o limite `focusFireCap`, e apostam em minigames e Tigrinho.

---

## 2. Arquitetura Técnica & Máquina de Estados (11 Fases)

### Stack Tecnológica
- **Servidor:** Node.js (ESM) + Express (`server/server.js`) + Socket.IO + `node:test` + telemetria JSONL (`server/telemetry.js`).
- **Cliente:** React 19 + Vite 6 + Tailwind CSS 4 (`client/`), consumindo estáticos WebP/JS/CSS otimizados em `client/dist/` em produção e áudio lazy sob demanda.
- **Módulo Compartilhado:** `shared/characters.mjs` (fonte única da verdade para os 12 personagens).

### Máquina de Estados (`GameRoom.phase` + `MiniGameEngine` — 11 Fases)
1. `LOBBY` — Configuração de preset, modo de baralho (`ladder`, `classic_18`, `chaos_total_63`), Copa da Noite (`nightCup`), Modo Festa (`partyModeUnlockAll`), regras avançadas, idioma da sala (`settings.language`), áudio (`AudioMixerPopover`) e entrada de jogadores.
2. `VETO` — Seleção inicial/periódica dos temas banidos da rodada (com carimbo `VETADO!` e recuo 3D; pulável na revanche quando `rematchSkipVeto = true`).
3. `PREPARATION` — Janela estratégica para usar cartas de Sabotagem, Conhecimento/Buff, Defesa, Caos Global e Lendárias (`readySet` acelera quando todos humanos marcam Pronto; cai para `3s` se nenhum humano tiver carta jogável; cartas jogadas disparam `CardCutIn` + stinger de família).
4. `QUESTION_READING` — Leitura da pergunta antes da liberação dos botões; **A Coruja Roxa do Duolingo** sorteia aqui `roundEffects.bossLanguage` excluindo o idioma da sala.
5. `QUESTION` — Cronômetro correndo (tick urgente e aceleração de BGM nos últimos `5s`), resolução de resposta única/segunda chance, sabotagens táteis, eliminadores de opções e `host_whisper`.
6. `REVEAL` — Coreografia em 3 tempos (`t0` suspense → `t1` camera punch + shake + confetti → `t2` odometer), detalhamento de pontos (`breakdown`), bônus de `correctStreak`, roubos/dívidas, revelação da pergunta original em rodadas traduzidas, atualização de humores e avanço de Ato (`checkActAdvance`).
7. `MERCHANT` — Vitrine secreta concorrente com 4 ofertas (`CardArt` `5:7` + carimbo `VENDIDO!` + `CardBack`) + seção **Tigrinho** (daltônico-safe com som de roleta) + **Cheque Especial (`inDebt`)** + descarte obrigatório se mão normal > 5 cartas antes de comprar; fecha em `2s` após estoque `sold` (sem giro pendente) ou por `player:ready`.
8. `MINIGAME_BET` — Aposta para participantes e/ou arquibancada antes de iniciar o minigame/duelo (inclui **Torcida Grátis** para `inDebt` e encerramento antecipado em duelos 1v1 quando `duelBetLocked` e todos espectadores elegíveis apostaram).
9. `MINIGAME_PLAY` — Execução em tempo real do **Momento de Duelo** ou Evento Lendário (`two_or_one`, `odd_or_even`, `tic_tac_toe`, `range_ball`, `rps_md3`, `blind_clock`, `lowest_unique`, `bomb_vaults`).
10. `MINIGAME_REVEAL` — Apuração oficial, flip prismático (`CardBack`) em Eventos Lendários, pagamento de apostas/arquibancada (incluindo `+30 PTS` da Torcida Grátis) e transição para a rodada seguinte.
11. `GAME_OVER` — Pódio físico **2-1-3** sequencial ao atingir `targetScore` no `REVEAL`, placar da **Copa da Noite**, **7 Prêmios da Noite**, fala do personagem campeão (`voiceHost.playCharacter`), botão **Revanche!** (1 clique via `host:rematch` após `1,5s`) e CTA **Convidado → Host** no celular.

### Módulos Principais do Servidor (`server/` e `server/game/`)
- `GameRoom.js` — Máquina de estados, Escada (Atos 1–3), Copa da Noite (`series`, `startRematch`, `computeNightAwards`), ritmo (`readySet`, `pause`/`resume`, `resolveRoundSegment`, `nextSegments`), trava `focusFireCap`, resolução das 63 cartas (`battleFeed` estruturado com `{ cardId, authorId, targetId, ts }`), 9 chefões, Momento de Duelo, humores, `getPublicState` e `getPrivateState`.
- `QuestionBank.js` — Carregamento e cache das 4.657 perguntas base, pacotes i18n de 11 idiomas (`languages.json`, `ui.json`, `themes.json`, `cards.json`, `questions.<lang>.json`), sorteio com exclusão do idioma da sala e helpers de localização.
- `CardDeck.js` — Catálogo das **48 cartas normais (110 cópias)** e **15 lendárias exclusivas**, filtragem progressiva por `allowedIds`/`allowedLegendaryIds`, `expandPool()` dinâmico para os Atos, geração do estoque do Mercador e instâncias por `instanceId`.
- `MiniGameEngine.js` — Motor server-side dos duelos, minigames, eventos lendários, **Torcida Grátis** e roleta do Tigrinho.
- `BotManager.js` — Inteligência dos bots adaptada às 63 cartas, respeitando `focusFireCap` em `pickTargetForCard()`, `hand_swap` (auto-gatilho de `hand_lock`/`decoy_card`), duelo e veto, usando exclusivamente os **12 personagens** de `CHARACTERS`.
- `RoomManager.js` — Criação/destruição de salas, reconexão por token, limpeza automática em memória (`idle_ttl` de 30 min e `orphan_host` de 5 min) e repasse do motivo para telemetria.
- `AIQuestionService.js` — Integração opcional com API Gemini respeitando `questionFetchSeq` contra respostas atrasadas.
- `telemetry.js` — Logger append-only de 7 eventos de funil sem PII em JSONL (`TELEMETRY=off` para desabilitar).

---

## 3. Menu, Lobby, Personagens (12) & Sistema de Humores (5)

### Novo Menu & Lobby (`client/src/components/menu/`)
- `MenuFrame.jsx`: moldura de estúdio unificada para entrada e espera, exibindo status de conexão e seletor de idioma.
- `MainMenu.jsx`: tela inicial unificada com acesso a criar telão (`Host`) ou entrar como jogador (`Player`), regras rápidas e preferência de idioma local.
- `HostLobby.jsx`: lobby completo do Host com QR Code (`/api/qr`), lista de jogadores/bots, presets (destacando que `fast` não inclui Eventos Lendários), seletor de **Modo de Baralho** (*Escada Progressiva / Clássico 18 / Caos Total 63*), barra de progresso de pacotes, toggle **Copa da Noite (Melhor de 3)**, toggle **Reduzir efeitos** (`a11y.reduceFxToggle`), mixer de áudio `AudioMixerPopover`, configurações avançadas (incluindo **Modo Festa** e **Pular Veto na Revanche**), **seletor dos 11 idiomas** e aviso discreto de telemetria anônima.
- `PlayerMenu.jsx`: entrada por código da sala, escolha de avatar entre os **12 personagens** e lobby de espera do jogador (sincronizado ao idioma da sala ao entrar).

### Elenco Unificado de 12 Personagens (`shared/characters.mjs`)
1. `craque_filho` — Craque Filho (`⚽`)
2. `betao` — Betão (`⌚`)
3. `lulu` — Lulu (`🛁`)
4. `serginho_caridoso` — Serginho Caridoso (`🚪`)
5. `xuxu` — Xuxu (`⭐`)
6. `menina_sandalia` — Menina da Sandália (`👡`)
7. `gravida_itu` — Grávida de Itu (`🤰`)
8. `mana_aria` — Mana Aria (`🦜`)
9. `cachorro_orelha` — Cachorro Orelha (`🐶`)
10. `davi_britto` — Davi Britto (`🗣️`)
11. `chorao` — Choris (`🎤`)
12. `supla` — Supla (`⚡`)

### Sistema de 5 Humores Dinâmicos
Cada um dos 12 personagens possui 5 sprites individuais em `client/public/assets/characters/<id>/<mood>.webp` (`384×384` com canal alpha), renderizados em `AvatarArt.jsx` com auras visuais dirigidas por `data-mood` conforme estado calculado por `GameRoom.getPlayerMood(player)`:
- `neutro` — Estado padrão de palco/lobby.
- `feliz` — Acerto na rodada, vitória recente ou recuperação positiva.
- `triste` — Erro na rodada, perda por sabotagem/dívida ou queda de sequência.
- `maldoso` — Quando o jogador aplicou sabotagem/roubo relevante na rodada.
- `implacavel` — Sequência forte de acertos (`correctStreak >= 3`) ou liderança em Rodada de Chefe.

---

## 4. Modos de Baralho, Atos 1–3 & Pacotes

Para evitar sobrecarga cognitiva em novos grupos sem remover nenhuma das **63 cartas**, a engine implementa a **Escada Progressiva** controlada por `server/data/cardTiers.json` (`63` entradas), `GameRoom.js` e `client/src/utils/hostProgress.js`.

### Os 3 Modos no Lobby (`settings.deckMode`)
- **`ladder` (Escada Progressiva — Padrão):** divide a partida em **3 Atos** progressivos e combina o pool de cada Ato com os pacotes já desbloqueados pelo Host.
- **`classic_18` (Clássico 18):** mantém o baralho fixo nas **18 cartas** `tier_1_starter` durante toda a partida (mão inicial de 5 cartas, sem escalonamento de Ato) e limita Eventos Lendários às **7** cartas de `legendary_core`.
- **`chaos_total_63` (Caos Total 63):** libera todas as **48 cartas normais (110 cópias) + 15 lendárias** desde a Rodada 1, sem Atos nem travas entre partidas.

### Escalada Intra-Partida (Atos 1–3 no modo `ladder`)
- **Ato 1 — Aquecimento:** inicia com as **18 cartas** `tier_1_starter`; na Rodada 1 cada participante recebe **3 cartas** iniciais e completa até **5 cartas** após o 1º `REVEAL` (`_ladderHandCompleted`). Eventos Lendários ficam bloqueados enquanto `currentAct < 2`.
- **Ato 2 — Nível de Caos 2:** desbloqueia quando `round >= 4` ou `maxScore >= 0.35 * targetScore`. Injeta no `drawPile` via `CardDeck.expandPool()` as cartas `tier_2_tactical` (`23` cartas) dos pacotes liberados e habilita `legendary_core` (`7` lendárias de alvo próprio) nos Eventos Lendários.
- **Ato 3 — Caos Total:** desbloqueia quando `round >= 7`, `maxScore >= 0.70 * targetScore` ou algum jogador atinge `matchPoint`. Injeta `tier_3_chaos_master` (`7` cartas) e habilita `legendary_chaos` (`8` lendárias restantes, completando as 15).
- **Progressão Unidirecional & Anúncio:** `actUnlocked = { act, newCardIds }` dispara carimbo no Telão e toast no celular; Atos nunca regridem durante a partida e resetam para o Ato 1 em `startRematch()` e `resetToLobby()`.

### Pacotes Entre Partidas & Toggle Modo Festa (`hostProgress.js` + `cardTiers.json`)
- **Persistência no Host:** `client/src/utils/hostProgress.js` salva `qdc.hostProgress.v1` no `localStorage` (`matchesCompleted`, `bossesDefeatedIds`, `bossesDefeatedCount`, `cupsWon`, `cardsSeen`, `unlockedPackages`, `titles`) e atualiza no `GAME_OVER` via `applyMatchResult()`.
- **Pacotes em `cardTiers.json` (63 entradas):** `classic_core` (`18`, sempre), `legendary_core` (`7`, Ato 2+), `tactile_sabotage` (`8`, 1ª partida concluída), `corporate_finance` (`15`, 3+ partidas ou 3+ chefões vencidos), `chaos_total` (`7`, 5+ partidas ou 1+ Copa vencida) e `legendary_chaos` (`8`, mesmo gatilho de `chaos_total`). O servidor (`normalizeUnlockedPackages` e `PACKAGE_ALIASES` em `GameRoom.js`) valida todos os IDs e aceita os identificadores de progresso de `hostProgress.js` (`starter_core`, `tactical_sabotage`, `corporate_chaos`, `full_chaos`).
- **Modo Festa (`partyModeUnlockAll`):** toggle em *Configurações avançadas* do `HostLobby.jsx` que ignora as travas entre partidas (`isTierPackageUnlocked` retorna `true`), mantendo os 3 Atos intra-partida sem alterar o progresso salvo do Host.

---

## 5. Copa da Noite, Revanche Expressa & Prêmios da Noite

Para transformar o `GAME_OVER` em ponto de continuação da festa:
- **Copa da Noite (`room.series`):** ativada por padrão (`settings.nightCup = true`), disputa uma série **Melhor de 3 (`bestOf: 3`)**. Cada vitória em `finishGame()` incrementa `series.wins[winnerId]`; quem atingir `2` vitórias (`Math.ceil(bestOf / 2)`) torna-se `series.champion` (`series.finished = true`).
- **Revanche Expressa em 1 Clique (`GameRoom.startRematch()` / `host:rematch`):** aceito em `GAME_OVER`, reutiliza `resetMatchState()`, mantém jogadores conectados e bots (removendo apenas desconectados fantasmas), preserva `series` e `seriesStats` (ou inicia uma nova série zerada se a anterior já estava `finished`), emite telemetria `rematch_started` e inicia imediatamente com `startVetoPhase({ skipVeto: settings.rematchSkipVeto, lastThemes })`. Um `resetToLobby()` explícito (`host:resetGame`) encerra a série.
- **7 Prêmios da Noite (`computeNightAwards`):** função pura e determinística (desempate por `playerId`, configurável via `settings.audienceAwards = true`) calculada sobre `seriesStats` acumulados na série, incluindo **Prêmios de Auditório** para engajar jogadores fora do Top 3:
  - `top_saboteur` (`sabotages` — maior sabotador da noite)
  - `speed_king` (`speedWins` — maior número de respostas mais rápidas)
  - `official_debtor` (`debtRounds` — quem mais acumulou rodadas em `inDebt`)
  - `boss_survivor` (`bossKills` — mais acertos em Rodadas de Chefe)
  - `iron_shield` (`defenses` — Escudo de Ferro, atribuído prioritariamente fora do Top 3)
  - `card_shark` (`cardsPlayed` — Tubarão das Cartas, atribuído prioritariamente fora do Top 3)
  - `crowd_favorite` (`totalCorrect` — Favorito da Plateia, exclusivo para jogadores fora do Top 3)
- **CTA Convidado → Host (`PlayerView.jsx`):** na tela final do celular, cada convidado vê seu standee, sua colocação, seu prêmio (se conquistado) e o botão/link `/?mode=host&host=1&source=guest_cta` para abrir sua própria sala como Host.

---

## 6. Ritmo, Botão Pronto, Pausar & Orçamento de Interrupção

Para eliminar tempos mortos sem sacrificar suspense dramático:
- **Botão Pronto (`readySet` / `markReady(playerId)` via `player:ready`):** ativo em `PREPARATION` e `MERCHANT` apenas para humanos conectados (`!isBot && connected`, exposto em `readyCount` / `readyTotal`). Quando todos os humanos marcam pronto, a fase avança imediatamente (`prepEndedByReady = true` em `PREPARATION`).
- **Preparação Rápida (`3s` sem cartas jogáveis):** em `startPreparationPhase()`, se nenhum humano conectado possuir carta jogável (`hasPlayableCardInPrep()`), o `prepTime` efetivo cai automaticamente de `12s`/`15s` para **`3s`**.
- **Fechamento Automático de Loja & Apostas 1v1:**
  - `checkMerchantAutoClose()`: quando todos os itens de `merchantStock` são vendidos e não há giro ativo do Tigrinho (`!hasPendingTigrinhoSpin()`), a loja fecha em **`2s`**.
  - `checkDuelBetAutoAdvance()`: em duelos 1v1 (`odd_or_even` e `tic_tac_toe`), quando `duelBetLocked` e todos espectadores humanos elegíveis apostaram (ou não há espectadores elegíveis), `MINIGAME_BET` avança imediatamente para `MINIGAME_PLAY`.
- **Pausar / Retomar (`pause()` / `resume()` via `host:pause` / `host:resume`):** congela o timer da fase ativa (e o turno do `tic_tac_toe`), ajusta timestamps de leitura/pergunta/carregamento ao retomar, exibe overlay `PAUSADO` no Telão e rejeita `submitAnswer`, `playCard` e `markReady` com `{ error: 'paused' }` durante a pausa.
- **`host:skipPhase` Completo:** cobre todas as fases ativas, incluindo `REVEAL` (via `revealContinuation`) e `tic_tac_toe` dentro de `MINIGAME_PLAY` (`miniGame.resolveTicTacToeTimeout()`).
- **Orçamento de Interrupção (`stepRoundSegment` / `resolveRoundSegment`):** garante no máximo **1 segmento paralelo por rodada** com prioridade estrita `boss > legendary > duel > merchant`; segmentos perdedores entram em `pendingSegments` e são adiados para a próxima rodada livre sem perda.
- **Escaleta do Programa (`upcomingSegments` via `nextSegments`) & `RaceBar`:** o topo do Telão mostra os próximos **3** segmentos previstos em sincronia 100% determinística com `resolveRoundSegment()`; o placar lateral do `HostView` e o cabeçalho do `PlayerView` exibem `<RaceBar />` até `targetScore` (marcos `50%`, zona `80%`, `MATCH POINT!`, `NOME SUJO` e `EM CHAMAS xN`).
- **Bônus de `correctStreak`:** a partir do 3º acerto consecutivo (`correctStreak >= 3`), concede `+10` (3º), `+20` (4º) até teto **`+30 PTS`** (`Math.min(30, (correctStreak - 2) * 10)`), **desligado automaticamente se `fx.hotStreak` estiver ativo** para evitar empilhamento.
- **Feedback Sonoro no `REVEAL`:** `HostView.jsx` toca `soundEngine.playCorrect(maxStreak)` + plateia (`correct` / `boss_defeated`) quando ao menos um jogador acertou; quando ninguém acerta, toca `soundEngine.playWrong()` + plateia (`all_wrong`).

---

## 7. Anti-Focus-Fire & Torcida Grátis

- **Trava Anti-Focus-Fire (`settings.focusFireCap = 2`):** em `GameRoom.playCard()`, cartas `targetType === 'single'` verificam `roundEffects.incomingSingleCount[targetId] >= focusFireCap` (configurável `0..5`, com `0` desativando a trava). Ao atingir o limite (`2/2`), a carta é rejeitada com `{ error: 'targetSaturated' }` **sem ser consumida da mão** e o card no celular recebe feedback visual (`shake-hit`) e sonoro (`ui_denied`). Cartas `global` e `legend_leader_meteor` não são bloqueadas pela trava, preservando a caça ao líder; `incomingSingleCount` zera a cada `startPreparationPhase()`, e `BotManager.pickTargetForCard()` evita alvos saturados.
- **Torcida Grátis (`MiniGameEngine.placeBet` / `settleSpectatorBets`):** jogadores endividados (`player.inDebt === true`) podem enviar **1 palpite gratuito** (`{ pick, free: true }`, `isFreeCheer: true`) na Arquibancada de duelos 1v1 (`odd_or_even` ou `tic_tac_toe`, incluindo `'draw'`). Se acertarem o resultado, ganham **`+30 PTS`** (podendo quitar a dívida se atingirem `score >= 0`); se errarem, perdem **`0 PTS`**.

---

## 8. Segurança, Anti-Cheat & Resiliência

- **Autoridade 100% Server-Side:** `server.js` deriva `roomCode` e `playerId` exclusivamente de `socket.data`; payloads nunca definem autoridade nem revelam `correctIndex` durante `QUESTION_READING` ou `QUESTION`.
- **Anti-Race de IA (`questionFetchSeq`):** respostas tardias de `AIQuestionService` após troca de tema (`legend_director_remote`) ou avanço de fase são descartadas pelo contador monotônico.
- **Anti-Griefing em Dívida & Match Point:** Cheque Especial (`inDebt`) aplica juros e trava compra em ciclos abusivos; `legend_triple_or_nothing` e penalidades protegem o piso/regras do líder com segurança em Match Point.
- **Reconexão & Recuperação:** jogadores reconectam com `token` único e o cliente mantém fallback seguro se uma tradução opcional estiver ausente (`resolveQuestionForLanguage`).
- **Deploy Seguro (`PUBLIC_ORIGIN` & `/api/qr`):** `/api/qr` aceita apenas códigos de salas existentes e valida `PUBLIC_ORIGIN` (`http://` ou `https://`).

---

## 9. Economia, Balanceamento & Momento de Duelo Automático

### Presets Oficiais (`GameRoom.PRESETS`)

| Preset | Meta (`targetScore`) | Pergunta | Preparação | Mercador (`merchantInterval`) | Chefão (`bossInterval`) | Duelo Inicial (`duelInitial`) | Intervalo Duelo (`duelInterval`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `fast` | `1000` | `15s` | `12s` *(3s s/ cartas)* | A cada `2` rodadas | A cada `4` rodadas | Rodada `3` | A cada `3` rodadas |
| `standard` | `2000` | `20s` | `15s` *(3s s/ cartas)* | A cada `3` rodadas | A cada `5` rodadas | Rodada `2` | A cada `3` rodadas |
| `marathon` | `3500` | `25s` | `15s` *(3s s/ cartas)* | A cada `4` rodadas | A cada `6` rodadas | Rodada `2` | A cada `4` rodadas |

### Momento de Duelo Automático (Fora do Baralho)
Para evitar que duelos entupam a mão de cartas ou virem custo morto, os minigames de duelo foram promovidos a **Momento Especial do Jogo** automático:
- **Agendamento & Orçamento:** controlado por `nextDuelMomentRound` (`duelInitial` e `duelInterval` do preset) e arbitrado por `resolveRoundSegment()`, respeitando no máximo **1 segmento paralelo por rodada** (`boss > legendary > duel > merchant`) e adiando segmentos perdedores em `pendingSegments`.
- **Seleção Justa (`duelCount`):** desafiante e defensor em duelos 1v1 são escolhidos equilibrando quem menos duelou (`duelCount`) e proximidade de placar para todos participarem.
- **Regras de Sala com 2 Jogadores:** com apenas 2 jogadores, `two_or_one` é automaticamente excluído e a rotação sorteia apenas duelos diretos (`odd_or_even` ou `tic_tac_toe`).
- **Arquibancada & Eventos Lendários:** além dos duelos (`two_or_one`, `odd_or_even`, `tic_tac_toe` com **Torcida Grátis `+30 PTS`** para `inDebt`), eventos lendários em rodadas especiais trazem `range_ball` (Bolinha 0–100), `rps_md3` (PPT Melhor de 3), `blind_clock` (Relógio Cego 5.00s), `lowest_unique` (Menor Número Único) e `bomb_vaults` (Cofres Explosivos).

### Economia & Regras Detalhadas
Para o histórico completo de calibração, veja a **[Central do Chefe de Balanceamento](./CHEFE_DE_BALANCEAMENTO.md)** (Entradas #001 a #008).

---

## 10. Catálogo Completo de 63 Cartas, Eventos & 9 Chefões

O catálogo reúne **63 IDs únicos** (48 normais + 15 lendárias), cada um com arte WebP exclusiva em `client/public/card-art/<id>.webp`, mapeamento de tier/pacote em `server/data/cardTiers.json` e tradução completa nos **11 idiomas** em `server/data/i18n/cards.json`:

### Resumo do Baralho (`server/data/cards.json` — 48 Cartas Normais / 110 Cópias)
- **Sabotagem (18 cartas):** `squid_ink` (x3), `arctic_ice` (x3), `shaky_buttons` (x3), `point_thief` (x3), `half_time` (x3), `babel_curse` (x3), `runaway_button` (x2), `cracked_screen` (x2), `stage_pigeon` (x2), `tiny_text` (x2), `tv_static` (x2), `point_tax` (x2), `fake_popups` (x2), `butter_fingers` (x2), `blackout_flashlight` (x2), `slow_motion` (x2), `fake_hint` (x2), `chaos_siren` (x2).
- **Conhecimento & Buff (12 cartas):** `oracle_5050` (x3), `double_points` (x3), `error_insurance` (x3), `quick_bonus` (x3), `nerd_peek` (x2), `extra_time` (x2), `second_chance` (x2), `xray_scan` (x3), `high_roller` (x2), `host_whisper` (x2), `hot_streak` (x2), `merchant_coupon` (x2).
- **Defesa (9 cartas):** `teflon_shield` (x3), `magic_mirror` (x3), `diplomatic_immunity` (x2), `clean_wipe` (x3), `lightning_rod` (x2), `shady_lawyer` (x2), `vip_bunker` (x2), `decoy_card` (x2), `hand_lock` (x2).
- **Caos Global (9 cartas):** `sudden_death` (x3), `robin_hood` (x2), `hand_swap` (x2), `studio_blackout` (x2), `money_rain` (x2), `musical_chairs` (x1), `hyper_inflation` (x2), `mirror_room` (x2), `time_bomb` (x2).

> **Modo Espelho Adaptativo (`mirror_room`):** quando o idioma exibido ao jogador usa escrita não-latina (`ar`, `ja`, `ko`, `zh`, `ru`), `mirror_room` entra automaticamente em modo degradado (`degraded: true`, `order: [1, 0, 3, 2]`), invertendo botões sem corromper o texto.

### ✨ 15 Cartas Lendárias Exclusivas (`server/data/legendaryCards.json` — Slot Bônus `6/5` Soulbound)
1. `legend_divine_armor` — Armadura Divina
2. `legend_supreme_oracle` — Oráculo Supremo
3. `legend_zeus_fury` — Fúria de Zeus
4. `legend_bank_heist` — Assalto ao Banco
5. `legend_royal_leech` — Sanguessuga Real
6. `legend_director_remote` — Controle Remoto do Diretor *(escolhe novo tema preservando ID canônico)*
7. `legend_triple_or_nothing` — Triplo ou Nada
8. `legend_leader_meteor` — Meteoro no Líder
9. `legend_midas_touch` — Mão de Midas
10. `legend_clone_card` — Clonagem
11. `legend_rigged_judge` — Juiz Comprado
12. `legend_black_hole` — Buraco Negro *(converte excedente acima de 5 normais em `+35 PTS`)*
13. `legend_time_freeze` — Tempo Congelado
14. `legend_private_show` — Show Privado
15. `legend_chaos_button` — Botão Vermelho do Caos *(dispara 2 cartas de Caos Global distintas na mesma rodada)*

### 👹 Os 9 Chefões com Artes 2×2 & Vozes Dubladas (`server/data/bosses.json`)
Todos os 9 chefões possuem sprites em grade `2×2` otimizados em WebP (`client/public/assets/bosses/<id>.webp` em `1254×1254` para o Telão e `<id>@627.webp` em `627×627` para o celular, exibidos reativamente em `BossRoundBanner.jsx` com lazy load e clima temático em `bossVisuals.js`) e áudios dublados em `identidade-auditiva-projeto/chefoes-vozes/<id>.wav` carregados sob demanda por `voiceHost.js`:
1. `inflation_dragon` — **O Dragão da Inflação** (*Juros Compostos*)
2. `deadline_octopus` — **O Polvo dos Prazos Finais** (*Prazo Estourado*)
3. `wifi_hydra` — **A Hidra do Wi-Fi Caído** (*Lag Brutal*)
4. `yeti_freeze` — **O Yeti da Fatura Congelada** (*Nevasca Geral*)
5. `tax_lion` — **O Leão do Imposto de Renda** (*Mordida do Leão*)
6. `chaos_joker` — **O Coringa do Baralho** (*Mão Cheia de Caos*)
7. `sudden_judge` — **O Juiz do Cronômetro** (*Fatia do Mais Rápido*)
8. `casino_tycoon` — **O Magnata do Cassino** (*Aposta Alta*)
9. `purple_owl` — **A Coruja Roxa do Duolingo** (*Lição Diária Obrigatória*) — traduz a pergunta para um idioma estrangeiro excluindo o idioma da sala (`settings.language`). Jogadores com `diplomatic_immunity`, `legend_divine_armor` ou `clean_wipe` recebem a pergunta restaurada no **idioma da sala**.

---

## 11. Base de Perguntas, Dificuldade & 11 Idiomas (i18n + RTL)

### Banco de Perguntas
- **4.657 perguntas base** em PT-BR (`server/data/questions.json`) distribuídas em **20 temas** e **5 níveis de dificuldade (`★1` a `★5`)**, acompanhadas por **10 arquivos de tradução** (`server/data/i18n/questions.<lang>.json`) alinhados 1-para-1 via `baseIndex` — totalizando **51.227 perguntas localizadas**.
- Contrato preservado em `QuestionBank.getQuestionInLanguage(q, foreignLang)`: retorna `null` caso uma tradução específica não exista/esteja inválida (mantendo a resiliência testada em `room-recovery.test.js`), enquanto `resolveQuestionForLanguage(q, lang)` fornece fallback seguro para `'pt'`.

### Os 11 Idiomas Suportados (`server/data/i18n/languages.json`)

| Código | Idioma Nativo | Direção (`dir`) | `speechLang` |
| :--- | :--- | :---: | :--- |
| `pt` | Português (BR) | `ltr` | `pt-BR` |
| `en` | English | `ltr` | `en-US` |
| `es` | Español | `ltr` | `es-ES` |
| `ru` | Русский | `ltr` | `ru-RU` |
| `ja` | 日本語 | `ltr` | `ja-JP` |
| `ko` | 한국어 | `ltr` | `ko-KR` |
| `zh` | 中文 (普通话) | `ltr` | `zh-CN` |
| `fr` | Français | `ltr` | `fr-FR` |
| `de` | Deutsch | `ltr` | `de-DE` |
| `tr` | Türkçe | `ltr` | `tr-TR` |
| `ar` | العربية | `rtl` | `ar-SA` |

### Integração i18n Ponta a Ponta (Servidor + Cliente)
- **Pacotes em Memória (`server/data/i18n/`):** `languages.json`, `ui.json` (**841 chaves** × 11 idiomas), `themes.json` (**20 temas** × 11 idiomas), `cards.json` (**63 cartas** × 11 idiomas) e `questions.<lang>.json`.
- **Rotas HTTP (`server/server.js`):**
  - `GET /api/i18n/languages` → retorna os metadados dos 11 idiomas.
  - `GET /api/i18n/:lang` → retorna `{ langMeta, ui, themes, cards }` para o código pedido (com fallback `'pt'`).
- **Sincronização na Sala (`GameRoom.js`):** `room.settings.language` valida os 11 códigos; `getPublicState()` expõe `language` e `langMeta`, envia `currentQuestion` e `merchantStock` traduzidos mantendo IDs canônicos de temas/cartas; `getPrivateState()` localiza a mão do jogador (`hand`), calcula `host_whisper` no idioma efetivamente exibido ao jogador (`babelLang` → `bossLanguage` → `settings.language`) e aplica regras corretas de `purple_owl`, `babel_curse` e `mirror_room`.
- **Frontend (`client/src/`):**
  - `utils/i18n.js` + `context/I18nContext.jsx` carregam os pacotes da API com cache local e fallback seguro em PT.
  - `components/common/LanguageSelector.jsx` permite escolher idioma no Menu (`MainMenu.jsx`, `PlayerMenu.jsx`) e no Lobby do Host (`HostLobby.jsx` enviando `onSettings({ language })`), sincronizando a sala automaticamente no ingresso (`syncRoomLanguage`).
  - Atualiza `document.documentElement.dir` (`rtl` para Árabe `'ar'`, `ltr` nos demais) e `document.documentElement.lang`, além de `utils/voiceHost.js` ler perguntas com `langMeta.speechLang`.

---

## 12. Pipeline de Assets WebP, Lazy Load & A11y Crítica

### Pipeline WebP (`tools/optimize-assets.mjs` & `tools/check-dist-size.mjs`)
- **`tools/optimize-assets.mjs`** (executa `tools/optimize_assets.py` sobre os originais em `identidade-*` e o pipeline de áudio `--audio-only` quando acionado) gera **150 arquivos `.webp`** e grava **`asset-manifest.json`** na raiz (151 entradas de imagens: 150 `.webp` + `client/public/assets/menu/quiz-buzzer.jpg` com metadados `path`, `source`, `tool`, `license`, `width`, `height`, `bytes`, `qa_status`):
  - **Personagens:** 60 sprites (12 × 5 humores) redimensionados para `384×384` WebP com canal alpha em `client/public/assets/characters/<id>/<mood>.webp`.
  - **Cartas:** 63 artes (48 normais + 15 lendárias) em `480×672` WebP em `client/public/card-art/<id>.webp`.
  - **Chefões:** 18 sprites (9 em `1254×1254` `<id>.webp` para o Telão + 9 em `627×627` `<id>@627.webp` para o celular) em `client/public/assets/bosses/`. O catálogo usa 9 retratos individuais `384×384` em `client/public/assets/boss-portraits/`.
- **Lazy Load Estrito:** `client/src/` tem **zero** chamadas `import.meta.glob(..., { eager: true })`. `BossRoundBanner.jsx` carrega os chefões sob demanda via `srcSet` + `loading="lazy"` (com prefetch apenas na `PREPARATION` de rodada de Chefe), `voiceHost.js` usa `import.meta.glob` lazy para `chefoes-vozes/*.wav`, `personagens-vozes/*.wav` e `dublagem/**/*.wav`, e `soundEngine.js` usa `import.meta.glob` lazy para `plateia-real/*.{wav,mp3,ogg,opus}`.
- **Orçamento de Payload (`< 12 MB`):** `node tools/check-dist-size.mjs` valida após `npm run build` que o payload não-áudio de `client/dist/` fica abaixo de **12 MB** e exclui os arquivos de áudio desse orçamento e falha em caso de `import.meta.glob` com `eager: true`.

### Acessibilidade Crítica (A11y)
- **Safe Areas Móveis:** `client/index.html` inclui `viewport-fit=cover` e `PlayerView.jsx` aplica `env(safe-area-inset-*)` no container principal e barras de ação inferiores.
- **Segurança Fotossensível & `prefers-reduced-motion`:** `client/src/index.css` limita `.boss-bg` (`sirenFlash`) a no máximo `3` ciclos (`1.2s ease-in-out 3`), e `@media (prefers-reduced-motion: reduce)` em `index.css` e `menu.css` (bem como `html[data-reduce-fx="true"]`) desativa animações em loop (`.boss-bg`, `.glow-pulse`, `.float-slow`, `.aura-*`, `.tv-static-overlay`, `.chaos-siren-overlay`, `.match-point-flash`, `.stage-breathing`, `.foil::after`, `.boss-climate-*`, `.animate-*`), reduz animações curtas (`.shake-hit`, `.shake-s`, `.shake-m`, `.shake-l`, `.camera-punch`, `.stamp-anim`, `.butter-slip`, `.pop-in`) para `1ms` e desliga transição em `.race-bar`, `.veto-receded` e `[data-lighting]`.

---

## 13. Onda 2 — Visual 2.5D, Game-Feel & A11y Completa

Implementada integralmente em `client/src/` e validada por `wave2-backend.test.js` e `wave2-visual.test.js`:
- **Design System Unificado Menu ↔ Partida:** tokens em `client/src/index.css` (`--studio-*`, `--gold-show`, `--neon-cyan`, `--neon-magenta` + aliases `--caos-*` consumidos por `menu.css`), marca `.caos-mark` compartilhada no header de `HostView.jsx` e **9 modos de iluminação narrativa `data-lighting`** (`studio`, `decision`, `warm`, `focus`, `reveal`, `backstage`, `arena`, `boss`, `apotheosis`) mapeados por `phaseToLighting()` em `client/src/utils/lighting.js`.
- **Palco 2.5D em 6 Camadas (`StudioStage.jsx`):** Z-0 gradiente/vinheta, Z-1 três cones de holofote com `mix-blend-mode: screen`, Z-2 piso em perspectiva 2.5D (`perspective 1100px`, `rotateX(62deg)`), Z-3 bancadas de placar com borda 2.5D e reordenação FLIP, Z-4 conteúdo da fase (com indicador `hasAnswered` em `QUESTION`) e Z-5 overlays.
- **Standees & Remoção de Emojis Legados:** `AVATARS = CHARACTERS` (`avatars.js`), fallback de avatares legados no servidor (`GameRoom.addPlayer`), **0** renderizações de `.emoji` de jogador/candidato/minigame, e auras dos standees dirigidas por `data-mood` (`neutro`, `feliz`, `triste`, `maldoso`, `implacavel`).
- **Cartas 5:7 Full-Bleed, `CardBack` & `CardCutIn`:** `CardArt.jsx` exibe as artes completas `5:7` sem cápsula dupla, com classe `.foil` nas lendárias e painel único de inspeção; `CardBack.jsx` (`#0B1033` + selo `CAOS!`) aparece no `hand_swap`, compras vendidas no Mercador e flip prismático de Eventos Lendários; `CardCutIn.jsx` exibe fila FIFO de cut-ins no centro do palco (`1200ms` / `600ms` ≥ 3 cartas / `350ms` em reduced motion) com `triggerShake` (`small`/`medium`/`large`) e `vibrateMobile` em `client/src/utils/feedback.js`.
- **REVEAL em 3 Tempos & Mega-Chefões com 9 Climas:** `REVEAL` segue `t0` (`500ms` suspense) → `t1` (`camera-punch` + shake + confetti) → `t2` (`odometer` via `requestAnimationFrame` em `800ms`); `BossRoundBanner.jsx` apresenta os chefes em `192–256px` frame-break no Telão (`96px` `@627` no celular) com os **9 climas temáticos** definidos em `client/src/utils/bossVisuals.js` e carimbos `CHEFE DERROTADO!` / `MASSACRE DO CHEFE!`.
- **Pódio Físico 2-1-3 & 7 Prêmios:** `orderPodium()` em `feedback.js` organiza visualmente `2º — 1º — 3º` com entrada escalonada (`3º 0ms → 2º 400ms → 1º 800ms`) e exibe até 7 Prêmios da Noite (incluindo os Prêmios de Auditório `iron_shield`, `card_shark`, `crowd_favorite`).
- **A11y Completa (`W2-T09`):** `TigrinhoPanel.jsx` daltônico-safe com hachuras `repeating-linear-gradient` + ícones `✓`/`✕`, atalhos de teclado (`1–4` em `QUESTION`, `Espaço` no Gelo/Relógio Cego, `Enter` = `Pronto`), `:focus-visible`, `aria-*`, `SEUS STATUS` completo via `getActiveStatusBadges()`, toggle **Reduzir efeitos** (`qdc.reduceFx` / `client/src/utils/reduceFx.js`), piso `>= 12px` no celular (`>= 14px` no Telão) e **0** ocorrências de `text-[9px]`/`text-[10px]`.

---

## 14. Onda 3 — Audio Engine v2, Plateia Real & Dublagem

Implementada em `client/src/utils/{audioMixerMath.js, soundEngine.js, voiceHost.js}` e integrada na UI (`App.jsx`, `AudioMixerPopover.jsx`, `HostLobby.jsx`, `HostView.jsx`, `PlayerView.jsx`, `CountdownBadge.jsx`, `TigrinhoPanel.jsx`), validada por `audio-v2.test.js`:
- **Grafo Web Audio v2 (`W3-T01`):** `bgmFilter` (lowpass) → `bgmDuckGain` → `bgmGain` + `sfxGain` + `crowdGain` + `voiceGain` (via `MediaElementAudioSourceNode` em `connectVoiceElement()`) → `DynamicsCompressorNode` → `masterGain` → `destination`. Curva perceptual quadrática (`sliderToGain`), persistência em `localStorage['qdc.audioMix.v1']`, variação orgânica de pitch (`±4%`) e ganho (`±1,5 dB`), e *ducking* automático `-9 dB` + lowpass `700 Hz` enquanto falas tocam.
- **Plateia Real Lazy (`W3-T02`):** os **5 arquivos reais** de `identidade-auditiva-projeto/plateia-real/` (`crowd_applause.wav`, `crowd_boo.mp3`, `crowd_cheer.mp3`, `crowd_laugh.wav`, `crowd_oooh.mp3`) são carregados sob demanda (`import.meta.glob` sem `eager: true`) com cooldown de `2s` por categoria e fallback procedural caso o fetch falhe. Disparados em acertos (`correct` / `boss_defeated`), erros gerais (`all_wrong`), sabotagens pesadas/espelho/morte súbita (`sabotage_heavy`), Tigrinho (`tigrinho_win` / `tigrinho_loss`) e pódio (`podium`).
- **BGM Adaptativa nas 11 Fases (`W3-T03`):** `mapPhaseToTrackState()` controla BPM, intensidade e corte lowpass por fase e em rodadas de Chefão (`boss_*`), acelerando nos últimos `5s` de `QUESTION` (`setTensionLevel(1)` + `playUrgentTick` em `CountdownBadge.jsx`), silenciando após `1800ms` no `blind_clock` (`muteBGMForBlindClock()`) e sincronizando ticks desacelerando na roleta do `TigrinhoPanel.jsx` (`playTigrinhoSpin`).
- **Separação Dual-Screen (`W3-T04`) & Mixer (`AudioMixerPopover.jsx`):** matriz `ROLE_CATEGORY_MATRIX` (`tv`, `phone`, `remote`):
  - **`tv`** (`HostView` / `HostLobby`): libera BGM, plateia, voz e SFX; popover exibe 5 sliders (`master`, `bgm`, `sfx`, `crowd`, `voice`) e toggle **Legendas no Telão**.
  - **`phone`** (`PlayerView` padrão): bloqueia BGM, plateia e narrador para evitar cacofonia e executa micro-SFX táteis (`click`, `card_throw`, `answer_lock`, `ice_tap`, `ink_scrub`, `sabotage_hit`, `merchant_buy`, `ui_denied`) + vibração; popover exibe toggle **Som tátil no celular** (`qdc.phoneSound.v1`) e **Modo Remoto (Discord)**.
  - **`remote`** (`localStorage['qdc.remoteAudio']`): libera todas as camadas localmente (BGM atenuada em `0.65x`) para jogadores à distância.
  - Desbloqueio automático do `AudioContext` no primeiro `pointerdown` / `keydown` em `App.jsx`.
- **Dublagem Lazy & Legendas (`W3-T05`):** `voiceHost.js` v2 conecta em lazy load os **9 chefões** (`chefoes-vozes/*.wav`), os **12 personagens** (`personagens-vozes/*.wav` — tocado no `GAME_OVER` para o campeão), suporte opcional a `dublagem/**/*.wav` via `playCue()` e barra acessível de legendas no rodapé do Telão (`onSubtitle` / `qdc.subtitles`), com fallback automático para `window.speechSynthesis`.
- **Transcodificação & Dublagem Adicional (Opcionais):** a transcodificação `ffmpeg` (Opus 48k / MP3 96k) e a geração adicional de falas dos roteiros `06` (`564` takes / `216` IDs únicos) e `07` (`576` takes / `48` cues × 12 personagens) ficam prontas via `node tools/optimize-assets.mjs` (quando `ffmpeg` está no `PATH`) e `identidade-auditiva-projeto/gerar-dublagem-gemini.mjs` (`GEMINI_API_KEY`).

---

## 14B. Onda 4 — Motor Declarativo, PRNG, Bots, Ligas & Onboarding

Implementada nas Sub-Ondas 4A, 4B e 4C e validada por 5 novas suítes automatizadas (`card-handlers-property`, `determinism`, `bots`, `leagues`, `debug-and-onboarding`):
- **Motor Declarativo de Cartas & Zona `limbo` (`W4-T01`):** todos os `63` efeitos de cartas vivem em `CARD_HANDLERS` (`server/game/cards/handlers.js`), com resolução unificada das `7` defesas `single` (`resolveSingleDefense`) e `playCard()` isolado por `CardDeck.limbo` (`moveToLimbo` → `try { handler } finally { releaseFromLimbo }`), garantindo zero duplicação ou reembaralhamento prematuro em `10.000` jogadas aleatórias.
- **PRNG Determinístico & `balance.json` (`W4-T02`):** `server/game/rng.js` (`createRng` Mulberry32, `normalizeSeed`, `rngInt`, `rngShuffle`) alimenta `GameRoom`, `CardDeck`, `QuestionBank`, `MiniGameEngine` e `BotManager` (`Math.random` em `server/game/` restrito exclusivamente a `RoomManager.js`); o `seed` da partida é registrado em `match_started` e **nunca** enviado ao cliente (`getPublicState().settings.seed === undefined`). Presets e constantes numéricas residem em `server/data/balance.json` mantendo `export const PRESETS` para compatibilidade.
- **Dev Debug Drawer (`W4-T03`):** `client/src/components/host/DebugDrawer.jsx` (atalho `Ctrl+Shift+D`, carregado só com `import.meta.env.DEV` e ausente do bundle de produção) conversa com os 7 handlers `debug:*` registrados em `server/server.js` apenas quando `process.env.DEBUG === '1'`.
- **Arquétipos de Bots sem `safeCap` & Ajuda ao Lanterna (`W4-T04`):** os `13` personagens mapeiam para `caotico`, `cranio`, `apostador` ou `defensor` em `shared/characters.mjs` / `BotManager.js`; remoção de `safeCap` permite que bots sob `4+` sabotagens empilhadas sofram timeout real (`>= 30%`); **Ajuda ao Lanterna** (`settings.underdogAssist`, padrão `true`) concede **25% de desconto no Mercador** (`cardHelpers.js` / `getEffectiveMerchantPrice`) e **1 carta grátis** na Preparação (`round >= 2`) para quem tem `missStreak >= 2` ou `< 40%` do líder.
- **Temporada da Mesa, Ligas Semanais & Dificuldade Adaptativa (`W4-T05`):** `server/storage.js` usa `node:sqlite` (`DatabaseSync`, com fallback JSON em disco, `LEAGUES_STORAGE=memory` em testes e zero PII) para acumular pontos na semana ISO UTC (`host:getSeason` / `GET /api/season`), rodar rollover semanal segunda `00:00 UTC` pareando até `20` mesas por engajamento (Top 5 sobem, Bottom 5 descem) e exibir o cartão discreto na `MainMenu.jsx`; `QuestionBank.getDifficultyRangeForRound` ajusta `±1` estrela conforme taxa de acerto das últimas `5` rodadas limitada ao preset.
- **Onboarding, Veto Rápido & Protocolo de Playtest (`W4-T06`):** `settings.vetoPoolSize` (padrão `8`, `0` para pular) sorteia via `rngShuffle` os temas em disputa (`publicState.vetoThemes`), `<FirstTimeTip />` + `seenTips.js` (`qdc.seenTips.v1`) orientam `firstMerchant`, `firstBoss`, `firstTargetCard` e `firstDuel` em 1 toque não bloqueante, acompanhados de [`docs/PLAYTEST_PROTOCOLO.md`](./PLAYTEST_PROTOCOLO.md).

---

## 15. Telemetria Anônima & Privacidade

- **Módulo (`server/telemetry.js`):** implementação leve (`< 60` linhas) sem dependências externas, registrando eventos em modo append-only no diretório `server/telemetry/events-YYYY-MM-DD.jsonl` (ignorado no `.gitignore`).
- **Os 7 Eventos de Funil:**
  1. `room_created` (`server/server.js`, em `host:createRoom`)
  2. `player_joined` (`GameRoom.js`, em `addPlayer` novo — não reconexão — e `addBot` com `is_bot: true`)
  3. `match_started` (`GameRoom.js`, em `startVetoPhase`)
  4. `round_completed` (`GameRoom.js`, em `finishQuestionPhase`)
  5. `match_over` (`GameRoom.js`, em `finishGame`)
  6. `rematch_started` (`GameRoom.js`, em `startRematch`)
  7. `room_closed` (`GameRoom.js`, em `destroy` com `reason`: `'idle_ttl'`, `'orphan_host'` ou `'manual'` via `RoomManager.js`)
- **Zero PII & Anonimização:**
  - `hashDeviceId(uuid)` aplica `SHA-256` truncado para 16 hex sobre `qdc.hostDeviceId` (UUID gerado aleatoriamente no navegador do Host).
  - `sanitizeTelemetry()` remove recursivamente chaves sensíveis (`name`, `playerName`, `code`, `roomCode`, `ip`). Nenhum arquivo JSONL contém nomes de jogadores, código da sala de 4 letras, UUID bruto ou IP.
- **Desativação (`TELEMETRY=off`):** definir `TELEMETRY=off` transforma `track()` em no-op (nenhum diretório ou arquivo JSONL é criado). O script `npm test` já roda com `TELEMETRY=off` por padrão.

---

## 16. Direção Visual 2.5D & Identidade Auditiva (As 5 Bíblias)

| Pasta | Conteúdo & Escopo |
| :--- | :--- |
| `identidade-visual-projeto/` | Estúdio 2.5D, paleta, iluminação narrativa, tipografia/HUD e motion design. |
| `identidade-visual-cartas/` | Direção de arte das 5 famílias e catálogo visual completo das 63 cartas (fontes originais para `client/public/card-art/*.webp`). |
| `identidade-visual-personagens/` | Standees 2.5D, elenco de 12 personagens e sistema de 5 humores (fontes originais para `client/public/assets/characters/*.webp`). |
| `identidade-visual-chefoes/` | Sprites 2×2 dos 9 chefões (`*.png`, convertidos para `client/public/assets/bosses/*.webp`). |
| `identidade-auditiva-projeto/` | Arquitetura dual-screen, BGM adaptativa, roteiros 06/07, `plateia-real/` (5 sons), `personagens-vozes/` (13 `.wav`), `chefoes-vozes/` (9 `.wav`) e `gerar-dublagem-gemini.mjs`. |

---

## 17. Deploy Único, Estrutura do Repositório & Suítes de Teste

### Estrutura Resumida
```text
VIckKaio/
├─ asset-manifest.json            # Manifesto dos 150 WebPs + quiz-buzzer.jpg (151 entradas)
├─ server/
│  ├─ server.js                   # Express, Socket.IO, rotas /api/health, /api/network, /api/qr, /api/season, /api/i18n/* (+ debug:* em DEBUG=1)
│  ├─ telemetry.js                # Logger JSONL anônimo de 7 eventos (desligável com TELEMETRY=off)
│  ├─ storage.js                  # Temporada da Mesa / Ligas Semanais (node:sqlite + fallback JSON, sem PII)
│  ├─ game/                       # GameRoom, QuestionBank, CardDeck, cards/handlers.js, rng.js, MiniGameEngine, BotManager, RoomManager, AIQuestionService
│  ├─ data/                       # questions.json (4.657), cards.json (48), legendaryCards.json (15), cardTiers.json (63), balance.json, bosses.json (9), i18n/ (11 idiomas)
│  └─ tests/                      # 22 suítes automatizadas (node --test)
├─ shared/
│  └─ characters.mjs              # Fonte única dos 12 personagens
├─ client/
│  ├─ public/                     # card-art/ (63 WebPs), assets/characters/ (60 WebPs), assets/bosses/ (18 WebPs), assets/boss-portraits/ (9 WebPs), assets/menu/
│  └─ src/
│     ├─ context/                 # SocketContext.jsx, I18nContext.jsx
│     ├─ utils/                   # i18n.js, voiceHost.js, avatars.js, soundEngine.js, audioMixerMath.js, hostProgress.js, bossVisuals.js, feedback.js, lighting.js, reduceFx.js
│     └─ components/              # menu/, host/ (StudioStage.jsx, HostView.jsx), player/, common/ (AudioMixerPopover.jsx, CardBack.jsx, CardCutIn.jsx, RaceBar.jsx, ...)
├─ tools/                         # optimize-assets.mjs, optimize_assets.py, check-dist-size.mjs, validate_themes.js
├─ docs/                          # DOCUMENTACAO_PROJETO.md, CHEFE_DE_BALANCEAMENTO.md, PLANO_EVOLUCAO_JOGO.json
└─ identidade-*/                  # As 5 Bíblias de direção visual e auditiva
```

### Comandos Essenciais
```bash
# 1. Instalar dependências (raiz, server e client)
npm run install:all

# 2. Desenvolvimento simultâneo (server 3001 + Vite 5173)
npm run dev

# 3. Otimizar assets WebP, atualizar áudios e gravar asset-manifest.json
node tools/optimize-assets.mjs

# 4. Build de produção (gera client/dist/) e validar orçamento < 12 MB
npm run build
node tools/check-dist-size.mjs

# 5. Servir em produção (Express serve client/dist/ + API + Socket.IO na porta 3001 ou PORT)
npm start

# 6. Rodar todas as 22 suítes de teste (TELEMETRY=off automático)
npm test
```

### Deploy Único com `PUBLIC_ORIGIN`
Para hospedagem em domínio HTTPS ou proxy reverso:
1. Execute `npm run build` para gerar `client/dist/`.
2. Defina `PUBLIC_ORIGIN` (ex.: `$env:PUBLIC_ORIGIN = 'https://quiz.exemplo.com'` no PowerShell ou variável equivalente no host), opcionalmente `PORT` e `TELEMETRY=off` se desejar desligar a telemetria anônima.
3. Suba `npm start` encaminhando HTTP e WebSockets para o servidor Node. O endpoint `/api/qr` usará `PUBLIC_ORIGIN` automaticamente.

### Suítes de Teste (`npm test` — 21 Arquivos)
1. `server/tests/game.test.js` — Fluxo completo, economia, Tigrinho, Duelos, 9 Chefões e segurança.
2. `server/tests/characters.test.js` — Integridade dos 12 personagens, seleção e sistema de 5 humores.
3. `server/tests/room-recovery.test.js` — Reconexão, limpeza de sala e fallback quando tradução específica foi descartada.
4. `server/tests/cards63.test.js` — Catálogo completo das 63 cartas (`48` normais / `110` cópias + `15` lendárias), Momento de Duelo e compatibilidade de Bots.
5. `server/tests/i18n.test.js` — Troca de idioma (`pt`, `en`, `ja`, `ar`), `langMeta.dir === 'rtl'`, localização de perguntas/cartas/mercador, `mirror_room` não-latino, `purple_owl` + `babel_curse` em sala estrangeira e rotas `/api/i18n/*`.
6. `server/tests/telemetry.test.js` — Tamanho de `telemetry.js` (`< 60` linhas), `hashDeviceId`, sanitização anti-PII, `TELEMETRY=off`, sequência dos 7 eventos em ciclo completo com revanche e `reason` em `RoomManager`.
7. `server/tests/rematch.test.js` — `computeNightAwards` determinístico, Copa da Noite Melhor de 3, remoção de fantasmas na revanche, renovação de série e encerramento via `resetToLobby`.
8. `server/tests/pace.test.js` — Botão Pronto (`player:ready`), `prepTime` de `3s` sem cartas, fechamento automático do Mercador (`2s`) e apostas 1v1, `pause()`/`resume()`, `skipPhase` completo (`REVEAL` e `tic_tac_toe`), orçamento de interrupção `<= 1` (`nextSegments` vs `resolveRoundSegment`) e bônus `correctStreak`.
9. `server/tests/ladder.test.js` — Integridade de `cardTiers.json` (63 IDs), Ato 1 no modo `ladder` (3 cartas → 5 após 1º `REVEAL`, sem tier 2/3 nem lendárias), transições para Atos 2 e 3, filtro de pacotes, `partyModeUnlockAll` e `classic_18`.
10. `server/tests/focusfire.test.js` — Trava `focusFireCap = 2` (preserva carta na mão, reseta por rodada, libera globais/`legend_leader_meteor` e respeita `cap = 0`) + **Torcida Grátis** (`+30 PTS` na vitória / `0 PTS` na derrota) para jogadores `inDebt`.
11. `server/tests/assets.test.js` — Integridade completa de `asset-manifest.json` (`151` entradas), existência dos `150` WebPs (63 cartas `480×672`, 60 personagens `384×384`, 18 sprites de chefões `1254` e `627`, 9 retratos de catálogo `384×384`), ausência de `.jpg`/`.png` antigos em `client/public/` e zero `import.meta.glob` com `eager: true`.
12. `server/tests/a11y-css.test.js` — `viewport-fit=cover` em `client/index.html`, proteção `@media (prefers-reduced-motion: reduce)` em `index.css` e `menu.css` cobrindo animações `infinite`, e `.boss-bg` limitado a `3` ciclos.
13. `server/tests/wave2-backend.test.js` — Fallback de avatares legados para `CHARACTERS`, `hasAnswered` em `QUESTION`, `battleFeed` estruturado (`{ cardId, authorId, targetId, ts }`) e `computeNightAwards` com os Prêmios de Auditório (`audienceAwards`).
14. `server/tests/wave2-visual.test.js` — Cobertura de `bossVisuals.js` (9 chefões), `phaseToLighting` (11 fases + boss), `compressCutInDuration`, `orderPodium` (2/3/8 jogadores e empates), 0 `.emoji` de jogador, 0 `text-[9px]`/`text-[10px]`, limite de hexes literais, `CardBack.jsx` (`#0B1033` + `CAOS!`) e alinhamento de `cardHelpers.js` com `ui.json`.
15. `server/tests/audio-v2.test.js` — `sliderToGain`/`dbToGain`, `mapPhaseToTrackState` (11 fases + boss + `blind_clock`), `mapEventToCrowdCategory` (5 categorias reais), matriz dual-screen `tv`/`phone`/`remote`, cobertura em disco (9 chefões, 12 personagens, 5 `plateia-real`, roteiros 06/07), 0 `eager: true` e API pública de `soundEngine.js` / `voiceHost.js`, e execução segura de `optimize-assets.mjs --audio-only --dry-run` + `check-dist-size.mjs`.
16. `server/tests/card-handlers-property.test.js` — Cobertura `63/63` de `CARD_HANDLERS`, liberação da zona `limbo` em `try/finally` sob exceção e propriedade de conservação de `instanceId`s em `10.000` jogadas aleatórias.
17. `server/tests/determinism.test.js` — Determinismo por seed (`seed = 42`), ocultação de `seed` em `getPublicState()`, varredura garantindo `Math.random` exclusivamente em `RoomManager.js`, e qui-quadrado do `CardDeck.shuffle` em `20.000` amostras.
18. `server/tests/bots.test.js` — Precisão (`±5%`) e distribuições distintas dos `4` arquétipos de bots, timeout real sem `safeCap` (`>= 30%` sob `4` sabotagens), simulação calibrada de `200` partidas, e **Ajuda ao Lanterna** (`-25%` + carta grátis sem mão + toggle).
19. `server/tests/leagues.test.js` — Virada semanal ISO UTC, persistência `node:sqlite` + fallback JSON sem PII, pareamento de `100` Hosts em ligas `<= 20` (Top 5 sobem / Bottom 5 descem), dificuldade adaptativa limitada por preset e endpoints `host:getSeason` / `/api/season`.
20. `server/tests/debug-and-onboarding.test.js` — Isolamento estrito de `debug:*` sem `DEBUG=1` (e autorização exclusiva do Host com `DEBUG=1`) e Veto rápido (`vetoPoolSize = 8` temas distintos e `0` para pular).
21. `server/tests/docs-sync.test.js` — Valida sincronização contínua de contagens reais (`48`, `15`, `63`, `110`, `9 chefões`, `12 personagens`, `11 idiomas`, `4.657`, `20 temas`, `841 chaves`, `141`/`142`, `22 suítes`) e tópicos/suítes entre o código/JSONs e `README.md` / `docs/DOCUMENTACAO_PROJETO.md`.
22. `server/tests/show.test.js` - Verifica equipes, reações, final, rivalidade e métricas de ritmo.

---

## 18. Status Atual & Próximos Passos

### ✅ Concluído & Verificado (Baseline + Ondas 1, 2, 3 e 4)
- Elenco unificado de **12 personagens** com **5 humores** (`neutro`, `feliz`, `triste`, `maldoso`, `implacavel`).
- **9 Chefões** com artes `2×2`, 9 climas em `bossVisuals.js` e vozes dubladas em lazy load (incluindo **A Coruja Roxa**).
- **63 cartas oficiais** (48 normais / 110 cópias + 15 lendárias) e promoção dos **Duelos** para **Momento Especial** automático fora do baralho.
- **11 idiomas** conectados ponta a ponta no servidor, API `/api/i18n/*`, React UI (**841 chaves**), cartas, temas, perguntas (`51.227`), TTS e layout **RTL** em Árabe.
- **Onda 1 completa:** Telemetria JSONL de 7 eventos com `TELEMETRY=off`, Revanche Expressa + Copa da Noite Melhor de 3 + Prêmios da Noite + CTA convidado → Host, pipeline WebP `< 12 MB` com `asset-manifest.json`, `RaceBar` + Escaleta + `correctStreak`, Botão Pronto + `prepTime 3s` sem cartas + Pausar + orçamento de 1 segmento/rodada, Escada Progressiva (`ladder` / `classic_18` / `chaos_total_63`, `cardTiers.json`, `hostProgress.js`, Modo Festa), `focusFireCap = 2` + Torcida Grátis (`+30 PTS`), e A11y crítica (`prefers-reduced-motion` + `safe-area-inset` + `viewport-fit=cover`).
- **Onda 2 completa:** Tokens unificados Menu ↔ Partida (`--studio-*` / `--caos-*`, 9 modos `data-lighting`), `StudioStage` 6 camadas, `CardArt` 5:7 full-bleed + `CardBack`, `CardCutIn` FIFO, `REVEAL` em 3 tempos, Mega-Chefões `192–256px` + 9 climas, pódio físico `2-1-3` + 7 Prêmios (com Prêmios de Auditório), Tigrinho daltônico-safe, atalhos `1–4`/`Espaço`/`Enter`, toggle `Reduzir efeitos` (`qdc.reduceFx`) e piso tipográfico `>= 12px` (`0` `text-[9px]`/`text-[10px]` e `0` `.emoji` legados).
- **Onda 3 completa:** Audio Engine v2 Web Audio (`audioMixerMath.js`, `soundEngine.js` com 5 buses + compressor + *ducking* `-9 dB`), `plateia-real/` lazy (5 sons, cooldown 2s), BGM adaptativa nas 11 fases + silêncio no `blind_clock`, matriz dual-screen `tv`/`phone`/`remote`, `AudioMixerPopover.jsx`, micro-SFX táteis no celular, `voiceHost.js` v2 conectando lazy os 9 chefes + 12 personagens + sistema de legendas no Telão (`qdc.subtitles`).
- **Onda 4 completa:** motor declarativo (`CARD_HANDLERS` 63/63 + zona `limbo`), PRNG Mulberry32 com seed por partida (`rng.js` + `balance.json`, zero `Math.random` em gameplay), `DebugDrawer` restrito a `import.meta.env.DEV` + `DEBUG=1`, 4 arquétipos de bots sem `safeCap` + Ajuda ao Lanterna (`-25%` + carta grátis), Temporada da Mesa / Ligas Semanais (`storage.js`, `node:sqlite` + fallback JSON) + dificuldade adaptativa, e Veto rápido (`vetoPoolSize = 8`) + `FirstTimeTip` (`qdc.seenTips.v1`) + `docs/PLAYTEST_PROTOCOLO.md`.
- Deploy unificado via `npm run build` + `npm start` + `PUBLIC_ORIGIN` e **22 suítes de testes** automatizadas.

### 🧭 Próximos Passos Operacionais (Pós-Ondas 1–4)
- Executar sessão presencial de playtest silencioso com novatos seguindo [`docs/PLAYTEST_PROTOCOLO.md`](./PLAYTEST_PROTOCOLO.md) e registrar os Top 5 atritos observados.
- Caso deseje gerar dublagem adicional via Gemini ou transcodificar áudios em Opus 48k, configurar `GEMINI_API_KEY` / `ffmpeg` no ambiente antes de rodar `optimize-assets.mjs`.
