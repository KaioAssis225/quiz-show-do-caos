# ⚙️ Handoff para o Chat `engine` — Elenco Unificado + Sistema de 5 Estados de Humor

> **Como usar:** Copie o bloco abaixo e cole no chat **`engine`** (ou mencione `@identidade-visual-personagens/03-handoff-chat-engine.md` lá).

---

```text
Preciso que você implemente duas mecânicas no servidor e no estado enviado para o cliente (HostView e PlayerView), seguindo a documentação em `identidade-visual-personagens/`:

### 1. Elenco Unificado de Personagens (Jogáveis + Bots)
- Unifique o catálogo de personagens para que TODOS os personagens possam ser escolhidos por jogadores humanos E também sorteados como Bots (sem repetir personagens já escolhidos na mesma sala, com fallback só se lotar o elenco).
- Lista inicial do elenco (ver detalhes em `identidade-visual-personagens/02-elenco-personagens.md`):
  1. `craque_filho` — Craque Filho
  2. `betao` — Betão
  3. `lulu` — Lulu
  4. `serginho_caridoso` — Serginho Caridoso
  5. `xuxu` — Xuxu
  6. `menina_sandalia` — Menina da Sandália
  7. `gravida_itu` — Grávida de Itu
  8. `mana_aria` — Mana Aria
  9. `sorrisao` — Sorrisão
  10. `cachorro_orelha` — Cachorro Orelha
  11. `davi_britto` — Davi Britto
  12. `chorao` — Chorão *(verificar se vamos manter ou trocar pela duplicidade com Sorrisão)*
  13. `supla` — Supla

### 2. Mecânica de 5 Estados de Humor (`mood`) por Jogador/Bot
Cada jogador (humano ou bot) deve manter um campo `mood` no estado do servidor, sincronizado em `publicState.players` e `privateState`:
- Valores possíveis: `'neutro' | 'feliz' | 'triste' | 'maldoso' | 'implacavel'`
- Estado inicial: `'neutro'`

#### Gatilhos e Contadores (Server-side em `GameRoom.js` / `BotManager.js`):
Manter por jogador:
- `streak` (acertos consecutivos)
- `targetCardsRecent` ou histórico das últimas 3 rodadas de cartas de alvo (`targetType === 'single'`) jogadas pelo jogador
- `lastRoundOutcome` (`'correct' | 'wrong' | null`)
- `sabotagedThisRound` (boolean)

Regras de cálculo do `mood` (por ordem de prioridade):
1. `implacavel`:
   - `streak >= 3`, OU acertou uma Rodada do Chefe mantendo o 1º lugar.
   - Cai de `implacavel` imediatamente se errar a pergunta.
2. `maldoso`:
   - Ativa quando o jogador **usa muitas cartas de alvo (`targetType === 'single'`) nos rivais**:
     - Se jogou `>= 2` cartas de alvo nas últimas 3 rodadas, OU se acabou de jogar uma carta de alvo na fase `PREPARATION` (pico de maldade imediato durante `PREPARATION` e `QUESTION`).
   - Se errar a pergunta no `REVEAL`, pode cair para `triste` naquele reveal, mas volta a `maldoso` se continuar focando rivais.
3. `triste`:
   - Errou a pergunta no `REVEAL`, OU sofreu sabotagem pesada/perda grande de pontos na rodada.
4. `feliz`:
   - Acertou a pergunta no `REVEAL`, OU defendeu/refletiu uma sabotagem com sucesso.
5. `neutro`:
   - Lobby, início da partida, ou quando nenhum dos estados acima está ativo.

### 3. Contrato para o Frontend (Preparado para os Assets 2.5D)
- Enviar `characterId` e `mood` (e opcionalmente `moodReason` / `maliceCount` / `streak`) para cada player em `publicState.players` e no `privateState`.
- Manter compatibilidade visual enquanto os PNGs finais (`client/public/assets/characters/{characterId}/{mood}.png`) ainda não existem (fallback limpo com emoji/cor + badge/aura de humor).
- Criar testes unitários em `server/tests/` validando as transições dos 5 estados (especialmente `maldoso` ao jogar cartas de target repetidamente e `implacavel` com streak >= 3).
```
