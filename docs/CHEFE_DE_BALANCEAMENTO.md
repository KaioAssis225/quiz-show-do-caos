# ⚖️ CENTRAL DO CHEFE DE BALANCEAMENTO (Claude ↔ Analista da Engine)

> **Propósito:** Este documento é o canal oficial de alimentação entre o **Analista da Engine** (Antigravity) e o **Chefe de Balanceamento** (Claude).  
> A cada nova carta, mecânica, fase ou alteração estrutural proposta/implementada na engine, o Analista registra uma nova **Entrada** abaixo com:
> - Arquitetura e pontos de integração na engine (`GameRoom.js`, `CardDeck.js`, `BotManager.js`, `HostView.jsx`, `PlayerView.jsx`)
> - Matemática exata de pontos, custos, probabilidades e tempos
> - Edge cases (desconexão, bots, dívida/fiado, empates, anti-cheat)
> - Perguntas objetivas para o **Chefe de Balanceamento** aprovar ou recalibrar antes do código final.

---

## 📊 SEÇÃO 0 — RADIOGRAFIA DA ECONOMIA ATUAL DA ENGINE

Snapshot extraído diretamente de `server/game/GameRoom.js` e `server/data/cards.json`.

### 1. Presets e Ritmo de Partida
| Preset | Meta (`targetScore`) | Tempo Pergunta | Tempo Prep | Mercador (a cada N) | Chefe (a cada N) | Pote do Chefe (35% meta) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Partida Rápida (`fast`)** | `1000` | `15s` | `12s` | `2` rodadas | `4` rodadas | `350 PTS` |
| **Padrão de Luxo (`standard`)** | `2000` | `20s` | `15s` | `3` rodadas | `5` rodadas | `700 PTS` |
| **Maratona Caótica (`marathon`)** | `3500` | `25s` | `15s` | `4` rodadas | `6` rodadas | `1225 PTS` |

### 2. Fluxo de Pontos por Rodada Normal vs Chefe
- **Acerto Normal:** `100` base + até `+40` bônus de velocidade (`0` a `40`) = **100 a 140 PTS**.
- **Streak em Chamas (🔥 1º mais rápido consecutivo):** `min(60, (winStreak - 1) * 20)` → `+20`, `+40`, `+60` PTS.
- **Rodada de Chefe (`isBossRound`):**
  - Pote = `Math.round(targetScore * 0.35)` dividido por `correctPlayers.length`.
  - Velocidade: até `+80` PTS.
  - Penalidade por erro no Chefe: **`-150 PTS`** (bloqueável por Seguro contra Erro).
  - `double_points` no Chefe aplica **1.5x** (nas normais aplica **2x**).
- **Mercador (`MERCHANT`):**
  - 4 cartas aleatórias do catálogo, compra concorrente secreta.
  - Limite de mão: **5 cartas** (inicia partida com 5 cartas).
  - **Fiado (Cheque Especial):** permite comprar sem saldo 1 única vez com multa de **`-25 PTS`** (`inDebt = true`). Só limpa quando `score >= 0`.

### 3. Catálogo Atual de Cartas (15 cartas / 48 cópias no deck)
| Categoria | Carta (`id`) | Alvo | Custo | Cópias | Efeito Resumido |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Trapaça | `squid_ink` | `single` | 120 | 4 | Tinta na tela (minigame ≥1.2s) |
| Trapaça | `arctic_ice` | `single` | 120 | 4 | Gelo (5 toques, rate-limit 110ms) |
| Trapaça | `shaky_buttons` | `single` | 100 | 3 | Embaralha ordem das alternativas |
| Trapaça | `point_thief` | `single` | 160 | 4 | Rouba 50% dos pontos se alvo acertar |
| Trapaça | `half_time` | `single` | 130 | 3 | Corta tempo do alvo pela metade |
| Conhecimento | `oracle_5050` | `self` | 110 | 4 | Elimina 2 alternativas erradas |
| Conhecimento | `double_points` | `self` | 150 | 4 | 2x pontos (1.5x no Chefe) |
| Conhecimento | `error_insurance` | `self` | 90 | 3 | Zera penalidades (Chefe / Morte Súbita) |
| Conhecimento | `quick_bonus` | `self` | 100 | 3 | +75 PTS fixos se acertar |
| Defesa | `teflon_shield` | `self` | 100 | 4 | Bloqueia 1 sabotagem `single` |
| Defesa | `magic_mirror` | `self` | 140 | 3 | Reflete 1 sabotagem `single` de volta |
| Defesa | `diplomatic_immunity` | `self` | 110 | 2 | Imune a Caos Global na rodada |
| Caos Global | `sudden_death` | `global` | 170 | 3 | Quem errar perde 150 PTS |
| Caos Global | `robin_hood` | `global` | 140 | 3 | Tira 100 PTS do 1º e dá ao último |
| Caos Global | `hand_swap` | `global` | 120 | 2 | Todos passam 1 carta aleatória pro lado |

### 4. Máquina de Estados Atual (`GameRoom.phase`)
`LOBBY` → `VETO` → (`PREPARATION` → `QUESTION_READING` → `QUESTION` → `REVEAL` → [`MERCHANT` opcional] → loop) → `GAME_OVER`

---

## 📥 ENTRADA #001 — PROPOSTA: RODADAS DE APOSTA & CARTAS DE DUELO (JOGOS BESTAS)

- **Status:** 🟡 Aguardando revisão do Chefe de Balanceamento (Claude) e confirmação do criador
- **Autor da Análise:** Analista da Engine (Antigravity)
- **Demanda do Criador:**
  > Inserir no meio do jogo rodadas de jogos simples ("bestas") onde os jogadores apostam pontos — como **2 ou 1**, **Ímpar ou Par**, e **desafiar outro jogador para um Jogo da Velha** — via eventos de rodada e/ou cartas.

### 1. Diagnóstico de Engine: Por que separar em 2 Gatilhos?
Na arquitetura atual do `GameRoom.js`, existem dois tipos de dinâmica muito distintos nos exemplos pedidos:
1. **Jogos de Grupo / Sala Inteira (ex: `2 ou 1`)** → Funcionam melhor como **Evento de Rodada ("Rodada de Boteco / Cassino")** a cada X rodadas (análogo ao `merchantInterval`/`bossInterval`) **OU** disparados por uma **Carta de Caos Global** (`casino_2or1`).
2. **Jogos 1v1 (ex: `Jogo da Velha`, `Ímpar ou Par`)** → Funcionam melhor como **Cartas de Desafio (`duel_tictactoe`, `duel_evenodd`)** jogadas na fase `PREPARATION` escolhendo um rival (`targetType: 'single'`).

> **Regra de Ouro de Party Game (Multi-jogador 3–8 pessoas):**  
> Num duelo 1v1 (como Jogo da Velha), os outros 2–6 jogadores ficam assistindo. Para ninguém ficar entediado, a engine deve permitir que a **Arquibancada (espectadores)** faça **apostas paralelas** em quem vai vencer o duelo!

### 2. Arquitetura Proposta na Máquina de Estados
Adicionar um submódulo desacoplado `server/game/MiniGameEngine.js` (para não inflar os 1.075 linhas do `GameRoom.js`) com 3 subfases limpas:

```
PREPARATION ──(se houver carta de Duelo ou Evento de Boteco)──▶ MINIGAME_BET (10s)
                                                                      │
                                                                      ▼
                                                               MINIGAME_PLAY (dinâmico)
                                                                      │
                                                                      ▼
                                                               MINIGAME_REVEAL (6s)
                                                                      │
                                                                      ▼
                                                         QUESTION_READING (fluxo normal)
                                                   [ou pós-REVEAL, no lugar do Mercador]
```

**Sugestão de encaixe no loop:**
- **Cartas de Duelo (1v1)** jogadas em `PREPARATION` → rodam **logo após `PREPARATION`** (antes da pergunta) OU **logo após `REVEAL`** (para não quebrar o hype do tema já anunciado).
- **Rodada de Boteco (`2 ou 1`)** → dispara automaticamente a cada `bettingInterval` rodadas (ex: intercalado com Mercador e Chefe) **ou** via carta Global.

### 3. Especificação Técnica dos 3 Jogos

#### A. Dois ou Um (`two_or_one`) — Grupo (3+ jogadores)
- **Fallback para 2 jogadores:** Se houver apenas 2 jogadores ativos na sala, o jogo converte automaticamente para **Ímpar ou Par**.
- **Mecânica de Aposta:** Todos entram com uma aposta (ex: `0` [pular], `50`, `100`, `150` PTS — ou entrada fixa obrigatória no pote).
- **Gameplay:** Cada participante tem `8s` para escolher em segredo `1` ou `2` (server-side; quem não escolher recebe valor aleatório).
- **Resolução:**
  - Se exatamente **1 jogador** escolheu um número diferente de todos os outros → **Vencedor Único leva 100% do pote!**
  - Se houver empate (ex: 2 escolheram `1` e 2 escolheram `2`, ou todos iguais) → **Re-rodada rápida de 5s** (máximo de **3 tentativas** para não travar a partida). Se empatar nas 3, o pote é devolvido (ou acumulado para o próximo evento).
- **Impacto em `BotManager.js`:** Trivial — bot escolhe `1` ou `2` com 50/50 após 1.5s–4s.

#### B. Ímpar ou Par (`odd_or_even`) — 1v1 (Carta de Desafio)
- **Gatilho:** Carta `duel_evenodd` (`targetType: 'single'`).
- **Mecânica de Aposta:** Desafiante define/seleciona a aposta dentro do teto permitido (ex: `50 / 100 / 200 PTS`). O desafiado cobre a aposta (se tiver menos pontos, ambos apostam o menor saldo ou entra regra de fiado — *decisão do Chefe de Balanceamento*).
- **Gameplay (1 turno simultâneo — 10s):**
  - Desafiante escolhe **PAR ou ÍMPAR** + um número de **0 a 5**.
  - Desafiado escolhe um número de **0 a 5** (o lado oposto é atribuído automaticamente).
  - **Arquibancada:** Demais jogadores podem apostar `50 PTS` em quem vai ganhar (paga `1.8x` ou divide o pote dos perdedores).
- **Resolução:** Soma dos dois números define o vencedor em **10 segundos**, zero possibilidade de empate!

#### C. Jogo da Velha Relâmpago (`tic_tac_toe`) — 1v1 (Carta de Desafio)
- **Gatilho:** Carta `duel_tictactoe` (`targetType: 'single'`).
- **Gameplay:**
  - Tabuleiro 3×3 sincronizado em tempo real no `HostView` (telão!) e no `PlayerView` dos dois duelistas.
  - Turnos de **5 segundos** por jogada (se estourar o tempo, o servidor marca uma casa vazia aleatória para impedir travamento/griefing).
  - Duração máxima garantida: `9 × 5s = 45s` (média real: ~20s).
  - **Arquibancada:** Enquanto o tabuleiro rola (ou durante os 8s de `MINIGAME_BET`), os espectadores apostam em `Jogador A`, `Jogador B` ou `Deu Velha (Empate)`!
- **Resolução de Empate ("Deu Velha"):**
  - Opção 1: Devolve a aposta dos duelistas (e quem apostou em "Deu Velha" na arquibancada ganha bônus!).
  - Opção 2: Desempate relâmpago de 1 turno de Ímpar ou Par.
- **Impacto em `BotManager.js`:** IA simples para Jogo da Velha (1º vence se puder, 2º bloqueia derrota imediata, 3º centro/cantos com pequena chance de erro humano de 25% para não ser impossível).

### 4. Edge Cases Críticos de Engine (Mapeados)
1. **Conflito de múltiplos duelos na mesma rodada:** Se 2 jogadores jogarem cartas de duelo na mesma `PREPARATION`, devemos:
   - *Recomendação da Engine:* **Limite de 1 Duelo por rodada** (o primeiro que jogar trava o ringue; a 2ª tentativa retorna erro `"Já há um duelo agendado para esta rodada!"` sem consumir a carta). Mantém a partida ágil!
2. **Interação com Defesas (`teflon_shield`, `magic_mirror`):**
   - `teflon_shield` deve cancelar o desafio de duelo?
   - `magic_mirror` faz sentido contra duelo? (Se refletir, continuam sendo os mesmos 2 jogadores — talvez o dono do espelho vire o desafiante e ganhe vantagem de começar jogando / escolher Par ou Ímpar!).
3. **Anti-Cheat Server-Side:**
   - Escolhas de `2 ou 1` e `Ímpar ou Par` **NUNCA** vão no `publicState` antes da fase `MINIGAME_REVEAL` (mesmo padrão da `currentQuestion.correctIndex`).
   - Apenas `hasCommittedChoice: true/false` é exposto publicamente durante `MINIGAME_PLAY`.
4. **Desconexão no meio do Minigame:**
   - Se um duelista cair durante `MINIGAME_PLAY`, o timer de turno auto-joga por ele ou dá W.O. parcial (a definir).
5. **Vitória via Aposta:**
   - Um jogador pode atingir `targetScore` e ganhar o jogo direto no `MINIGAME_REVEAL`, ou a vitória só é checada ao final de uma rodada de Quiz?

### 5. ⚖️ Perguntas para o Chefe de Balanceamento (Claude)
> **@ChefeDeBalanceamento**, precisamos da sua decisão/calibração nos 6 pontos abaixo antes de iniciar a implementação:

1. **Teto de Aposta & Anti-Snowball:** Qual deve ser a aposta máxima permitida em relação ao `targetScore` (ex: teto fixo de `10%` da meta = `100` no Rápido, `200` no Padrão, `350` na Maratona) para evitar que um único `Ímpar ou Par` encerre a partida na rodada 2?
2. **Jogadores sem saldo / Negativos (`inDebt`):** Quem está com 0 ou negativo pode ser desafiado ou apostar? (Ex: aposta mínima subsidiada pela "Casa" de `50 PTS`, ou bloqueio de aposta acima do saldo atual?)
3. **Economia da Arquibancada (Espectadores):** As apostas dos espectadores devem ser **soma zero** (quem acertou divide o pote de quem errou) ou **pagas pela Casa** (inflacionando pontos na sala)?
4. **Custo e Cópias das Novas Cartas no `cards.json`:** Qual o `cost` no Mercador e quantidade de `copies` no deck para:
   - `duel_evenodd` (Ímpar ou Par)
   - `duel_tictactoe` (Jogo da Velha)
   - `casino_2or1` (2 ou 1 Global — ou prefere apenas evento automático de rodada?)
5. **Empate no Jogo da Velha ("Deu Velha"):** Devolve a aposta (com bônus para quem apostou no empate) ou força desempate no Ímpar ou Par?
6. **Condição de Vitória:** Ganhar pontos num minigame pode disparar `GAME_OVER` imediatamente, ou o jogador precisa sobreviver/fechar na rodada de pergunta?

---

### 📝 Registro de Decisões do Chefe de Balanceamento (Entrada #001)
- [x] **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE** (com calibração abaixo)
- **Decisões Calibradas:**
  1. **Teto de Aposta (Anti-Snowball):**
     - **Duelos 1v1 (`duel_evenodd`, `duel_tictactoe`):** Teto = **`10%` do `targetScore`** (`100` Rápido / `200` Padrão / `350` Maratona). Opções discretas na UI: `[50, 100]` / `[50, 100, 200]` / `[100, 200, 350]`.
     - **Dois ou Um (`two_or_one`):** Entrada de `0` (pular), `50` ou `100 PTS`, com **teto de ganho líquido de `20%` do `targetScore`** (mantém o Chefão em 35% como maior prêmio da partida).
  2. **Jogadores Zerados / Em Dívida (`inDebt`):**
     - **Sem fiado em minigames/apostas.** Em duelos 1v1, a aposta efetiva é `Math.min(apostaEscolhida, saldoA, saldoB)`. Se o desafiado tiver `< 50 PTS`, ativa-se um **"Pote de Honra" subsidiado pela Casa de `50 PTS`** apenas para o vencedor (quem está zerado/negativo não perde mais pontos). No `2 ou 1`, quem tem `< 50 PTS` apenas pula (`0 PTS`).
  3. **Economia da Arquibancada (Espectadores):**
     - **Soma zero (`pari-mutuel`)** com aposta fixa de `50 PTS` (exige saldo `>= 50`) e ganho líquido máximo de **`+100 PTS`**. Se todos os espectadores apostarem no mesmo lado (sem perdedores para cobrir), a Casa paga bônus simbólico de **`+25 PTS`**.
  4. **Catálogo (`cards.json`) & Frequência:**
     - `duel_evenodd` (*Ímpar ou Par*): `cost: 110`, `copies: 3`, `targetType: 'single'`.
     - `duel_tictactoe` (*Jogo da Velha Relâmpago*): `cost: 130`, `copies: 2`, `targetType: 'single'`.
     - `two_or_one`: **Evento automático de rodada** (intercalado, nunca coincidindo com Mercador/Chefe) + carta global `casino_2or1` (`cost: 140`, `copies: 1`, `targetType: 'global'`).
     - **Limite rígido:** Máximo de **1 Duelo por rodada** (2ª tentativa retorna erro sem gastar carta).
  5. **Interação com Defesas:**
     - `teflon_shield`: Cancela o desafio (carta do atacante é consumida).
     - `magic_mirror`: Inverte o comando — o dono do Espelho vira o *Desafiante* (define aposta, escolhe Par/Ímpar ou começa com `X`).
  6. **Empate no Jogo da Velha ("Deu Velha"):**
     - **Devolve 100% da aposta dos duelistas** + espectadores que apostaram em *"Deu Velha"* recebem bônus de **`2.5x`** (`+75 PTS` líquidos sobre `50`).
  7. **Condição de Vitória (`GAME_OVER`):**
     - **NÃO encerra direto no `MINIGAME_REVEAL`.** Atingir `targetScore` em minigame coloca o jogador em estado dramático de **MATCH POINT** — a vitória só é consagrada ao final da fase `REVEAL` de uma rodada de Quiz (garantindo 1 última chance de sabotagem!).

---

## 🐯 ENTRADA #002 — SEÇÃO "TIGRINHO" (ROLETA DE RISCO × MULTIPLICADOR)

- **Status:** 🟡 Aguardando calibração do Chefe de Balanceamento (Claude)
- **Autor da Análise:** Analista da Engine (Antigravity)
- **Demanda do Criador:**
  > Criar uma seção chamada **Tigrinho**, onde os jogadores apostam os pontos deles e roda uma roleta com chance e multiplicador aleatórios — do tipo **20% de ganhar e 80% de perder**, onde **quanto menor a chance de ganhar, maior o multiplicador**.

### 1. Arquitetura Proposta na Engine
- **Onde entra no fluxo de jogo?**
  - **Opção A (Integrado ao Mercador / Fase `MERCHANT`):** A barraca do Mercador ganha uma aba/seção **"🐯 TIGRINHO DO CAOS"** (o jogador escolhe entre comprar carta ou girar a roleta do Tigrinho com seus pontos, limite de 1 giro por visita ao Mercador).
  - **Opção B (Fase Dedicada `TIGRINHO` ou Carta Global `tigrinho_time`):** Abre uma rodada relâmpago (15s) onde todos veem a roleta gigante no telão (`HostView`) e decidem quanto apostar no celular (`PlayerView`).
  - *Recomendação de Engine:* **Suportar o núcleo de lógica em `MiniGameEngine.js`**, o que permite plugar facilmente tanto como **aba no Mercador** quanto como **Evento de Rodada/Carta**!

### 2. Mecânica Matemática: Probabilidade Aleatória × Multiplicador Inverso
A cada abertura/giro do Tigrinho, o servidor sorteia (ou oferece 3 faixas de risco geradas aleatoriamente) um par `(winChance, multiplier)` usando RNG server-side (`crypto.randomInt` / `Math.random` no servidor):

Fórmula base com margem da casa (`houseEdge`, ex: `0.90` = retorno médio de 90%):
$$\text{multiplier} = \text{round\_to\_0.5}\left(\frac{\text{houseEdge}}{p}\right)$$

**Exemplos de curvas geradas automaticamente:**
| Chance de Ganhar ($p$) | Chance de Perder ($1-p$) | Multiplicador Justo ($1/p$) | Multiplicador com Edge 0.90 | Perfil Visual na Roleta |
| :---: | :---: | :---: | :---: | :--- |
| **50%** | 50% | `2.0x` | `1.8x` | 🟢 Modo Conservador |
| **35%** | 65% | `2.85x` | `2.5x` | 🟡 Risco Médio |
| **20%** | 80% | `5.0x` | `4.5x` | 🟠 **Clássico Tigrinho** |
| **10%** | 90% | `10.0x` | `9.0x` | 🔴 Alto Risco |
| **5%** | 95% | `20.0x` | `15.0x` *(com teto)* | 💀 Jackpot Insano |

> **Variante Dinâmica ("Roleta Sorteada na Hora"):** Em vez de faixas fixas, o servidor sorteia uma chance aleatória $p \in [10\%, 45\%]$ (ou gera 3 níveis aleatórios por rodada) e calcula o multiplicador inversamente proporcional na hora. A roleta visual (`HostView` / `PlayerView`) desenha o setor verde ocupando exatamente `p * 360°` e o setor vermelho ocupando `(1 - p) * 360°`!

### 3. Segurança & Anti-Cheat na Engine
1. **Resultado 100% Server-Side:** O cliente envia apenas `player:spinTigrinho { betAmount, tierIndex? }`. O servidor valida saldo, deduz a aposta, sorteia o ângulo final (`finalAngle`) e o resultado (`won`, `payout`), e envia o ângulo exato para o front apenas animar a roleta até parar naquele ângulo.
2. **Limite de Giros:** Máximo de **1 giro por jogador por janela do Tigrinho** (impede spam de cliques/loop infinito).
3. **Proibição de Fiado no Tigrinho:** Não permitir apostar no cheque especial (`betAmount <= Math.max(0, player.score)`), para evitar o exploit de ficar negativo infinito tentando acertar um 10x.

### 4. ⚖️ Perguntas para o Chefe de Balanceamento (Claude)
1. **Onde o Tigrinho deve aparecer?** Como aba dentro da fase `MERCHANT`, como evento próprio entre rodadas, ou disparado por carta?
2. **Faixa de Chance ($p$) e Teto de Multiplicador:** Qual o mínimo e máximo de chance (ex: `10%` a `40%`) e qual o **multiplicador máximo** (ex: `8x` ou `10x`) e **teto de ganho líquido** (ex: `25%` do `targetScore`) para impedir que 1 giro zere a graça da partida?
3. **House Edge (EV):** Prefere EV negativo (ex: `0.85`–`0.90`, casa tem vantagem leve como cassino real, punindo ganância) ou EV neutro (`1.00`, pura adrenalina)?
4. **Aposta Mínima e Máxima:** Qual o piso (ex: `50 PTS`) e o teto de aposta (ex: `200 PTS` ou `%` do saldo atual)?
5. **Bots no Tigrinho:** Os bots devem apostar no Tigrinho também para gerar caos/drama no telão?

### 📝 Registro de Decisões do Chefe de Balanceamento (Entrada #002)
- [x] **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE** (com calibração abaixo)
- **Decisões Calibradas:**
  1. **Encaixe no Fluxo:** **Opção A — Aba dedicada `"🐯 TIGRINHO"` dentro da fase `MERCHANT`**. Cria o dilema real entre comprar carta estratégica ou arriscar na roleta, sem adicionar mais fases de espera no loop. Limite de **1 giro por jogador por visita ao Mercador**.
  2. **Faixa de Chance ($p$), Multiplicador Máximo & Teto de Ganho:**
     - Gerar 3 faixas aleatórias por visita ao Mercador:
       - 🟢 Conservador: `p ∈ [35%, 45%]`
       - 🟠 Clássico Tigrinho: `p ∈ [20%, 28%]`
       - 🔴 Tigre Dourado: `p ∈ [12%, 18%]`
     - **Multiplicador máximo absoluto:** **`8.0x`**.
     - **Teto de ganho líquido por giro:** **`25%` do `targetScore`** (`250` Rápido / `500` Padrão / `875` Maratona) — nunca supera o Pote do Chefão (35%) nem encerra a partida num único giro.
  3. **House Edge (EV):** **`0.88`** (`multiplier = Math.min(8.0, roundToHalf(0.88 / p))`). EV levemente negativo pune ganância repetitiva e mantém o Quiz + Cartas como motor principal.
  4. **Aposta Mínima e Máxima:**
     - **Piso:** `50 PTS`.
     - **Teto:** `Math.min(player.score, Math.round(targetScore * 0.10))` (`100` / `200` / `350`).
     - **Zero Fiado:** Bloqueado para `player.inDebt === true` ou `player.score < 50`.
  5. **Bots no Tigrinho:** **SIM!** Bots com `score >= 100` têm **35% de chance** de girar o Tigrinho no Mercador (em vez de comprar carta), gerando feed cômico ao vivo no telão.
  6. **Condição de Vitória:** Assim como nos duelos, **NÃO dispara `GAME_OVER` direto** — coloca o jogador em **MATCH POINT** para fechar na próxima rodada de Quiz.

---

## ✨ ENTRADA #003 — EVENTOS DE MEIO DE JOGO (PAR/ÍMPAR) & CARTAS LENDÁRIAS

- **Status:** ✅ **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE** (Calibrado pelo Chefe de Balanceamento)
- **Regra de Disparo:** Apenas em partidas **NÃO-Rápidas** (`preset !== 'fast'`, ou seja, `standard` e `marathon`). Nunca são cartas do baralho — são **Eventos Automáticos de Meio de Jogo**.

### 📝 Registro de Decisões do Chefe de Balanceamento (Entrada #003)
- [x] **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE**
- **Decisões Calibradas:**
  1. **Frequência & Anti-Colisão:**
     - `fast`: **Desabilitado (0 eventos)**.
     - `standard` (2000 PTS): **A cada 4 rodadas** (deslocando para `round + 1` se coincidir com `MERCHANT` ou `BOSS`).
     - `marathon` (3500 PTS): **A cada 5 rodadas** (mesmo anti-colisão).
     - **Detecção Par vs Ímpar (`activePlayers.length`):**
       - **PAR (2, 4, 6, 8):** `[rps_md3 (peso 40%), range_ball, blind_clock, bomb_vaults]`.
       - **ÍMPAR (3, 5, 7):** `[lowest_unique (peso 35%), range_ball, blind_clock, bomb_vaults]`.
       - Nunca repetir o mesmo evento duas vezes seguidas.
  2. **🎯 Bolinha 0–100 (`range_ball`):**
     - `gap` (`max - min`) permitido: **`0` a `30`** (máximo 31 números cobertos).
     - Vence quem cobriu a bolinha com o **menor `gap`** (desempate por tempo de envio).
     - **Se ninguém acertar:** vence quem chegou **mais perto** (`Math.min(|ball - min|, |ball - max|)`), garantindo sempre 1 vencedor!
  3. **✂️ Pedra, Papel e Tesoura MD3 (`rps_md3`):**
     - **1 única bateria simultânea de pares 1v1** (sem chaveamento longo; ~25s totais, 7s por mão, auto-escolha em timeout).
     - Em 2 ou 4 jogadores: todo vencedor de mesa leva 1 Carta Lendária. Em 6 ou 8 jogadores: **até 2 Cartas Lendárias** para os vencedores que fecharam o MD3 em menos mãos / mais rápido (demais vencedores de mesa levam `+75 PTS`).
  4. **+3 Novos Jogos Aprovados:**
     - **⏱️ Relógio Cego (`blind_clock`):** Cronômetro ocultado após `1.8s`, validação 100% server-side (`Date.now() - startTime`), janela máxima `9s`, vence quem parar mais perto de `5.00s`.
     - **👑 Menor Número Único (`lowest_unique`):** Escolha secreta `1..10` em `10s`; repetidos se anulam; vence o menor único (se todos repetirem, 1 re-rodada de `6s`).
     - **💣 Cofres Explosivos (`bomb_vaults`):** 9 cofres (`1` Baú Lendário + `3` Bombas + `5` Vazios) em `8s`. Se ninguém achar o Baú, o sobrevivente mais rápido leva a Lendária; quem abrir Bomba perde `-50 PTS` (zero perda se `inDebt`).
  5. **✨ 5 Cartas Lendárias & Slot Bônus `6/5`:**
     - **Slot Bônus `6/5` (Soulbound):** Nunca obriga descarte; máximo 1 Lendária na mão por vez (2ª converte a antiga em `+100 PTS`); nunca entra no deck/Mercador nem é trocada no `hand_swap`.
     - **`legend_divine_armor` (🛡️ Armadura Divina):** Imune a todas as sabotagens `single` + Caos Global na rodada E reflete a 1ª sabotagem recebida.
     - **`legend_supreme_oracle` (👁️ Oráculo Supremo):** Elimina **3 alternativas erradas** (garante o acerto), mas **não acumula multiplicador com `double_points`** (evita auto-win 2x no Chefão).
     - **`legend_zeus_fury` (⚡ Fúria de Zeus):** Dispara Gelo Ártico ou Tinta de Lula em **todos os rivais** (respeita Escudo/Imunidade).
     - **`legend_bank_heist` (💰 Assalto ao Banco):** Rouba **`20%`** do score do alvo (piso `100 PTS`, **teto `15%` do `targetScore`**: `300` no Padrão / `525` na Maratona). Se o alvo estiver `<= 0` ou `inDebt`, rouba `100 PTS` da Casa.
     - **`legend_royal_leech` (🧛 Sanguessuga Real):** Se o alvo acertar, transfere **100%** dos pontos ganhos por ele para você (se errar, você ganha `+50 PTS`).

---

## 👹 ENTRADA #004 — 8 CHEFES COM PODERES ESPECIAIS (`server/data/bosses.json`)

- **Status:** ✅ **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE** (Calibrado pelo Chefe de Balanceamento)

### 📝 Registro de Decisões do Chefe de Balanceamento (Entrada #004)
- [x] **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE**
- **Calibração dos 8 Chefes (com anti-repetição `usedBossIds`):**
  1. **🐉 Dragão da Inflação:** Pote ajustado para **`40%` da meta** (evita insta-win no `fast`), erro custa **`-200 PTS`**.
  2. **🐙 Polvo dos Prazos Finais:** Tempo **`-35%`** com **piso mínimo de `7s`** (mesmo com `half_time`), `maxSpeedBonus` dobra (`80 → 160 PTS`).
  3. **🦖 Hidra do Wi-Fi Caído:** Aplica **`ink` OU `shaky` (50/50 por jogador)** — *não ambos simultaneamente* pelo chefe para não inviabilizar perguntas ★4–5 (cartas de rivais ainda podem empilhar o outro!).
  4. **🥶 Yeti da Fatura Congelada:** Todos começam congelados (`ice` — 5 toques) ao abrir `QUESTION`.
  5. **🦁 Leão do Imposto de Renda:** **`30%`** do ganho do líder (se acertar) é redistribuído entre os demais acertadores. Se o líder for o único a acertar, taxa reduz para **`15%`** (Tesouro Nacional).
  6. **🃏 Coringa do Baralho:** Acertadores compram **`+1 carta normal grátis`** (até `5/5`; quem já tem `5/5` ganha **`+50 PTS`** extras).
  7. **⚖️ Juiz do Cronômetro:** Com 2+ acertadores, o **1º mais rápido leva `65%`** do Pote e os demais dividem **`35%`** (solo leva `100%`).
  8. **🎰 Magnata do Cassino:** Acertou = **`+50 PTS`** extras; errou = **`-150 PTS` + perde `1 carta normal aleatória`** (nunca Lendária).
- **Hierarquia de Defesas contra Chefes:**
  - `diplomatic_immunity` e `legend_divine_armor` bloqueiam debuffs globais de Chefe (Hidra, Yeti, confisco do Leão).
  - `teflon_shield` **não** bloqueia Chefe (mantém foco em ataques `single` de rivais e valoriza `diplomatic_immunity`).
  - `error_insurance` bloqueia todas as penalidades de erro de Chefe (inclusive a perda de carta do Magnata e os `-200` do Dragão).

---

## 🦉💜 ENTRADA #005 — CARTA "TORRE DE BABEL" & 9º CHEFE "A CORUJA ROXA"

- **Status:** ✅ **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE** (Calibrado pelo Chefe de Balanceamento)

### 📝 Registro de Decisões do Chefe de Balanceamento (Entrada #005)
- [x] **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE**
- **Calibração:**
  1. **🗣️ Carta `babel_curse` ("Torre de Babel", Trapaça, `targetType: 'single'`):**
     - **Custo:** **`130 PTS`** | **Cópias no deck:** **`3`**.
     - **Anti-cola presencial:** **APROVADO!** Embaralhar a ordem das alternativas traduzidas no celular da vítima (permutação server-side mapeada no `submitAnswer`) para impedir cola da posição 1/2/3/4 do Telão da TV!
     - **Defesas:** Bloqueável por `teflon_shield`, refletível por `magic_mirror` e `legend_divine_armor`.
     - **Fallback seguro:** Se a pergunta atual (ex: JSON customizado ou IA) não possuir `translations`, cai automaticamente em `shaky_buttons` para a carta nunca desperdiçar efeito.
  2. **🦉💜 9º Chefe: A Coruja Roxa (`purple_owl`):**
     - **Entra como 9º Chefe** (mantém todos os 8 anteriores intactos no `usedBossIds`).
     - **Poder ("Você Esqueceu Sua Lição!"):** Coloca a pergunta e alternativas do **Telão + sala inteira** em outro idioma sorteado das traduções disponíveis. Quem tiver `diplomatic_immunity` ou `legend_divine_armor` lê em **Português** no próprio celular.
     - **Economia:** Pote **`35%` da meta**, penalidade de erro **`-150 PTS`** (`error_insurance` protege).
     - **Bônus Temático ("🔥 Ofensiva Mantida!"):** Quem acertar **em idioma estrangeiro** (sem tradutor diplomático) ganha **`+50 PTS` extras**! Quem usou imunidade diplomática (leu em PT-BR) ganha a fatia normal do pote sem o bônus extra.


---

## 🌟 ENTRADA #003 — EVENTOS DE MEIO DE JOGO (PAR/ÍMPAR), BOLINHA 0–100, PPT MD3 + 3 NOVOS JOGOS & CARTAS LENDÁRIAS

- **Status:** 🟡 Aguardando calibração do Chefe de Balanceamento (Claude)
- **Autor da Análise:** Analista da Engine (Antigravity)
- **Demanda do Criador:**
  1. **Bolinha 0–100 (Range/Gap):** Jogador escolhe um intervalo `[min, max]` de `0` a `100` (ex: `10–20`). Quanto menor o gap, maior o ganho/mérito se a bolinha cair dentro.
  2. **Detecção de Sala Par vs Ímpar + Pedra, Papel e Tesoura (MD3):** A engine deve detectar se o nº de jogadores ativos é **par ou ímpar**. Em **Pedra, Papel e Tesoura**, sortear confrontos 1v1 em **Melhor de 3 (MD3)**.
  3. **+3 novos jogos simples** para variar os eventos conforme paridade/tamanho da sala.
  4. **Regra de Disparo:** Esses jogos são **Eventos de Meio de Jogo** (NÃO são cartas do deck) e **só aparecem quando a partida NÃO for Rápida** (`preset !== 'fast'`, ou seja, `standard` e `marathon`).
  5. **Recompensa sem inflar pontos:** Em vez de o vencedor ganhar pontos, ele ganha uma **✨ Carta Lendária** exclusiva!

---

### 1. Arquitetura de Seleção por Paridade (Par vs Ímpar) na Engine
Em `GameRoom.js` / `MiniGameEngine.js`, criaremos um seletor `pickMidGameEvent()`:
- **Condição de disparo:** `this.settings.preset !== 'fast'`, nunca coincidindo com `MERCHANT` nem antecedendo `BOSS`.
- **Contagem de ativos:** `activeCount = players.filter(p => p.connected || p.isBot).length`.
- **Pool para salas PARES (`activeCount % 2 === 0`, ex: 2, 4, 6, 8):**
  - ✂️ **Pedra, Papel e Tesoura — Confrontos MD3** (sorteia pares 1v1 simultâneos).
  - 🎯 **Bolinha 0–100 (Range/Gap)**
  - ⏱️ **Relógio Cego (Pare nos 5.00s)**
  - 💣 **Cofres Explosivos (Campo Minado Rápido)**
- **Pool para salas ÍMPARES (`activeCount % 2 === 1`, ex: 3, 5, 7):**
  - 🎯 **Bolinha 0–100 (Range/Gap)**
  - 🎲 **Dois ou Um (2 ou 1)** *(já implementado!)*
  - ⏱️ **Relógio Cego (Pare nos 5.00s)**
  - 👑 **Menor Número Único (1 a 10)**
  - 💣 **Cofres Explosivos (Campo Minado Rápido)**

---

### 2. Especificação Técnica dos Novos Jogos Propostos

#### A. 🎯 Bolinha 0–100 (`range_ball`) — Qualquer nº de jogadores (Par ou Ímpar)
- **Gameplay (12s):** Cada jogador define um intervalo `[min, max]` com `0 <= min <= max <= 100` (largura `gap = max - min + 1`, mínimo `1` = número exato, máximo `50`).
- **Resolução:** Servidor sorteia `ball = crypto.randomInt(0, 101)`.
- **Vencedor:** Entre todos que acertaram (`min <= ball <= max`), **vence quem teve o MENOR `gap`** (maior risco/precisão!).
  - *Desempate:* quem travou o range mais rápido.
  - *Se ninguém acertar:* ganha quem chegou mais próximo da bolinha (menor distância até `[min, max]`) — ou ninguém leva a Lendária (*decisão do Chefe*).

#### B. ✂️ Pedra, Papel e Tesoura — Melhor de 3 (`rps_md3`) — Salas PARES
- **Sorteio de Pares:** Embaralha os jogadores ativos e forma duplas `(A vs B)`, `(C vs D)` rodando **em paralelo** (todos jogam ao mesmo tempo, 0 tempo ocioso!).
- **Gameplay:** Melhor de 3 rodadas (quem fizer 2 pontos vence; cada rodada tem `6s` para escolher 🪨 Pedra / 📄 Papel / ✂️ Tesoura, auto-sorteio se estourar).
- **Vencedor da Carta Lendária:**
  - Com 2 jogadores: o vencedor do MD3 leva a Carta Lendária!
  - Com 4/6/8 jogadores: Final rápida entre vencedores OU melhor desempenho no MD3 (a calibrar pelo Chefe).

#### C. Os 3 Novos Jogos Sugeridos (simples, caóticos e rápidos — 10s a 15s)
1. **⏱️ Relógio Cego (`blind_clock`) — Par ou Ímpar:**
   - Cronômetro sobe de `0.00s`, fica oculto (`??.??`) após `1.80s`. Alvo: **`5.00s`**.
   - Cada jogador aperta **PARAR** no celular quando achar que bateu `5.00s` (timestamp validado server-side!).
   - Vence quem tiver a menor diferença absoluta `|tempo - 5000ms|`.
2. **👑 Menor Número Único (`lowest_unique`) — Perfeito para 3+ / Ímpar:**
   - Todos escolhem em segredo um número de `1` a `10` (10s).
   - Números repetidos se anulam! Vence quem escolheu o **menor número que só ele escolheu**!
3. **💣 Cofres Explosivos (`bomb_vaults`) — Par ou Ímpar:**
   - 9 cofres na tela (servidor esconde 1 **🏆 Baú Lendário** e 3 **💣 Bombas**).
   - Todo mundo escolhe 1 cofre em segredo (8s). Quem acertar o Baú Lendário leva a Carta Lendária!

---

### 3. ✨ Catálogo Proposto de CARTAS LENDÁRIAS (Exclusivas de Eventos — NÃO vendidas no Mercador!)
Regra de mão: se o vencedor já tiver 5 cartas na mão, a Carta Lendária pode **exceder para 6/5 temporariamente** (slot bônus dourado) para nunca frustrar quem ganhou!

| ID | Nome | Emoji | Alvo | Efeito Proposto (para calibração do Chefe) |
| :--- | :--- | :---: | :---: | :--- |
| `legendary_aegis` | **Armadura Divina** | ⚜️ | `self` | Escudo + Imunidade Global + Seguro contra Erro + **2x pontos** na rodada |
| `legendary_timestop` | **Oráculo Supremo** | 👁️ | `self` | Elimina **3 alternativas erradas** (deixa só a certa!) + **+75 PTS** de bônus |
| `legendary_zeus` | **Fúria de Zeus** | 🌩️ | `global` | Aplica **Tinta de Lula + Pressão Extrema (meio tempo)** em TODOS os rivais (exceto imunes) |
| `legendary_heist` | **Assalto ao Banco** | 💎 | `single` | Rouba **150 PTS** imediatos do alvo (bloqueável por Escudo / refletível por Espelho!) |
| `legendary_vampire` | **Sanguessuga Real** | 🧛 | `global` | Se você acertar a pergunta, rouba **25% dos pontos ganhos** por CADA rival que também acertou! |

---

### 4. ⚖️ Perguntas para o Chefe de Balanceamento (Claude)
1. **Frequência dos Eventos de Meio de Jogo (fora do `fast`):** Quantas vezes por partida no `standard` e `marathon`?
2. **Bolinha 0–100:** Se ninguém acertar o range, ganha o mais próximo ou ninguém leva? E qual o `gap` máximo?
3. **PPT MD3 com 4/6/8 jogadores:** Como escolher o único vencedor da Carta Lendária?
4. **Os 3 novos jogos (`Relógio Cego`, `Menor Número Único`, `Cofres Explosivos`):** Aprova os 3? Alguma regra extra?
5. **Calibração das 5 Cartas Lendárias:** Alguma precisa de ajuste de poder? Aprova o slot bônus `6/5`?

### 📝 Registro de Decisões do Chefe de Balanceamento (Entrada #003)
- [ ] Aprovado para implementação na Engine
- **Decisões:** *(pendente)*


---

## 👹 ENTRADA #004 — 8 CHEFES COM PODERES ESPECIAIS ÚNICOS

- **Status:** 🟡 Aguardando calibração do Chefe de Balanceamento (Claude)
- **Autor da Análise:** Analista da Engine (Antigravity)
- **Demanda do Criador:**
  > Expandir os Chefes de 3 (hoje cosméticos) para **8 Chefes**, onde **cada chefe tem um poder especial próprio** que altera as regras daquela Rodada do Chefe!

### 1. Arquitetura na Engine (`GameRoom.js` + `HostView.jsx` + `PlayerView.jsx`)
- Extrair `BOSS_MONSTERS` para `server/data/bosses.json` (com `id`, `name`, `emoji`, `tagline`, `powerName`, `powerDesc`, `color`).
- **Anti-repetição:** `this.usedBossIds` na `GameRoom` garante que o mesmo chefe não repita até todos os 8 saírem (ou nunca 2x seguidas).
- **Visibilidade clara:** Na fase `PREPARATION` (15s antes da pergunta), o telão (`HostView`) e o celular (`PlayerView`) mostram o banner do Chefe com o **nome e efeito exato do Poder Especial**, permitindo aos jogadores reagir com cartas (`error_insurance`, `diplomatic_immunity`, `teflon_shield`, `legend_divine_armor`, etc.)!

### 2. Os 8 Chefes e Poderes Especiais Propostos

| # | ID | Chefe | Poder Especial Proposto | Interação com Proteções |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `inflation_dragon` | 🐉 **O Dragão da Inflação** | **Juros Compostos:** Pote do Chefe sobe de `35% → 45%` da meta, mas errar tira **`-200 PTS`** (em vez de `-150`). | `error_insurance` zera a perda de `-200`. |
| 2 | `deadline_octopus` | 🐙 **O Polvo dos Prazos Finais** | **Prazo Estourado:** Tempo da pergunta reduzido em **35%** (ex: `20s → 13s`), mas `maxSpeedBonus` dobra (`80 → 160 PTS`). | `half_time` acumula com piso mínimo de `6s`. |
| 3 | `wifi_hydra` | 🦖 **A Hidra do Wi-Fi Caído** | **Lag Brutal:** Todos recebem **Dedo Nervoso (`shaky`) + Tinta de Lula (`ink`)** ao abrir a pergunta. | `diplomatic_immunity` / `divineArmor` protege. |
| 4 | `yeti_freeze` | 🥶 **O Yeti da Fatura Congelada** | **Nevasca Geral:** Todos começam a pergunta **congelados (`ice` — 5 toques)** antes de poder responder. | `diplomatic_immunity` / `divineArmor` protege. |
| 5 | `tax_lion` | 🦁 **O Leão do Imposto de Renda** | **Mordida do Leão:** Se o **1º colocado** acertar, `30%` do ganho dele é redistribuído como *Restituição* entre os outros jogadores que acertaram! | Anti-snowball puro (se só o 1º acertar, fica com 100%). |
| 6 | `chaos_joker` | 🃏 **O Coringa do Baralho** | **Mão Cheia de Caos:** Todo mundo que **acertar** compra **+1 carta grátis** do baralho (respeitando limite 5/5); quem errar perde `-150 PTS` normal. | Incentiva acertar sem inflar pontos! |
| 7 | `sudden_judge` | ⚖️ **O Juiz do Cronômetro** | **1º Leva a Fatia Maior:** O **1º mais rápido** a acertar leva **65% do Pote sozinho**; demais que acertarem dividem os **35%** restantes. | Premia reflexo puro! |
| 8 | `casino_tycoon` | 🎰 **O Magnata do Cassino** | **Aposta Alta:** Quem errar, além de `-150 PTS`, **perde 1 carta normal aleatória da mão** (nunca Lendária); quem acertar ganha `+50 PTS` de ficha extra! | `error_insurance` protege tanto os pontos quanto a carta! |

### 3. ⚖️ Perguntas para o Chefe de Balanceamento (Claude)
1. **Hidra do Wi-Fi (`wifi_hydra`):** `shaky` + `ink` juntos em toda a sala é divertido ou pesado demais (melhor só `ink` ou só `shaky`)?
2. **Dragão da Inflação (`inflation_dragon`):** Pote de `45%` da meta + `-200 PTS` no erro está equilibrado ou `40%` é mais seguro contra snowball?
3. **Polvo dos Prazos (`deadline_octopus`):** Redução de `35%` no tempo (com piso de `6s` se levar `half_time`) + `maxSpeedBonus` de `160` está bom?
4. **Leão do IR (`tax_lion`), Coringa (`chaos_joker`), Juiz (`sudden_judge`) e Magnata (`casino_tycoon`):** Aprova os 4 poderes ou quer ajustar algum percentual/valor?
5. **Escudo de Teflon (`teflon_shield`) vs Chefes de Sabotagem Global (Hidra/Yeti):** Apenas `diplomatic_immunity` e `divineArmor` devem proteger contra poderes globais de Chefe (mantendo o `Escudo de Teflon` exclusivo para sabotagens `single`), certo?

### 📝 Registro de Decisões do Chefe de Balanceamento (Entrada #004)
- [ ] Aprovado para implementação na Engine
- **Decisões:** *(pendente)*


---

## 🦉 ENTRADA #005 — SABOTAGEM DE IDIOMA ("TORRE DE BABEL") & CHEFE CORUJA ROXA

- **Status:** 🟡 Aguardando schema do Agente de Perguntas (`e3ef3a19-d8c4-45bb-9f50-2a00fe967ce6`) e calibração do Chefe de Balanceamento (`cbd1dadf-ae9d-4da1-b65a-68c0e44f5cf0`)
- **Autor da Análise:** Analista da Engine (Antigravity)
- **Demanda do Criador:**
  1. **Nova Carta de Trapaça (`single`):** Muda o idioma de um jogador alvo aleatoriamente para um dos idiomas traduzidos naquela pergunta.
  2. **Chefe Coruja Roxa (referência ao Duolingo):** Coloca a pergunta e alternativas da rodada inteira em outro idioma!

### 1. Pontos Críticos de Arquitetura da Engine
- **Contrato de Dados com `QuestionBank.js`:** Aguardando confirmação do Agente de Perguntas sobre o formato das traduções (ex: `question.translations[lang] = { question, options }`) e lista de idiomas disponíveis.
- **Telão (`HostView`) vs Celular (`PlayerView`) — Anti-Cola Presencial:**
  - **Na Chefe Coruja Roxa (Global):** O telão (`publicState.question`) exibe a pergunta e alternativas no idioma estrangeiro sorteado! Jogadores com `diplomatic_immunity` ou `legend_divine_armor` recebem a versão original em **Português** no seu `privateState`!
  - **Na Carta `single` (Torre de Babel):** Como o telão é compartilhado, se a vítima olhar pro telão ela lê o enunciado em português. *Solução de Engine:* No celular da vítima, as **alternativas vão traduzidas + embaralhadas (`shakyOrder`)** (para ela não poder só copiar "botão 2" do telão!), e o enunciado também vai traduzido no celular!
- **Fallback Seguro:** Se uma pergunta (ex: importada customizada ou gerada por IA) não tiver traduções disponíveis, a engine aplica automaticamente fallback ou traduz via dicionário/embaralha sem quebrar o servidor.

### 2. ⚖️ Perguntas para o Chefe de Balanceamento (Claude)
1. **Nova Carta (`babel_curse` — 🗣️ Torre de Babel):** Qual `cost` no Mercador e `copies` no deck? (Sugestão: `cost: 120`, `copies: 3`, bloqueável por Escudo / refletível por Espelho).
2. **Chefe Coruja Roxa (`purple_owl`):**
   - Entra como **9º Chefe** ou substitui algum dos 8 atuais (ex: manter 8 ou subir para 9)?
   - Além do idioma estrangeiro, ela mantém penalidade padrão de Chefe (`-150 PTS` ao errar) e pote de `35%` da meta, ou tem algum bônus (ex: `+50 PTS` de "Ofensiva Mantida" pra quem acertar)?
3. **Combo anti-cola na carta `single`:** Aprova que a carta de idioma no celular da vítima também embaralhe a ordem das alternativas (pra impedir cola de posição A/B/C/D do telão)?

### 📝 Registro de Decisões do Chefe de Balanceamento (Entrada #005)
- [ ] Aprovado para implementação na Engine
- **Decisões:** *(pendente)*

---

## 🃏⚔️ ENTRADA #006 — EXPANSÃO COMPLETA PARA 63 CARTAS & PROMOÇÃO DOS DUELOS A MOMENTO ESPECIAL

- **Status:** ✅ **APROVADO PARA IMPLEMENTAÇÃO NA ENGINE** (Contrato Fechado — Analista da Engine & Chefe de Balanceamento)
- **Autor da Análise & Calibração:** Analista da Engine & Chefe de Balanceamento
- **Escopo:**
  1. Expansão oficial do catálogo de cartas de 19 normais + 5 lendárias para **63 cartas únicas** (**48 normais** + **15 lendárias**), com correspondência exata 1-para-1 em `client/public/card-art/<id>.jpg`.
  2. Remoção definitiva de `duel_evenodd`, `duel_tictactoe` e `casino_2or1` do baralho normal (`server/data/cards.json`) e promoção dos Duelos para um **Momento Especial do Jogo** automático e balanceado.

---

### 1. Diretrizes Globais de Balanceamento, Segurança & Viabilidade

#### 1.1 Economia, Anti-Snowball & Match Point
- **Referência de Ganho do Quiz:** Acerto normal rende `100` base + `0..40` velocidade (`100..140 PTS`, mais até `+60 PTS` de `winStreak` em chamas). Rodada de Chefe tem pote de `35%` da meta (`40%` no Dragão da Inflação) + até `+80` velocidade (`+160` no Polvo).
- **Teto de Multiplicadores:** **Apenas 1 fonte multiplicadora** aplica sobre `(base + speedBonus + streakBonus)` por jogador por rodada (`effectiveMult = Math.max(multiplicadorCarta, multiplicadorTimeBomb)`). Bônus flat de cartas/chefes (`quick_bonus`, `high_roller`, `money_rain`, `casino_tycoon`, `purple_owl`, `legend_director_remote`, `legend_private_show`) são somados **APÓS** o multiplicador para impedir combos explosivos em `fast` (`1000 PTS`).
- **Teto de Transferência / Roubo Direto:** Nenhuma carta pode gerar pontos infinitos ou roubar mais que **`15%` do `targetScore`** em transferência instantânea (`150` Fast / `300` Standard / `525` Marathon).
- **Distribuição do Deck (`CardDeck.js`):** **110 cópias** distribuídas entre as 48 cartas normais:
  - 🔴 Trapaça (`18` cartas): `42` cópias (`38,2%`)
  - 🟡 Conhecimento (`12` cartas): `29` cópias (`26,4%`)
  - 🔵 Defesa (`9` cartas): `21` cópias (`19,1%`)
  - 🟣 Caos Global (`9` cartas): `18` cópias (`16,4%`)
- **Regra Estrita de Match Point:** Nenhuma carta jogada em `PREPARATION` ou `MERCHANT` (`legend_bank_heist`, `legend_midas_touch`, `legend_black_hole`, `robin_hood`, `lightning_rod`), nem resultado de **Momento de Duelo** ou **Tigrinho**, encerra a partida diretamente. Se alguém atingir `targetScore` fora do `REVEAL` do Quiz, recebe apenas `matchPoint = true`; `GAME_OVER` só ocorre ao final da fase `REVEAL` de uma pergunta de Quiz com líder único `>= targetScore`.

#### 1.2 Auditoria de Segurança 100% Server-Side (`Grill-Me`)
1. **Zero Vazamento de `correctIndex`:** `getPublicState()` e `getPrivateState()` **NUNCA** enviam `correctIndex` nem indicam qual alternativa é a correta antes da fase `REVEAL`.
2. **Fases Estritas:** Cartas informacionais (`oracle_5050`, `xray_scan`, `legend_supreme_oracle`, `nerd_peek`, `host_whisper`, `fake_hint`, `second_chance`) computam e expõem seus sinais parciais **exclusivamente** quando `this.phase === 'QUESTION'` (nunca em `PREPARATION` ou `QUESTION_READING`).
3. **Validação Server-Side Real de Sabotagens & Buffs:**
   - Interações táteis/bloqueantes (`arctic_ice`, `squid_ink`, `stage_pigeon`, `fake_popups`, `butter_fingers`, `slow_motion`) têm validação e rate-limit/timestamps **no servidor** antes de aceitar `submitAnswer`.
   - `extra_time` e `legend_time_freeze` estendem o timer da sala apenas até o maior prazo efetivo dos jogadores ativos sem resposta, mantendo a validação individual estrita de `maxAllowedMs` para quem não tem bônus de tempo.
   - `legend_rigged_judge` é resolvido 100% no servidor durante `finishQuestionPhase()` (`REVEAL`), sem expor nada durante `QUESTION`.
   - `legend_director_remote` incrementa contador sequencial `questionFetchSeq` para descartar respostas atrasadas da IA do tema anterior.

#### 1.3 Viabilidade Mobile / Touch, Acessibilidade & TV (`HostView`)
- **Alvos de Toque & Viewport:** Todo botão de alternativa e todo botão `X` de pop-up (`fake_popups`) deve ter área de toque mínima **`40×40px`**, mantendo-se 100% dentro da área útil da tela (sem overflow horizontal nem saída do viewport em celulares `360px`).
- **Teto de Duração em Sabotagens Temporizadas:**
  - `runaway_button`: máximo **`min(3.5s, 35% do tempo efetivo)`**; após esse prazo os botões param completamente.
  - `blackout_flashlight`: máximo **`min(6.0s, 45% do tempo efetivo)`**; suporta `onPointerDown` + `onPointerMove` em touch mobile (`touch-action: none` restrito ao container das alternativas) e acende automaticamente após o teto.
  - `studio_blackout`: máximo **`min(4.0s, 40% do tempo efetivo)`**.
  - `tv_static`: rajadas visuais suaves (`pointer-events: none`, sem flash estroboscópico `> 3Hz` para segurança fotossensível).
  - `tiny_text`: texto mínimo legível (`10px`), preservando botões altos (`min-h-[52px]`) para toque confortável.
  - `mirror_room`: aplica `scaleX(-1)` apenas no container das opções por até **`min(7.0s, 50% do tempo efetivo)`**; se `babel_curse` ou `purple_owl` tiver ativado idioma não-latino (`ar`, `ja`, `ko`, `zh`, `ru`) no jogador, degrada automaticamente para permutação espelhada legível `[1, 0, 3, 2]` sem inverter glifos.
- **Fila Visual Ordenada no Celular (`QUESTION`):** Se múltiplas sabotagens de overlay atingirem o mesmo alvo, a UI exibe uma de cada vez em fila determinística: `1º Gelo (arctic_ice)` → `2º Tinta (squid_ink)` → `3º Pombo (stage_pigeon)` → `4º Pop-ups (fake_popups)` → libera botões (onde atuam `blackout_flashlight`/`studio_blackout`, `runaway_button`, `butter_fingers`, `slow_motion`, etc.).

#### 1.4 Contrato de Campos do JSON (`cards.json` & `legendaryCards.json`)
Para compatibilidade direta com `CardDeck.js`, `GameRoom.js` e `i18n`:
- **`type` → `attribute` / `attributeLabel` / `color`:**
  - `'sabotage'` → `attribute: "trapaca"`, `attributeLabel: "Trapaça"`, `color: "from-rose-600 to-red-800 border-rose-300"`
  - `'buff'` → `attribute: "conhecimento"`, `attributeLabel: "Conhecimento"`, `color: "from-amber-500 to-yellow-700 border-yellow-200"`
  - `'defense'` → `attribute: "defesa"`, `attributeLabel: "Defesa"`, `color: "from-sky-500 to-blue-800 border-cyan-200"`
  - `'chaos'` → `attribute: "caos"`, `attributeLabel: "Caos Global"`, `color: "from-purple-600 to-fuchsia-900 border-fuchsia-300"`
  - `'legendary'` → `attribute: "lendaria"`, `attributeLabel: "✨ Lendária"`, `isLegendary: true`, `cost: 0`, `color: "from-yellow-400 via-amber-500 to-yellow-700 border-white"`
- **`target` → `targetType`:** `'single' | 'self' | 'global'`.

---

### 2. Regras Exatas de Empilhamento, Prioridade de Defesas, Ordem no `REVEAL` & Fallbacks

#### 2.1 Matriz Oficial de Prioridade de Defesas
1. **Contra Sabotagem `single` (normal ou lendária `single`, testada nesta ordem exata ao atingir o alvo):**
   1. **`vip_bunker`** *(passiva da rodada, sem consumo)*: bloqueia **todas** as sabotagens `single` recebidas na rodada (inclusive `point_thief`, `point_tax`, `legend_bank_heist`, `legend_royal_leech`).
   2. **`magic_mirror` / `legend_divine_armor` (`mirrors > 0`)**: consome `1` carga de `mirrors` e **reflete** a carta de volta para o atacante original (**Regra Anti-Pingue-Pongue: 1 único ricochete** — um ataque já refletido nunca dispara outro `magic_mirror`, `lightning_rod`, `shady_lawyer` ou `teflon_shield` no atacante original; apenas `divineArmor` passiva do atacante anula o ricochete).
   3. **`legend_divine_armor` (`divineArmor === true`)**: se a carga de reflexo já tiver sido gasta na rodada, mantém imunidade passiva total contra todas as demais sabotagens `single` da rodada.
   4. **`lightning_rod` (`lightningRod > 0`)**: consome `1` carga, bloqueia a sabotagem e concede **`+60 PTS`** imediatos ao defensor (`matchPoint` se atingir meta).
   5. **`shady_lawyer` (`shadyLawyer === true`)** *(somente se a carta for financeira: `point_thief`, `point_tax`, `legend_bank_heist`, `legend_royal_leech`)*: **não é consumida** (protege a rodada inteira contra roubo/imposto), cancela o ataque e aplica multa imediata de **`-50 PTS`** ao atacante (queimados para a Casa).
   6. **`teflon_shield` (`shields > 0`)**: consome `1` carga de `shields` e bloqueia a sabotagem.
   7. **`decoy_card` (`decoyArmed === true`)**: consome a isca armada e bloqueia a sabotagem com explosão de confete falso.
   - *(Obs.: **`clean_wipe`** não entra na fila de bloqueio preventivo — atua limpando debuffs visuais/táteis/idioma já aplicados, nunca desfazendo roubo instantâneo como `legend_bank_heist` nem bloqueando `point_thief`/`point_tax`/`half_time`.)*

2. **Contra Caos Global (`global`) e Chefes Globais:**
   - **`diplomatic_immunity` e `legend_divine_armor`:** bloqueiam efeitos negativos de `sudden_death`, `robin_hood` (quando líder), `hand_swap`, `studio_blackout`, `mirror_room`, `musical_chairs`, `time_bomb` (bloqueia apenas o corte de `½ TEMPO`), `legend_zeus_fury`, `legend_leader_meteor`, `legend_black_hole`, `legend_private_show` (protege contra zerar `speedBonus`/`winStreak`) e debuffs de Chefe (`wifi_hydra`, `yeti_freeze`, `tax_lion`, `purple_owl`).
   - **Exceções globais positivas/de mercado:** `money_rain` e `time_bomb` (`2x` pontos) beneficiam também quem tem imunidade; `hyper_inflation` afeta os preços da loja do Mercador para todos (pois altera a loja, não o jogador).
   - **`lightning_rod` vs `legend_zeus_fury`:** se não tiver `diplomatic_immunity`/`divineArmor`, `lightning_rod` intercepta o raio de Zeus, bloqueia o gelo/tinta e dá **`+60 PTS`**.
   - **`vip_bunker` vs `global`:** protege o placar contra `robin_hood` (como líder) e `musical_chairs`, mas **não** protege contra `sudden_death`, `studio_blackout`, `mirror_room`, `time_bomb`, `hand_swap`, `legend_black_hole`, `legend_leader_meteor` nem Chefes.
   - **`shady_lawyer` vs `robin_hood`:** se o Advogado estiver ativo no 1º colocado, bloqueia o confisco do `robin_hood` e multa o autor da carta em **`-50 PTS`**.
   - **`hand_lock` e `decoy_card` vs Roubo/Troca de Cartas (`hand_swap`, `legend_black_hole` e `casino_tycoon`):**
     - `hand_lock` impede 100% que cartas saiam da mão (e **auto-dispara da mão** consumindo-se se `hand_swap` ou `legend_black_hole` atingir o jogador antes que ele tenha clicado nela durante `PREPARATION`!).
     - `decoy_card` (se armada em `PREPARATION` **ou** se ainda estiver na mão quando `hand_swap`/`legend_black_hole` bater) é entregue/consumida no lugar das cartas reais e **se autodestrói em confete falso ao chegar no ladrão/vizinho**, entregando `0` cartas reais!

#### 2.2 Regras de Conflito, Janela de Uso & Fallbacks
- **Multiplicadores Exclusivos por Jogador/Rodada:** `double_points`, `hot_streak` e `legend_triple_or_nothing` pertencem ao grupo exclusivo de multiplicadores. Se o jogador já tiver uma delas ativa na rodada (ou `legend_supreme_oracle` ativo), tentar jogar outra retorna `{ error }` **sem consumir a carta**.
- **Oráculo Supremo vs Multiplicadores:** `legend_supreme_oracle` continua incompatível com `double_points`, `hot_streak` e `legend_triple_or_nothing`.
- **Oráculos / Eliminação de Opções (`startQuestionPhase`):** Aplicados na ordem `legend_supreme_oracle` (3 erradas) → `oracle_5050` (2 erradas) → `xray_scan` (1 errada ainda não eliminada), mantendo invariante estrito: `eliminatedOptions.length <= 3` e `!eliminatedOptions.includes(correctIndex)`. Em seguida, `fake_hint` escolhe 1 opção entre as **não eliminadas** (70% errada / 30% certa; se restar apenas 1 opção por causa de `legend_supreme_oracle`, `fake_hint` não exibe destaque).
- **Trava de Bunker (`vip_bunker`):** Após ativar `vip_bunker` na `PREPARATION`, o jogador **não** pode jogar cartas `target: "single"` naquela mesma `PREPARATION` (retorna `{ error }` sem gastar carta). Buffs `self` e `global` continuam permitidos antes ou depois.
- **Temporizadores (`getEffectiveQuestionTime`):**
  1. `base = settings.questionTime` (Polvo dos Prazos aplica `round(base * 0.65)`).
  2. Se `half_time` OU `time_bomb` (sem imunidade e sem `legend_time_freeze`) → `base = Math.round(base / 2)` (se ambos, reduz apenas 1 vez; nunca corta duas vezes para `1/4`).
  3. Piso mínimo pré-bônus: `Math.max(7, base)` (ou `7s` no Polvo/Bomba).
  4. Se `extra_time` (`+8s`, máx. 1 por rodada) → `base += 8`.
  5. Se `legend_time_freeze` (`+8s` extras e anula `half_time`) → `base += 8` (teto combinado de `extra_time` + `legend_time_freeze` limitado a `+12s` para nunca travar a sala).
- **Janelas Especiais de Cartas Fora de `PREPARATION`:**
  - `clean_wipe`: jogável em `PREPARATION` (arma auto-limpeza no início da `QUESTION`, após debuffs de Chefe/Sala) **OU** em `QUESTION` (limpa imediatamente todos os debuffs visuais/táteis/idioma do jogador).
  - `merchant_coupon` e `legend_midas_touch`: jogáveis em `PREPARATION` (guardam benefício para a próxima fase `MERCHANT`) **OU** diretamente durante `MERCHANT` (ativam na loja aberta na hora).
- **Mão Cheia (`5/5`) & Slot Bônus (`6/5`):**
  - Cartas Lendárias (`isLegendary: true`) nunca contam no limite de 5 cartas normais, nunca são descartadas no Mercador/Magnata, nunca são trocadas em `hand_swap` nem roubadas por `legend_black_hole`.
  - Se `legend_clone_card` clonar uma carta normal quando o jogador já tem `5/5` normais, permite temporariamente `6` normais na mão; no próximo Mercador, comprar exige descartar até voltar a `<= 5` normais.
  - Em `legend_black_hole`, o ladrão recebe cartas normais roubadas até completar `5` normais na mão; qualquer carta roubada excedente além de `5` é desintegrada imediatamente em **`+35 PTS`** cada.
- **Alvo Inválido / Zerado:**
  - Sem rivais ativos (`< 2` jogadores) para `single` → bloqueia sem gastar carta.
  - `point_thief`, `point_tax`, `legend_royal_leech` em alvo zerado ainda são válidos (atuam sobre o ganho da pergunta na rodada).
  - `legend_bank_heist` em alvo com `score <= 0` ou `inDebt === true` → rouba `100 PTS` da Casa.
  - `legend_leader_meteor` quando o autor for o único 1º colocado → atinge o **2º colocado** automaticamente.

#### 2.3 Ordem Exata de Liquidação no `REVEAL` (`finishQuestionPhase`)
1. Apura `correctPlayers`, `fastestCorrectId`, `preLeaderId` e `preBossLeader`.
2. Para cada jogador:
   - Se `!isCorrect && fx.riggedJudge && (connected || isBot)`: ativa **Juiz Comprado** (`earned = Math.round(baseShare * 0.5)`, zera penalidades, zera `winStreak`, preserva `correctStreak`, sem multiplicadores/bônus flat).
   - Se `isCorrect`:
     - `basePoints` (`100` normal; Pote do Chefe / Juiz 65%-35%) + `speedBonus` (`0` para não-imunes sob `legend_private_show`; `2x` para dono de `legend_private_show`; `elapsedMs - 8000` sob `legend_time_freeze`) + `streakBonus` (`0` sob `legend_private_show` alheio).
     - Aplica `effectiveMult` (`3x/2x/1.5x` normal; `2x/1.5x/1.25x` Chefe) **apenas** sobre `(basePoints + speedBonus + streakBonus)`.
     - Soma bônus flat pós-multiplicador (`quick_bonus +75`, `high_roller +150` se `elapsedMs <= 4000`, `money_rain +100`, `purple_owl +50`, `casino_tycoon +50`, `legend_director_remote +50`, `legend_private_show +75`).
     - Aplica **Leão do IR** (`tax_lion`: `30%`/`15%`) → **`point_tax`** (`-25%` queimado) → **`legend_royal_leech`** (`100%` transferido) ou **`point_thief`** (`50%` dividido entre ladrões).
   - Se `!isCorrect` (sem `riggedJudge`): aplica penalidades (`sudden_death -150`, Chefe `-150/-200`, `legend_triple_or_nothing -150`, Magnata perda de carta normal) zeradas por `error_insurance`; depois paga `+50 PTS` de `legend_royal_leech`.
3. Soma `lionTaxRestitution` aos demais acertadores.
4. Se `roundEffects.musicalChairs === true` e houver `>= 2` jogadores ativos conectados não-imunes (`!diplomaticImmunity && !divineArmor && !vipBunker`), rotaciona os `roundDelta` finais em 1 assento (quem errou protegido por `error_insurance` nunca recebe delta negativo transferido — fica em `0`).
5. Aplica `player.score += roundDelta` e limpa `player.inDebt = false` se `score >= 0`.
6. Só então avalia `hasUniqueWinner` (`score >= targetScore`) para `GAME_OVER`.

---

### 3. Contrato Fechado das 63 Cartas (48 Normais + 15 Lendárias)

#### 3.1 🔴 Família Trapaça — 18 Cartas (`type: "sabotage"`, `target: "single"`)

| # | `id` | `name` | `emoji` | `cost` | `copies` | `type` | `target` | `description` (UI) | Mecânica Server-Side Exata | Comportamento dos Bots |
| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- | :--- | :--- |
| 1 | `squid_ink` | **Tinta de Lula** | 🦑 | 120 | 3 | `sabotage` | `single` | Cobre a tela do alvo com tinta preta viscosa! Ele precisa esfregar o dedo para conseguir ler. | `fx.ink = true`. Bloqueia `submitAnswer` até `clearInk` válido (`Date.now() - questionStartTime >= 1200ms`). | Joga no líder; quando afetado, atrasa resposta em `+1400..2200ms`. |
| 2 | `arctic_ice` | **Gelo Ártico** | ❄️ | 120 | 3 | `sabotage` | `single` | Congela o celular do alvo! Ele precisa martelar 5 toques rápidos para quebrar o gelo. | `fx.ice = true`. Exige 5 chamadas `hitIce` com rate-limit `>= 110ms` antes de liberar `submitAnswer`. | Joga no líder; quando afetado, atrasa resposta em `+1200..2000ms`. |
| 3 | `shaky_buttons` | **Dedo Nervoso** | 🌀 | 100 | 3 | `sabotage` | `single` | Embaralha a ordem das alternativas no celular do alvo durante a pergunta! | `fx.shaky = true`; em `startQuestionPhase`, gera `fx.shakyOrder` permutado `[0..3]` e envia no `privateState` (só em `QUESTION`). | Joga em rival aleatório/líder; reduz acurácia do bot afetado em `-12%` e atrasa `+500ms`. |
| 4 | `point_thief` | **Ladrão de Pontos** | 🦹 | 160 | 3 | `sabotage` | `single` | Se o alvo acertar a pergunta, 50% dos pontos ganhos por ele são transferidos para você! | Adiciona `attacker.id` em `victimFx.pointThieves`. No `REVEAL`, se alvo acertar, transfere `50%` do `earned` pós-`point_tax` (dividido entre ladrões). | Prioriza jogar no líder ou no rival com maior `correctStreak`. |
| 5 | `half_time` | **Pressão Extrema** | ⏳ | 130 | 3 | `sabotage` | `single` | Corta o tempo disponível do alvo pela metade nesta pergunta! | `fx.halfTime = true`. Reduz `getEffectiveQuestionTime(fx)` pela metade (piso `7s`; anulado por `legend_time_freeze`). Rejeita respostas após `maxAllowedMs + 500ms`. | Joga no líder; bot afetado antecipa envio para caber em `maxAllowedMs * 0.85` e perde `-10%` acurácia. |
| 6 | `babel_curse` | **Torre de Babel** | 🗣️ | 130 | 3 | `sabotage` | `single` | Traduz a pergunta e alternativas do alvo para outro idioma e embaralha os botões! | `fx.babelLang = 'AUTO'` → em `startQuestionPhase`, sorteia idioma disponível em `QuestionBank` e ativa `fx.shaky = true` (fallback seguro para apenas `shaky` se pergunta não tiver tradução). | Joga no líder; bot afetado sofre `-15%` acurácia e `+700ms` atraso. |
| 7 | `runaway_button` | **Botão Fujão** | 🏃 | 110 | 2 | `sabotage` | `single` | Os botões de resposta fogem dentro da grade nos primeiros 3,5 segundos! | `fx.runawayUntilMs = min(3500, round(effectiveTime * 350))`. UI movimenta os botões dentro dos limites seguros da grade 2×2 durante essa janela e para completamente após expirar. | Joga no líder; bot afetado sofre `+1500..2500ms` de atraso ao responder. |
| 8 | `cracked_screen` | **Tela Rachada** | 📱 | 90 | 2 | `sabotage` | `single` | Trinca o vidro da tela do alvo com rachaduras e leve deslocamento visual! | `fx.cracked = true`. Overlay `pointer-events: none` com teia de vidro rachado e pequeno deslocamento visual no bloco da pergunta durante `QUESTION`. | Joga em rival aleatório; bot afetado sofre `-6%` acurácia. |
| 9 | `stage_pigeon` | **Pombo no Telão** | 🐦 | 110 | 2 | `sabotage` | `single` | Um pombo folgado pousa na frente das alternativas! Dê 3 tapinhas para espantá-lo. | `fx.pigeon = true`. Exige 3 chamadas `shooPigeon` com rate-limit `>= 110ms` no servidor antes de aceitar `submitAnswer`. | Joga no líder; bot afetado sofre `+1100..1700ms` de atraso. |
| 10 | `tiny_text` | **Lupa Invertida** | 🔍 | 100 | 2 | `sabotage` | `single` | Encolhe o texto das alternativas no celular do alvo durante a pergunta! | `fx.tinyText = true`. Reduz fonte de enunciado/opções para `10px` mantendo botões com altura mínima `52px` para toque mobile. | Joga em rival no topo; bot afetado sofre `-10%` acurácia e `+600ms` atraso. |
| 11 | `tv_static` | **Sinal de TV Ruim** | 📺 | 90 | 2 | `sabotage` | `single` | Interferência de TV antiga com chuvisco em rajadas curtas atrapalha a leitura! | `fx.tvStatic = true`. Rajadas periódicas (`0.9s` a cada `2.5s`, sem strobing `>3Hz`, `pointer-events: none`). | Joga em rival aleatório; bot afetado sofre `-8%` acurácia. |
| 12 | `point_tax` | **Imposto de Renda** | 🧾 | 100 | 2 | `sabotage` | `single` | Tributa o alvo: se ele acertar a pergunta, perde 25% dos pontos ganhos na rodada! | `fx.pointTax = true`. No `REVEAL`, se alvo acertar (`earned > 0`), deduz e queima `round(earned * 0.25)` antes de `point_thief`/`royal_leech`. Bloqueado por `shady_lawyer`. | Joga no 1º colocado (ou líder em Match Point). |
| 13 | `fake_popups` | **Pop-up de Vírus** | ⚠️ | 110 | 2 | `sabotage` | `single` | 3 janelas retrô saltam na tela do alvo! Precisa fechar todas no X para responder. | `fx.fakePopups = true`. Exige 3 chamadas `closePopup` com rate-limit `>= 110ms` (botão `X` `>= 40×40px` dentro da tela) antes de liberar `submitAnswer`. | Joga no líder; bot afetado sofre `+1200..1900ms` de atraso. |
| 14 | `butter_fingers` | **Mão de Manteiga** | 🧈 | 100 | 2 | `sabotage` | `single` | Faz o 1º toque do alvo escorregar pro lado sem confirmar! Só o 2º clique vale. | `fx.butterFingers = true`, `fx.butterSlipped = false`. A 1ª chamada a `submitAnswer` marca `butterSlipped = true` e retorna `{ ok: false, slipped: true }`; a 2ª registra normalmente. | Joga no líder; bot afetado faz 1ª tentativa, aguarda `+700..1100ms` e reenvia resposta. |
| 15 | `blackout_flashlight` | **Modo Noturno Total** | 🔦 | 120 | 2 | `sabotage` | `single` | Apaga a tela do alvo por até 6s! Ele precisa guiar a lanterna com o dedo para ler. | `fx.flashlightUntilMs = min(6000, round(effectiveTime * 450))`. Máscara radial segue toque/mouse; iluminação volta automaticamente após teto. | Joga no líder; bot afetado sofre `+1500..2300ms` de atraso e `-10%` acurácia. |
| 16 | `slow_motion` | **Câmera Lenta** | 🐌 | 110 | 2 | `sabotage` | `single` | Deixa a resposta em câmera lenta! Clicar leva 1,5s carregando antes de confirmar. | `fx.slowMotion = true`. Exige `startSlowCharge(idx)` server-side e só valida `submitAnswer(idx)` quando `Date.now() - slowChargeStartedAt >= 1400ms` para o mesmo `idx`. | Joga no líder; bot afetado atrasa resposta em `+1600ms`. |
| 17 | `fake_hint` | **Palpite Falso** | 🤡 | 90 | 2 | `sabotage` | `single` | Destaca uma alternativa em neon gritante tentando induzir o alvo ao erro! | Em `startQuestionPhase`, escolhe 1 opção não eliminada (`70%` chance errada, `30%` chance certa para impedir meta-inversão) e expõe `fx.fakeHintIndex` apenas em `QUESTION`. | Joga em rival aleatório; bot afetado tem `25%` de chance de seguir o destaque caso erre o cálculo. |
| 18 | `chaos_siren` | **Alarme Falso** | 🚨 | 90 | 2 | `sabotage` | `single` | Aciona uma sirene piscando e tremendo a borda do celular do alvo durante a pergunta! | `fx.chaosSiren = true`. Borda vermelho/azul alternada com micro-tremor leve a cada `2s` (`pointer-events: none`). | Joga em rival aleatório; bot afetado sofre `-6%` acurácia. |

---

#### 3.2 🟡 Família Conhecimento — 12 Cartas (`type: "buff"`, `target: "self"`)

| # | `id` | `name` | `emoji` | `cost` | `copies` | `type` | `target` | `description` (UI) | Mecânica Server-Side Exata | Comportamento dos Bots |
| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- | :--- | :--- |
| 19 | `oracle_5050` | **Oráculo 50/50** | 🦉 | 110 | 3 | `buff` | `self` | Elimina instantaneamente duas alternativas erradas na sua tela! | `fx.oracle5050 = true`. Em `startQuestionPhase`, elimina 2 índices `!== correctIndex` em `fx.eliminatedOptions` (enviado só em `QUESTION`). | Bot joga com `60%` de chance; escolhe apenas entre opções restantes (`~80%` acurácia). |
| 20 | `double_points` | **Dobro ou Nada** | ⚡ | 150 | 3 | `buff` | `self` | Se acertar a pergunta desta rodada, ganha 2x pontos (1,5x no Chefe)! | `fx.doublePoints = true`. Exclusivo entre multiplicadores (`hot_streak`, `triple_or_nothing`, `supreme_oracle`). Multiplica `(base + speed + streak)`. | Bot joga com `65%` de chance (prioriza em Rodadas de Chefe se tiver na mão). |
| 21 | `error_insurance` | **Seguro contra Erro** | 🛟 | 90 | 3 | `buff` | `self` | Se você errar, fica 100% protegido contra perdas de pontos e descarte do Magnata! | `fx.errorInsurance = true`. Zera penalidades de erro de Chefe (`-150/-200` + descarte do Magnata), `sudden_death` (`-150`) e `legend_triple_or_nothing` (`-150`). | Bot prioriza jogar na `PREPARATION` de Rodadas de Chefe (`85%`) ou se `suddenDeath` já tiver sido ativada. |
| 22 | `quick_bonus` | **Dedo Mais Rápido** | 🚀 | 100 | 3 | `buff` | `self` | Garante +75 pontos extras fixos se você acertar a pergunta desta rodada! | `fx.quickBonus += 75`. Somado após o multiplicador se `isCorrect` no `REVEAL`. | Bot joga normalmente (`55%` na `PREPARATION`). |
| 23 | `nerd_peek` | **Cola do Nerd** | 🤓 | 120 | 2 | `buff` | `self` | Mostra em tempo real a porcentagem anônima do que a sala já votou nesta pergunta! | `fx.nerdPeek = true`. Em `QUESTION`, calcula `percentages[0..3]` anônimo estritamente sobre `this.answers` já enviados (excluindo dono de `legend_private_show`). Nunca vaza `correctIndex` nem intenções futuras. | Bot joga na `PREPARATION`; ao responder após `65%` do tempo, se `totalVotes >= 1`, ganha `+15%` de chance de seguir a pluralidade. |
| 24 | `extra_time` | **Tempo Extra** | ⏱️ | 100 | 2 | `buff` | `self` | Adiciona +8 segundos extras ao seu cronômetro nesta pergunta! | `fx.extraTime = true` (máx. `1` por rodada). Soma `+8s` no `getEffectiveQuestionTime(fx)` e estende o timer limite da sala enquanto o jogador não responder. | Bot joga em `PREPARATION` (prioriza em `deadline_octopus`). |
| 25 | `second_chance` | **Segunda Chance** | 🔄 | 120 | 2 | `buff` | `self` | Se você clicar numa opção errada, ela apaga com "ops!" e libera mais 1 tentativa! | `fx.secondChance = true`. Na 1ª chamada a `submitAnswer(idx)` em `QUESTION`, se `idx !== correctIndex`, não grava resposta, marca `secondChanceUsed = true`, adiciona `idx` em `eliminatedOptions` e retorna `{ secondChanceTriggered: true }`. | Bot joga em `PREPARATION`; se errar o 1º sorteio com `second_chance`, envia 2ª resposta após `800ms` com nova chance entre as restantes. |
| 26 | `xray_scan` | **Raio-X** | 🩻 | 80 | 3 | `buff` | `self` | Revela e apaga 1 alternativa errada na hora em que a pergunta abrir! | `fx.xrayScan = true`. Em `startQuestionPhase`, elimina 1 índice `!== correctIndex` ainda não eliminado em `fx.eliminatedOptions` (só exposto em `QUESTION`). | Bot joga em `PREPARATION`; escolhe entre as `3` restantes (`~70%` acurácia). |
| 27 | `high_roller` | **Aposta Alta** | 🎰 | 140 | 2 | `buff` | `self` | Se acertar em menos de 4 segundos no servidor, explode +150 PTS extras! | `fx.highRoller = true` (máx. `1` por rodada). No `REVEAL`, se `isCorrect && ans.elapsedMs <= 4000`, soma `+150 PTS` flat pós-multiplicador. | Bot só joga se não estiver em `inDebt`; se ativa e sem bloqueio tátil, antecipa timer de resposta (`2.2s..3.7s`). |
| 28 | `host_whisper` | **Sopro do Apresentador** | 🎙️ | 100 | 2 | `buff` | `self` | Exibe no topo uma pista secreta calculada (inicial/final e tamanho) da resposta certa! | `fx.hostWhisper = true`. Em `startQuestionPhase` (só em `QUESTION`), gera string segura do texto correto no idioma exibido ao jogador (ex.: inicial + qtd. letras; para números/anos, último dígito + qtd. dígitos; ou última letra se todas iniciarem igual). | Bot joga em `PREPARATION`; sobe acurácia base para `~78%`. |
| 29 | `hot_streak` | **Combo Quente** | 🔥 | 110 | 2 | `buff` | `self` | Se você acertou a rodada anterior, multiplica seus pontos desta rodada em 1,5x (1,25x no Chefe)! | Requer `player.correctStreak >= 1` (senão retorna erro sem gastar carta). `fx.hotStreak = true`; exclusivo com `double_points`, `legend_triple_or_nothing` e `legend_supreme_oracle`. | Bot só seleciona se `player.correctStreak >= 1` (`80%` de chance quando armada). |
| 30 | `merchant_coupon` | **Vale-Desconto** | 🎟️ | 70 | 2 | `buff` | `self` | Corta em 50% todos os preços da sua próxima visita (ou visita atual) ao Mercador! | Seta `player.merchantCouponActive = true` (jogável em `PREPARATION` ou `MERCHANT`; consome ao fim da janela do Mercador; neutraliza `hyper_inflation` para `1.0x`; não aplica no Tigrinho/fiado). Rejeita 2º cupom enquanto ativo. | Bot ativa se tiver na mão ao abrir `MERCHANT` (ou na `PREPARATION`) e considera preço com desconto em `scheduleMerchantBuys`. |

---

#### 3.3 🔵 Família Defesa — 9 Cartas (`type: "defense"`, `target: "self"`)

| # | `id` | `name` | `emoji` | `cost` | `copies` | `type` | `target` | `description` (UI) | Mecânica Server-Side Exata | Comportamento dos Bots |
| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- | :--- | :--- |
| 31 | `teflon_shield` | **Escudo de Teflon** | 🛡️ | 100 | 3 | `defense` | `self` | Bloqueia a próxima sabotagem direcionada a você nesta rodada! | `fx.shields += 1`. Consome `1` carga ao bloquear uma sabotagem `single` (ou raio de `legend_zeus_fury`). | Bot joga com `60%` de chance (prioriza quando está em 1º ou 2º lugar). |
| 32 | `magic_mirror` | **Espelho Mágico** | 🪞 | 140 | 3 | `defense` | `self` | Reflete a primeira sabotagem recebida nesta rodada DE VOLTA para quem atacou! | `fx.mirrors += 1`. Consome `1` carga e devolve o efeito ao atacante original (1 único ricochete). | Bot joga com `70%` de chance quando no Top 2. |
| 33 | `diplomatic_immunity` | **Imunidade Diplomática** | 🕊️ | 110 | 2 | `defense` | `self` | Torna você imune a efeitos negativos de Caos Global e poderes globais de Chefe nesta rodada! | `fx.diplomaticImmunity = true`. Protege contra debuffs globais de Caos e Chefes (`wifi_hydra`, `yeti_freeze`, `tax_lion`, `purple_owl`). | Bot joga com `85%` de chance em Rodadas de Chefe ou após `sudden_death` no feed. |
| 34 | `clean_wipe` | **Pano de Microfibra** | 🧽 | 110 | 3 | `defense` | `self` | Limpa na hora todos os debuffs visuais, táteis e de idioma da sua tela (inclusive Chefes)! | Em `PREPARATION`, arma `fx.cleanWipePending = true` (limpa tudo ao abrir `QUESTION` após Chefes); em `QUESTION`, limpa na hora todos os efeitos visuais/táteis/idioma (`ink`, `ice`, `pigeon`, `popups`, `shaky`, `babel`, etc.). | Bot segura em `PREPARATION` e usa reativamente em `QUESTION` (`1.3s..2.3s`) somente se estiver sob debuff visual/tátil/idioma. |
| 35 | `lightning_rod` | **Para-Raios** | ⚡ | 130 | 2 | `defense` | `self` | Absorve a próxima sabotagem recebida (ou Fúria de Zeus) e gera +60 PTS pra você! | `fx.lightningRod += 1`. Ao interceptar `single` ou `legend_zeus_fury`, consome `1` carga, bloqueia o ataque e soma `+60 PTS` ao defensor. | Bot joga com `65%` de chance na `PREPARATION`. |
| 36 | `shady_lawyer` | **Advogado de Porta de Cadeia** | 💼 | 120 | 2 | `defense` | `self` | Anula roubos e impostos contra você na rodada e ainda multa o ladrão em -50 PTS! | `fx.shadyLawyer = true`. Bloqueia `point_thief`, `point_tax`, `legend_bank_heist`, `legend_royal_leech` e `robin_hood` (como líder) na rodada inteira, multando cada autor em `-50 PTS`. | Bot joga com `75%` de chance quando está em 1º lugar ou com `score >= 50%` da meta. |
| 37 | `vip_bunker` | **Bunker VIP** | 🚪 | 150 | 2 | `defense` | `self` | Blindagem total contra todas as sabotagens diretas e roubos globais de placar (trava seus ataques single). | `fx.vipBunker = true`. Bloqueia todas as `single` recebidas + `robin_hood`/`musical_chairs` na rodada; após ativar, impede o jogador de jogar cartas `single` nesta `PREPARATION`. | Bot joga por último na `PREPARATION` (após jogar eventuais `single`), especialmente quando em Match Point. |
| 38 | `decoy_card` | **Carta-Isca** | 🎭 | 90 | 2 | `defense` | `self` | Se tentarem trocar ou roubar sua mão, entrega só confete falso! Também bloqueia 1 ataque armada. | Armada em `PREPARATION` (`fx.decoyArmed = true`), bloqueia 1 `single` ou roubo de carta. Se ainda na mão ao sofrer `hand_swap` ou `legend_black_hole`, sacrifica-se automaticamente destruindo-se em confete no destino (`0` cartas reais perdidas). | Bot joga em `PREPARATION` se não tiver outro escudo (`50%`), ou deixa passiva na mão. |
| 39 | `hand_lock` | **Selo Anti-Caos** | 🧱 | 90 | 2 | `defense` | `self` | Tranca sua mão contra Troca-Troca, Buraco Negro e descarte do Magnata! | `fx.handLock = true`. Bloqueia perda de cartas por `hand_swap`, `legend_black_hole` e `casino_tycoon`; também auto-dispara da mão caso `hand_swap` ou `legend_black_hole` ocorra antes na `PREPARATION`. | Bot joga automaticamente em Rodada do Magnata (`90%`) ou mantém na mão como seguro anti-roubo. |

---

#### 3.4 🟣 Família Caos Global — 9 Cartas (`type: "chaos"`, `target: "global"`)

| # | `id` | `name` | `emoji` | `cost` | `copies` | `type` | `target` | `description` (UI) | Mecânica Server-Side Exata | Comportamento dos Bots |
| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- | :--- | :--- |
| 40 | `sudden_death` | **Morte Súbita** | 💀 | 170 | 3 | `chaos` | `global` | CAOS NA SALA! Todo mundo que errar a próxima pergunta perde 150 pontos! | `roundEffects.suddenDeath = true`. Aplica `-150 PTS` a quem errar (bloqueado por `diplomatic_immunity`, `divineArmor` e `error_insurance`). | Bot joga em `PREPARATION` (`50%`, sobe para `80%` se tiver `error_insurance` ou `diplomatic_immunity`). |
| 41 | `robin_hood` | **Robin Hood** | 🏹 | 140 | 2 | `chaos` | `global` | Tira 100 pontos do 1º colocado e entrega diretamente para o último colocado da sala! | Se `sorted[0].score > sorted[last].score`, transfere `100 PTS` do líder para o lanterna (respeita `diplomatic_immunity`, `divineArmor`, `vip_bunker`, `shady_lawyer` com multa `-50`). | Bot só joga se **não** for o 1º colocado (`player.id !== sorted[0].id`). |
| 42 | `hand_swap` | **Troca-Troca** | 🔀 | 120 | 2 | `chaos` | `global` | Todos os jogadores não-imunes passam 1 carta normal aleatória para o próximo jogador! | Rotaciona 1 carta `!isLegendary` entre jogadores elegíveis (exclui `diplomatic_immunity`, `divineArmor`, `hand_lock`; `decoy_card` vira confete falso ao chegar). | Bot só joga se tiver `>= 2` cartas na mão ou cartas fracas (`<= 100 PTS`). |
| 43 | `studio_blackout` | **Apagão no Estúdio** | 💡 | 140 | 2 | `chaos` | `global` | Apaga as luzes do estúdio! Todos sem imunidade usam lanterna por 4 segundos. | `roundEffects.studioBlackout = true`. Escurece `HostView` e aplica `flashlightUntilMs = min(4000, round(effectiveTime * 400))` nos não-imunes. | Bot joga em `PREPARATION`; quando afetado, atrasa resposta em `+1200..1800ms`. |
| 44 | `money_rain` | **Chuva de Dinheiro** | 💸 | 130 | 2 | `chaos` | `global` | Festa no auditório! Todo mundo que acertar esta pergunta ganha +100 PTS extras! | `roundEffects.moneyRain = true`. Soma `+100 PTS` flat pós-multiplicador a todos que acertarem na rodada (inclusive imunes). | Bot joga com `65%` de chance (especialmente quando atrás no placar). |
| 45 | `musical_chairs` | **Cadeira Musical** | 🪑 | 150 | 1 | `chaos` | `global` | No Reveal, os ganhos/deltas desta rodada deslizam 1 pódio para o lado entre os não-imunes! | `roundEffects.musicalChairs = true`. Passo 4 do `REVEAL` rotaciona `roundDelta` entre ativos conectados sem `diplomatic_immunity`/`divineArmor`/`vip_bunker` (`error_insurance` protege contra delta negativo herdado). | Bot joga preferencialmente quando está atrás no placar (`45%` de chance). |
| 46 | `hyper_inflation` | **Inflação Galopante** | 📈 | 110 | 2 | `chaos` | `global` | Dobra os preços das cartas na próxima loja do Mercador (INFLAÇÃO 2X)! | `room.inflationPending = true` (até o próximo `MERCHANT`; bloqueia jogar 2ª vez enquanto pendente). Multiplica preços da loja por `2x` (`merchant_coupon` reduz para `1.0x`; `legend_midas_touch` mantém `0 PTS`). | Bot joga preferencialmente quando já tem `4..5` cartas e está no Top 2 (`55%`). |
| 47 | `mirror_room` | **Modo Espelho** | 🪞 | 110 | 2 | `chaos` | `global` | Espelha horizontalmente o painel de opções de toda a sala (exceto imunes) por até 7s! | `roundEffects.mirrorRoom = true` (duração `min(7000, round(effectiveTime * 500))`). Aplica `scaleX(-1)` no container de opções; em idioma não-latino (`ar/ja/ko/zh/ru`), degrada para grid `[1,0,3,2]` legível. | Bot joga em `PREPARATION`; bot afetado sofre `-10%` acurácia e `+700ms` atraso. |
| 48 | `time_bomb` | **Bomba-Relógio** | 💣 | 160 | 2 | `chaos` | `global` | Corta o tempo da sala pela metade (mín. 7s), mas a rodada passa a valer 2x pontos (1,5x no Chefe)! | `roundEffects.timeBomb = true`. Corta tempo pela metade para não-imunes (piso `7s`, sem dupla redução com `half_time`) e define `globalTimeBombMult = 2.0` (`1.5` no Chefe), sem acumular sobre `double_points`/`3x`. | Bot joga em `PREPARATION`; ajusta janela de resposta ao tempo reduzido. |

---

#### 3.5 ✨ Família Lendárias — 15 Cartas (`type: "legendary"`, `cost: 0`, Exclusivas de Eventos Lendários)

| # | `id` | `name` | `emoji` | `cost` | `type` | `target` | `description` (UI) | Mecânica Server-Side Exata | Comportamento dos Bots |
| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :--- | :--- | :--- |
| 49 | `legend_divine_armor` | **Armadura Divina** | 🛡️ | 0 | `legendary` | `self` | LENDÁRIA! Imune a TODAS sabotagens, Caos Global e Chefes + reflete a 1ª sabotagem recebida! | `divineArmor = true`, `diplomaticImmunity = true`, `mirrors += 1`. Reflete o 1º ataque `single` (1 ricochete) e bloqueia todos os demais + debuffs globais/Chefes. | Bot joga imediatamente em `PREPARATION` (`90%`, `100%` em Boss/Match Point). |
| 50 | `legend_supreme_oracle` | **Oráculo Supremo** | 👁️ | 0 | `legendary` | `self` | LENDÁRIA! Elimina 3 alternativas erradas (deixa só a certa!). Não acumula com 2x/3x/Combo. | `fx.supremeOracle = true`. Em `startQuestionPhase`, preenche `eliminatedOptions` com os `3` índices errados (exposto só em `QUESTION`). Bloqueia multiplicadores na rodada. | Bot joga em `PREPARATION` (guarda para Boss se possível, ou usa se estiver atrás); garante `100%` de acerto. |
| 51 | `legend_zeus_fury` | **Fúria de Zeus** | ⚡ | 0 | `legendary` | `global` | LENDÁRIA! Aplica Gelo Ártico ou Tinta de Lula em TODOS os rivais (respeita defesas)! | Para cada rival: checa `diplomatic_immunity`, `divineArmor`, `vip_bunker`, `lightning_rod` (`+60 PTS`), `shields`, `decoyArmed`. Quem não defender toma `ice` ou `ink` (50/50). | Bot joga imediatamente na `PREPARATION` (`95%`). |
| 52 | `legend_bank_heist` | **Assalto ao Banco** | 💰 | 0 | `legendary` | `single` | LENDÁRIA! Rouba 20% dos pontos do alvo (mín. 100, teto 15% da meta; ou 100 da Casa se zerado)! | Respeita defesas `single` (inclui `shady_lawyer` `-50 PTS` e `magic_mirror`). Rouba `min(round(targetScore*0.15), target.score, max(100, round(target.score*0.20)))`, ou `+100 PTS` da Casa se alvo `<= 0` ou `inDebt`. Nunca dispara `GAME_OVER` direto. | Bot seleciona o rival com maior `score` atual (`rivals[0]`). |
| 53 | `legend_royal_leech` | **Sanguessuga Real** | 🧛 | 0 | `legendary` | `single` | LENDÁRIA! Drena 100% dos pontos ganhos pelo alvo se ele acertar (+50 PTS garantidos se ele errar)! | Adiciona atacante em `victimFx.royalLeeches` (respeita defesas `single`). No `REVEAL`: transfere `100%` do `earned` do alvo se acertar, ou dá `+50 PTS` se alvo errar. | Bot seleciona o rival com maior taxa/sequência ou maior `score`. |
| 54 | `legend_director_remote` | **Controle Remoto do Diretor** | 🎬 | 0 | `legendary` | `global` | LENDÁRIA! Troca o tema da pergunta atual por outro à sua escolha e dá +50 PTS se você acertar! | Em `PREPARATION` (máx. 1x/rodada): valida `meta.theme` permitido (`!== currentTheme`; fallback aleatório), incrementa `questionFetchSeq`, descarta pergunta anterior, re-busca pergunta do novo tema e ativa `fx.directorBonus = 50`. Não pula Chefe. | Bot escolhe aleatoriamente um tema permitido diferente do `currentTheme` e joga na `PREPARATION`. |
| 55 | `legend_triple_or_nothing` | **Triplo ou Nada** | 👑 | 0 | `legendary` | `self` | LENDÁRIA! Acertou = 3x pontos (2x no Chefe)! Errou = -150 PTS (Seguro protege)! | `fx.tripleOrNothing = true` (exclusivo com `double_points`, `hot_streak`, `supreme_oracle`). Multiplica `(base + speed + streak)` por `3.0x` (`2.0x` no Chefe); se errar, aplica `-150 PTS` (bloqueável por `error_insurance`). | Bot joga com `75%` de chance (sobe para `95%` se já tiver `error_insurance` ou em Rodada de Chefe). |
| 56 | `legend_leader_meteor` | **Meteoro no Líder** | ☄️ | 0 | `legendary` | `global` | LENDÁRIA! Esmaga o 1º colocado (-15% pts, mín. 100, teto 15% meta) + Gelo Ártico (atinge o 2º se você for o líder)! | Auto-seleciona `sorted[0]` (se autor for único líder, seleciona `sorted[1]`). Respeita `diplomatic_immunity`/`divineArmor`; `vip_bunker` protege pontos. Remove `min(target.score, round(targetScore*0.15), max(100, round(target.score*0.15)))` (fallback `+75 PTS` pro autor se alvo `<=0`) + aplica `ice = true`. | Bot joga imediatamente na `PREPARATION` (`95%`). |
| 57 | `legend_midas_touch` | **Mão de Midas** | ✋ | 0 | `legendary` | `self` | LENDÁRIA! Dá +30 PTS por carta normal na mão (60..150 PTS) e deixa 1 carta GRÁTIS (0 PTS) no Mercador! | Concede `clamp(normalHandCount * 30, 60, 150)` PTS imediatos (`matchPoint` apenas, sem `GAME_OVER`) + seta `player.midasFreeBuys += 1` (próxima compra no Mercador custa `0 PTS`, ignorando `hyper_inflation`, respeitando limite `5/5`). Jogável em `PREPARATION` ou `MERCHANT`. | Bot joga imediatamente (`100%`) na `PREPARATION` ou `MERCHANT` e escolhe a carta mais cara do `merchantStock` quando `midasFreeBuys > 0`. |
| 58 | `legend_clone_card` | **Clonagem** | 🧬 | 0 | `legendary` | `self` | LENDÁRIA! Duplica 1 carta normal da sua mão com cópia exata (nunca clona Lendária)! | Recebe `meta.sourceCardInstanceId` (de carta `!isLegendary` na mão; fallback: carta normal mais cara da mão, ou última normal jogada na rodada, ou compra `+2` normais do baralho). Cria nova instância e adiciona à mão (permite `6` normais temporárias se estava `5/5`). | Bot passa `sourceCardInstanceId` da carta normal de maior `cost` na mão e joga na `PREPARATION`. |
| 59 | `legend_rigged_judge` | **Juiz Comprado** | ⚖️ | 0 | `legendary` | `self` | LENDÁRIA! Se você errar a pergunta, o juiz anula a multa e transforma o erro em meio-acerto (50% base)! | `fx.riggedJudge = true`. Resolvido 100% no `REVEAL`: se `!isCorrect` e jogador ativo (`connected || isBot`), anula penalidades (inclusive Magnata), preserva `correctStreak`, zera `winStreak` e paga `50%` da base (`50 PTS` normal; `round((bossPool / max(1, correctPlayers.length + 1)) * 0.5)` no Chefe sem diluir acertadores), sem multiplicadores/bônus flat. | Bot joga em `PREPARATION` (`90%`, especialmente em Rodadas de Chefe ou `sudden_death`). |
| 60 | `legend_black_hole` | **Buraco Negro** | 🕳️ | 0 | `legendary` | `global` | LENDÁRIA! Suga 1 carta normal aleatória de cada rival não-imune (excedente acima de 5 vira +35 PTS)! | Para cada rival sem `diplomatic_immunity`, `divineArmor` nem `hand_lock` que possua carta `!isLegendary`: se tiver `decoy_card`, consome a isca em confete (`0` ganho); senão transfere 1 carta normal aleatória ao autor até `5` normais na mão (cada carta excedente vira `+35 PTS`). | Bot joga na `PREPARATION` (`90%`), priorizando quando tem `< 4` cartas na mão. |
| 61 | `legend_time_freeze` | **Tempo Congelado** | 🧊 | 0 | `legendary` | `self` | LENDÁRIA! Congela seu cronômetro nos primeiros 8s da pergunta (anula Pressão Extrema e garante velocidade máxima)! | `fx.timeFreeze = true`. Estende `effectiveQuestionTime` em `+8s` (teto `+12s` combinado com `extra_time`), anula `half_time` no jogador e calcula `effectiveElapsedMs = max(0, elapsedMs - 8000)` no servidor (inclusive para `speedBonus` e `high_roller`). | Bot joga em `PREPARATION` (`85%`). |
| 62 | `legend_private_show` | **Show Privado** | 🎤 | 0 | `legendary` | `global` | LENDÁRIA! Holofotes só em você: +75 PTS se acertar e 2x velocidade, enquanto rivais não-imunes ficam sem bônus de velocidade e streak! | `roundEffects.privateShowOwnerId = player.id`. Dono recebe `+75 PTS` flat se acertar, `2x speedBonus` e fica fora da enquete do `nerd_peek`; rivais sem `diplomatic_immunity`/`divineArmor` ficam na sombra (`speedBonus = 0` e `winStreak = 0` na rodada). | Bot joga imediatamente na `PREPARATION` (`90%`). |
| 63 | `legend_chaos_button` | **Botão Vermelho do Caos** | 🔴 | 0 | `legendary` | `global` | LENDÁRIA! Aperta o botão proibido e dispara 2 cartas de Caos Global distintas em sequência na sala! | Sorteia `2` efeitos distintos dentre as 9 cartas `chaos` normais (excluindo efeitos já ativos na rodada e sem recursão), aplicando ambos via `applyGlobalChaosCard()`. Se `time_bomb` sair, corta tempo apenas 1x (piso `7s`). | Bot joga na `PREPARATION` (`85%`, preferencialmente quando não é o líder isolado). |

---

### 4. Especificação Fechada do "Momento de Duelo" (Fora do Baralho)

#### 4.1 Remoção do Baralho (`cards.json` & `CardDeck.js`)
- As cartas `duel_evenodd`, `duel_tictactoe` e `casino_2or1` **são removidas definitivamente** de `server/data/cards.json` e não entram mais na mão inicial nem na loja do `MERCHANT`.
- O campo `roundEffects.pendingMiniGame` deixa de ser preenchido por cartas em `playCard()`, passando o fluxo dos Duelos a ser um **Momento Especial do Jogo** automático pós-`REVEAL` em `GameRoom.js` / `MiniGameEngine.js`.

#### 4.2 Gatilho, Cadência por Preset & Anti-Colisão
Ordem estrita de decisão após o timer de `8s` do `REVEAL` (`finishQuestionPhase`):
`1º GAME_OVER (Match Point vencido) > 2º MERCHANT > 3º LEGENDARY_EVENT > 4º MOMENTO_DUELO > 5º PREPARATION`

| Preset | Meta (`targetScore`) | `merchantInterval` | `bossInterval` | Evento Lendário | **Momento de Duelo (`initial` / `interval`)** | Rodadas Típicas sem Colisão |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`fast`** | `1000` | `2` | `4` | Desabilitado (`null`) | **Inicia Rodada `3` / a cada `3` rodadas** | `R3`, `R7`, `R11`… |
| **`standard`** | `2000` | `3` | `5` | Inicia `4` / a cada `4` | **Inicia Rodada `2` / a cada `3` rodadas** | `R2`, `R7`, `R11`… |
| **`marathon`** | `3500` | `4` | `6` | Inicia `5` / a cada `5` | **Inicia Rodada `2` / a cada `4` rodadas** | `R2`, `R7`, `R11`/`R13`… |

- **Regra Anti-Colisão Exata (`shouldTriggerDuelMoment`):**
  - Nunca dispara na mesma rodada em que ocorreu **Chefe** (`this.isBossRound === true`), **Mercador** (`round % merchantInterval === 0`) ou **Evento Lendário** (`shouldTriggerLegendaryEvent()`), nem quando a **próxima** rodada for Chefe (`(round + 1) % bossInterval === 0` em `standard`/`marathon`; em `fast`, permite `R3` mesmo antecedendo `R4` Boss porque `R4` acumula Boss+Merchant e `R2` já é Merchant).
  - Sempre que `round >= nextDuelMomentRound` coincidir com bloqueio acima, desloca `nextDuelMomentRound = round + 1` até a próxima janela livre (mantendo cadência fluida sem empilhar eventos no mesmo turno!).
  - Ao disparar na rodada `R`, agenda `nextDuelMomentRound = R + duelInterval`.
  - Exige mínimo de `2` jogadores ativos (`connected || isBot`).

#### 4.3 Pool de Minigames do Momento de Duelo
- **Salas com `3+` ativos:** sorteio uniforme com anti-repetição (`type !== this.lastDuelMomentType`) entre:
  - `odd_or_even` (✌️ **Ímpar ou Par** — 1v1 + Arquibancada)
  - `tic_tac_toe` (❌⭕ **Jogo da Velha Relâmpago** — 1v1, 5s/turno + Arquibancada)
  - `two_or_one` (🎲 **Mesa do 2 ou 1** — grupo todo)
- **Salas com `2` ativos:** alterna/sorteia 50/50 apenas entre `odd_or_even` e `tic_tac_toe` (nunca dispara `two_or_one` em 2 jogadores).

#### 4.4 Critério Justo e Anti-Snowball de Seleção dos 2 Duelistas (1v1)
Para `odd_or_even` e `tic_tac_toe`:
1. Cada jogador recebe contador `p.duelCount = 0` no início da partida (zerado em `resetToLobby` e `startVetoPhase`).
2. **Rodízio Obrigatório:** Filtra `ativos = players.filter(p => p.connected || p.isBot)`. Seleciona o **Candidato A** dentre os jogadores com menor `duelCount` (desempate aleatório, dando leve preferência a quem não está em `inDebt` se houver opção).
3. **Pareamento por Proximidade de Placar (Anti-Bullying):** Seleciona o **Candidato B** dentre `ativos.filter(p => p.id !== A.id)`: primeiro filtra os de menor `duelCount` disponível; entre eles, escolhe aquele com **menor diferença absoluta de pontuação `|A.score - B.score|`** (evitando jogar o líder isolado contra o lanterna em salas de 3–8 pessoas; desempate aleatório).
4. **Vantagem Anti-Snowball de Desafiante (`challengerId`):** Entre `A` e `B`, o jogador com **menor `score`** assume o papel de **`challengerId`** (define a aposta no `MINIGAME_BET`, escolhe Par/Ímpar no `odd_or_even` ou joga com `X` primeiro no `tic_tac_toe`). Se empatados em pontos, sorteio 50/50.
5. Incrementa `A.duelCount += 1` e `B.duelCount += 1`.

#### 4.5 Economia, Arquibancada, Bots & Match Point
- **Apostas nos Duelos 1v1 (`MINIGAME_BET`, `10s`):**
  - Teto de aposta: **`10%` do `targetScore`** (`100` Fast / `200` Standard / `350` Marathon), piso **`50 PTS`**.
  - Aposta efetiva: `Math.min(duelBet, challengerAvail, defenderAvail)` (sem fiado). Se `< 50`, ativa **Pote de Honra de `50 PTS` subsidiado pela Casa** pago apenas ao vencedor (`0` de perda ao perdedor).
  - Empate (*Deu Velha* no Jogo da Velha): devolve `100%` da aposta aos duelistas.
- **Arquibancada (`spectatorBets` nos Duelos 1v1):**
  - Espectadores ativos com `!inDebt && score >= 50` apostam `50 PTS` fixos em `challenger`, `defender`, ou `'draw'` (no `tic_tac_toe`).
  - Liquidação **soma zero (`pari-mutuel`)** com teto líquido de **`+100 PTS`** (se todos apostarem no mesmo vencedor sem perdedores, bônus simbólico da Casa de **`+25 PTS`**). No *Deu Velha*, quem apostou em `'draw'` recebe **`2.5x`** (`+75 PTS` líquidos).
- **Mesa do `two_or_one` (`MINIGAME_BET`, `10s` → `MINIGAME_PLAY`, `8s/5s/5s`):**
  - Entrada discreta `[0, 50, 100]` (`< 50` ou `inDebt` entra com `0`). Se `< 3` apostadores pagantes, toda a sala disputa um **Pote da Casa de `100 PTS`**. Teto de ganho líquido = **`20%` do `targetScore`** (`200`/`400`/`700`). Empate nas 3 tentativas devolve `100%` das apostas.
- **Comportamento em `BotManager.js`:** Preserva integralmente `scheduleMiniGameBets`, `scheduleMiniGamePlay` e `scheduleTttMove` (`75%` tático / `25%` erro humano). Como `challengerId`, o bot aposta `Math.min(maxBet, Math.max(50, Math.round(maxBet / 2)))`; como espectador com saldo `>= 50` e `!inDebt`, aposta na Arquibancada com `70%` de probabilidade.
- **Match Point Rigoroso:** `MINIGAME_REVEAL` **nunca** chama `finishGame()`; atingir `targetScore` durante o Momento de Duelo apenas marca `matchPoint: true`, exigindo sobreviver e fechar em `REVEAL` de uma rodada de Quiz.

---

### 5. Conferência 1-para-1 (63/63 IDs) & Alertas Técnicos para o Core

- **Conferência de Arte (`client/public/card-art/<id>.jpg`):** Todos os **63 IDs** (`18` Trapaça + `12` Conhecimento + `9` Defesa + `9` Caos Global + `15` Lendárias) batem **1-para-1** com os `.jpg` presentes no diretório.
- **Alertas Técnicos de Implementação para o Core (`GameRoom.js`, `MiniGameEngine.js`, `BotManager.js`, `CardArt.jsx`, `server/tests/game.test.js`):**
  1. **Testes Legados (`server/tests/game.test.js`):** A seção `9B` atualmente testa `duel_evenodd` e `duel_tictactoe` puxados de `deck.catalog`; deve ser atualizada para testar o novo **Momento de Duelo** automático (cadência, anti-colisão, seleção anti-snowball por `duelCount` + proximidade de placar, Arquibancada e Match Point).
  2. **Limpeza de Fallback em `CardArt.jsx`:** O mapa legado `duelArt` (`duel_evenodd`, `duel_tictactoe`, `casino_2or1`) pode ser removido de `CardArt.jsx` pois todas as 63 cartas usam `card-art/<id>.jpg`.
  3. **Timer Individual vs Timer da Sala (`extra_time` & `legend_time_freeze`):** Atualizar `startQuestionPhase()` e `finishQuestionIfEveryoneAnswered()` para estender o timer da sala até o máximo efetivo dos ativos não respondidos enquanto valida o tempo limite individual de quem não tem extensão.
  4. **Race Condition em `legend_director_remote`:** Usar `questionFetchSeq` em `prefetchQuestion()` para impedir que uma resposta assíncrona da IA (`AIQuestionService`) do tema anterior sobrescreva a pergunta do tema recém-trocado.
  5. **Anti-Leak em `nerd_peek` e `second_chance`:** Garantir que `nerd_peek` nunca leia `BotManager` antes do `submitAnswer` real e que `second_chance` só revele o erro da opção clicada no momento da 1ª resposta errada dentro de `QUESTION`.
  6. **Sincronização `i18n`:** O time de i18n deve adicionar os 44 novos IDs + atualizar descrições alteradas em `server/data/i18n/cards.json`, remover os 3 IDs de duelo do baralho de cartas e localizar as mensagens do novo Momento de Duelo em `ui.json`.

---

## 🎯🏆 ENTRADA #007 — ONDA 1: ESCADA DE 3 ATOS, RITMO & ORÇAMENTO, ANTI-FOCUS-FIRE, TORCIDA GRÁTIS E COPA DA NOITE

- **Status:** ✅ **IMPLEMENTADO & CALIBRADO EM CÓDIGO** (Sub-Ondas 1A + 1B do `PLANO_EVOLUCAO_JOGO.json` validadas em `GameRoom.js`, `CardDeck.js`, `MiniGameEngine.js`, `BotManager.js` e suítes `ladder`, `pace`, `focusfire`, `rematch`, `telemetry`)
- **Autor da Análise & Calibração:** Analista da Engine & Chefe de Balanceamento
- **Escopo:** Calibração econômica e de ritmo da **Onda 1** sem adicionar cartas, chefões ou minigames novos ao catálogo (`48` normais / `110` cópias + `15` lendárias = `63` cartas, `9` chefões).

---

### 📝 Registro de Decisões Calibradas Implementadas (Entrada #007)

#### 1. Escada Progressiva de 3 Atos & Pacotes (`deckMode: 'ladder' | 'classic_18' | 'chaos_total_63'`)
- **Padrão de Sala Nova (`ladder`):**
  - **Ato 1 — Aquecimento (`currentAct = 1`):** pool inicial restrito às **`18` cartas `tier_1_starter`** (`classic_core`). Na **Rodada 1**, cada jogador recebe **`3` cartas** iniciais (em vez de `5`), completando para **`5` cartas** normais automaticamente após o **1º `REVEAL`** (`_ladderHandCompleted`). **Eventos Lendários ficam bloqueados** enquanto `currentAct < 2`.
  - **Ato 2 — Nível de Caos 2 (`currentAct = 2`):** dispara no `checkActAdvance()` quando `round >= 4` **OU** `max(score) >= 0.35 * targetScore`. Injeta no `drawPile` (`CardDeck.expandPool()`) as **`23` cartas `tier_2_tactical`** cujo pacote esteja liberado (`tactile_sabotage` [`8`] / `corporate_finance` [`15`]) e habilita **`legendary_core` (`7` lendárias de alvo próprio)** nos Eventos Lendários.
  - **Ato 3 — Caos Total (`currentAct = 3`):** dispara quando `round >= 7` **OU** `max(score) >= 0.70 * targetScore` **OU** algum jogador atinge `matchPoint`. Injeta as **`7` cartas `tier_3_chaos_master`** (`chaos_total`) e habilita **`legendary_chaos` (`8` lendárias)**, completando todas as `63` cartas.
  - **Invariante de Progressão:** os Atos só avançam dentro da partida (nunca regridem) e retornam ao Ato `1` em `startRematch()` e `resetToLobby()`.
- **Modos Alternativos & Modo Festa:**
  - **`classic_18`:** pool fixo nas `18` cartas `tier_1_starter`, mão inicial de `5` cartas, sem escalonamento de Ato e lendárias limitadas a `legendary_core` (`7`).
  - **`chaos_total_63`:** comportamento clássico integral com todas as `48` normais (`110` cópias) + `15` lendárias abertas desde a Rodada `1`.
  - **`partyModeUnlockAll` (Modo Festa):** libera todos os pacotes da Escada (`isTierPackageUnlocked` retorna `true`) mantendo a curva dos 3 Atos sem alterar `qdc.hostProgress.v1`.
- **Desbloqueio Entre Partidas (`client/src/utils/hostProgress.js` + `server/data/cardTiers.json`):**
  - `starter_core` / `classic_core` (`18`) + `legendary_core` (`7`): sempre liberados.
  - `tactical_sabotage` / `tactile_sabotage` (`8`): `matchesCompleted >= 1`.
  - `corporate_chaos` / `corporate_finance` (`15`): `matchesCompleted >= 3 || bossesDefeatedCount >= 3`.
  - `full_chaos` / `chaos_total` (`7`) + `legendary_chaos` (`8`): `matchesCompleted >= 5 || cupsWon >= 1`.
  - Servidor valida e resolve aliases em `normalizeUnlockedPackages()` / `PACKAGE_ALIASES` (`GameRoom.js`).

#### 2. Orçamento de Interrupção (`<= 1` Segmento Paralelo por Rodada) & Escaleta
- **`stepRoundSegment()` / `resolveRoundSegment()` (`GameRoom.js`):** garante no máximo **1 segmento paralelo por rodada** entre Chefão, Evento Lendário, Momento de Duelo e Mercador, obedecendo à prioridade estrita:
  $$\text{boss} > \text{legendary} > \text{duel} > \text{merchant}$$
- **Adiamento Sem Perda (`pendingSegments`):** qualquer segmento que perder a disputa de prioridade na rodada `R` (inclusive em rodada de Chefão) é enfileirado uma única vez em `pendingSegments` e executado na próxima janela livre.
- **Previsão Determinística (`nextSegments`):** expõe `publicState.upcomingSegments` para as **próximas 3 rodadas** na Escaleta do Telão em 100% de sincronia com `resolveRoundSegment()`.

#### 3. Bônus de Sequência de Acertos (`correctStreak`) vs `hot_streak`
- **Curva Calibrada (`finishQuestionPhase` em `GameRoom.js`):** além do bônus de *1º mais rápido* (`winStreak`: `+20 / +40 / +60`), jogadores que acumulam **acertos consecutivos** (`player.correctStreak >= 3`, independente de serem o 1º mais rápido) recebem bônus flat pós-multiplicador:
  - `correctStreak = 3` → **`+10 PTS`**
  - `correctStreak = 4` → **`+20 PTS`**
  - `correctStreak >= 5` → **`+30 PTS`** *(teto máximo: `Math.min(30, (correctStreak - 2) * 10)`)*
- **Trava Anti-Empilhamento:** quando o jogador estiver com a carta **`hot_streak` (`Combo Quente`)** ativa na rodada (`fx.hotStreak === true`), o bônus flat de `correctStreak` é **desligado** naquela rodada para evitar dupla recompensa pela mesma mecânica de sequência.

#### 4. Trava Anti-Focus-Fire (`focusFireCap = 2`)
- **Proteção Contra Foco Excessivo (`GameRoom.playCard`):** configurado em `settings.focusFireCap` (padrão **`2`**, faixa `0..5`, onde `0` desliga a trava).
- **Regra:** durante cada `PREPARATION`, um mesmo jogador alvo pode receber no máximo **`2` cartas `targetType: 'single'`**. A 3ª tentativa retorna `{ error: 'targetSaturated' }` **antes** de remover a carta da mão do atacante.
- **Preservação da Caça ao Líder:** `incomingSingleCount` zera em toda `startPreparationPhase()`, **cartas `global`** (como `robin_hood`, `sudden_death`, `musical_chairs`) e a lendária **`legend_leader_meteor` NÃO sofrem bloqueio do cap**. `BotManager.pickTargetForCard()` filtra alvos saturados.

#### 5. Torcida Grátis para Endividados (`+30 PTS` no Duelo 1v1)
- **Problema Resolvido:** jogadores em *Nome Sujo* (`player.inDebt === true`) ficavam ociosos na Arquibancada de duelos 1v1 (`odd_or_even` e `tic_tac_toe`).
- **Calibração (`MiniGameEngine.placeBet` & `settleSpectatorBets`):**
  - Jogador em `inDebt` pode enviar **`1` palpite gratuito por duelo** com `{ pick, free: true }` (`isFreeCheer: true`, aceitando inclusive `'draw'` no Jogo da Velha).
  - **Vitória:** paga **`+30 PTS` fixos pela Casa** (podendo quitar `inDebt = false` caso o saldo volte a `>= 0`).
  - **Derrota:** perde **`0 PTS`** (nunca afunda mais quem já está negativo, nem inflaciona o placar acima do teto da Arquibancada paga).

#### 6. Ritmo: `prepTime = 3s` Sem Cartas Jogáveis, Pronto, Mercador, `MINIGAME_BET` & Pausa
- **Preparação Dinâmica (`startPreparationPhase`):** se **nenhum humano conectado** tiver carta jogável (`hasPlayableCardInPrep()`), o `prepTime` efetivo cai automaticamente para **`3s`** (em vez de `12s`/`15s`).
- **Botão Pronto (`player:ready` / `markReady`):** disponível exclusivamente para humanos conectados em `PREPARATION` e `MERCHANT` (bots nunca bloqueiam nem forçam `readySet`); quando todos marcam pronto, a fase encerra na hora.
- **Mercador (`checkMerchantAutoClose`):** se todo o estoque estiver `sold` e não houver giro do Tigrinho em andamento (`!hasPendingTigrinhoSpin()`), reduz o timer restante para **`2s`**.
- **Apostas 1v1 (`checkDuelBetAutoAdvance`):** em `odd_or_even` e `tic_tac_toe`, quando `duelBetLocked` e todos os espectadores humanos elegíveis apostaram (ou não há espectadores elegíveis), `MINIGAME_BET` avança imediatamente para `MINIGAME_PLAY`.
- **Pausar & Skip Completo:** `pause()` / `resume()` preservam o tempo restante (inclusive turno de `tic_tac_toe`) e bloqueiam ações competitivas (`{ error: 'paused' }`), enquanto `host:skipPhase` cobre todas as fases inclusive `REVEAL` e `tic_tac_toe`.

#### 7. Copa da Noite Melhor de 3 & Prêmios da Noite
- **Série (`room.series`):** ativada por padrão (`nightCup: true`, `bestOf: 3`), consagra o campeão com **`2` vitórias**.
- **Revanche Expressa (`startRematch` / `host:rematch`):** aceita em `GAME_OVER`, preserva os participantes ativos e bots (removendo fantasmas desconectados), mantém `series` e `seriesStats` (ou abre nova série zerada após o encerramento de uma série anterior) e permite `rematchSkipVeto` para voltar à ação em 1 clique. `resetToLobby()` encerra a série.
- **Prêmios da Noite (`computeNightAwards`):** algoritmo determinístico (desempate por `playerId`) que premia até 4 categorias acumuladas na série (`top_saboteur`, `speed_king`, `official_debtor`, `boss_survivor`), mantendo engajamento do grupo inteiro além do 1º lugar.

---

## ⚙️🤖 ENTRADA #008 — ONDA 4: HANDLERS + `limbo`, PRNG + `balance.json`, ARQUÉTIPOS DE BOTS, AJUDA AO LANTERNA, LIGAS & VETO RÁPIDO

- **Status:** ✅ **IMPLEMENTADO & VALIDADO EM CÓDIGO** (Sub-Ondas 4A, 4B e 4C de `docs/PLANO_EVOLUCAO_JOGO.json`)
- **Escopo:** Engenharia determinística, calibração externa, diferenciação de personalidade dos bots e retenção semanal mantendo o catálogo de **`63` cartas / `9` chefões**.

### 📝 Decisões Calibradas Implementadas (Entrada #008)
1. **Catálogo de Constantes Externo (`server/data/balance.json`):** centraliza `presets`, `prepTime`, `merchant`, `tigrinho` (`rtp = 0.88`, multiplicador `1.5x–8.0x`), `focusFireCap`, `actThresholds`, `streakBonus`, `veto`, `underdog`, `botArchetypes`, `adaptiveDifficulty` e `leagues`. Os custos por carta permanecem em `cards.json`.
2. **Zona `limbo` & Handlers Declarativos (`server/game/cards/handlers.js` + `CardDeck.js`):** todas as `63` cartas passaram para mapa declarativo `{ [cardId]: (ctx) => void }` com `moveToLimbo(card)` antes da execução e `releaseFromLimbo(card)` em `try/finally`, impedindo que reciclagens no meio de um efeito (ex.: `legend_chaos_button` ou compra) puxem a própria carta em execução (`10.000` jogadas verificadas sem perda ou duplicata de `instanceId`).
3. **PRNG Determinístico (`server/game/rng.js`):** Mulberry32 com seed recriado a cada `startVetoPhase()`, nunca exposto em `getPublicState().settings` e registrado apenas em telemetria (`match_started`). `Math.random` em `server/game/` fica restrito apenas à geração de código de sala em `RoomManager.js`.
4. **Bots com 4 Arquétipos sem `safeCap`:**
   - `caotico` (`accuracy 0.50`, `cardPlayProb 0.85`, `tigrinhoProb 0.50`, `duelBias +0.10`) — agressivo em sabotagens/caos.
   - `cranio` (`accuracy 0.75`, `cardPlayProb 0.40`, `tigrinhoProb 0.10`, `duelBias -0.10`, `prefersBuffs`) — conservador focado em buffs/oráculos.
   - `apostador` (`accuracy 0.60`, `cardPlayProb 0.50`, `tigrinhoProb 0.80`, `duelBias +0.30`) — gira Tigrinho alto e aposta forte em duelos.
   - `defensor` (`accuracy 0.65`, `cardPlayProb 0.50`, `tigrinhoProb 0.20`, `duelBias -0.10`, `prefersDefense`) — prioriza escudos/espelhos/bunker.
   - Remoção de `safeCap`: sob `4` sabotagens empilhadas, o tempo acumulado pode ultrapassar `getEffectiveQuestionTime(fx)` e gerar timeout real (`>= 30%`). Simulação de `200` partidas confirmou taxa de vitória de bots entre `20%` e `50%`.
5. **Ajuda ao Lanterna (`settings.underdogAssist`, padrão `true`):** jogadores com `missStreak >= 2` ou pontuação `< 40%` do líder (quando líder `> 0`) recebem **`-25%` no Mercador** (abaixo de Vale-Desconto `50%` e Midas `0`, sem empilhar) e **1 carta grátis** no início da `PREPARATION` (`round >= 2`) se estiverem sem mão.
6. **Ligas Semanais & Dificuldade Adaptativa (`server/storage.js` + `QuestionBank.js`):** ligas locais de até `20` mesas pareadas por faixa de partidas semanais na segunda-feira `00:00 UTC` (Top 5 sobem / Bottom 5 descem entre `bronze..diamond`), zero ranking global e zero PII; `QuestionBank.getDifficultyRangeForRound()` desloca `±1` estrela conforme acerto recente nas últimas `5` rodadas (`>= 80%` sobe, `<= 35%` desce), limitado ao intervalo do preset (`fast [1..4]`, `standard [1..5]`, `marathon [2..5]`).
7. **Veto Rápido (`settings.vetoPoolSize`, padrão `8`):** reduz a grade inicial para `8` temas sorteados via PRNG (`0` pula direto para `PREPARATION`), acompanhado de `FirstTimeTip` não-bloqueante (`qdc.seenTips.v1`).



