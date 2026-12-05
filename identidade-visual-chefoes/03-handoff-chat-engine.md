# ⚙️ Handoff para o Chat `engine` — Estado Visual & Clima dos 9 Chefões

> **Como usar:** Copie o bloco abaixo e cole no chat **`engine`** (ou mencione `@identidade-visual-chefoes/03-handoff-chat-engine.md` lá) quando quiser conectar os estados visuais dos Chefões na lógica da sala.

---

```text
Seguindo a documentação em `identidade-visual-chefoes/`, adicione o suporte de estado visual dos Chefões no servidor (`GameRoom.js` / `bosses.json`) e no payload enviado ao cliente (`publicState`):

### 1. Campo `bossMood` na Rodada do Chefe
Quando `publicState.activeBoss` estiver ativo, incluir `bossMood` com 3 estados possíveis:
- `'ameaca'` — Padrão durante entrada/leitura e pergunta.
- `'poder'` — Dispara brevemente quando o poder do chefe é aplicado na sala (ex: congelar todos, aplicar lag, trocar idioma) E também no `REVEAL` se **ninguém** acertou a pergunta (vitória do chefe).
- `'derrotado'` — No `REVEAL`, quando **1 ou mais jogadores** acertaram a pergunta do chefe.

### 2. Metadados Visuais em `server/data/bosses.json` (Opcional / Retrocompatível)
Cada chefe pode expor um `theme` leve para o `HostView` / `PlayerView` estilizar o palco dinamicamente:
- `inflation_dragon`: `{ accent: '#DC2626', secondary: '#FACC15', fx: 'bills_fire' }`
- `deadline_octopus`: `{ accent: '#6B21A8', secondary: '#EF4444', fx: 'clocks_tentacles' }`
- `wifi_hydra`: `{ accent: '#06B6D4', secondary: '#EC4899', fx: 'glitch_static' }`
- `yeti_freeze`: `{ accent: '#38BDF8', secondary: '#F0F9FF', fx: 'blizzard' }`
- `tax_lion`: `{ accent: '#F59E0B', secondary: '#B91C1C', fx: 'receipts_stamp' }`
- `chaos_joker`: `{ accent: '#9333EA', secondary: '#A3E635', fx: 'card_vortex' }`
- `sudden_judge`: `{ accent: '#1E3A8A', secondary: '#FACC15', fx: 'court_gavel' }`
- `casino_tycoon`: `{ accent: '#991B1B', secondary: '#FDE047', fx: 'casino_chips' }`
- `purple_owl`: `{ accent: '#7C3AED', secondary: '#F97316', fx: 'foreign_runes' }`

### 3. Contrato de Assets no Frontend
- Caminho padrão: `client/public/assets/bosses/{bossId}/{bossMood}.png` (`ameaca.png`, `poder.png`, `derrotado.png`).
- Fallback limpo: se `poder.png` ou `derrotado.png` não existirem ainda, usar `ameaca.png` (ou o emoji atual) com animação CSS correspondente ao `bossMood`.
- Manter 100% compatível com os testes existentes em `server/tests/game.test.js` e adicionar testes cobrindo `bossMood` (`ameaca` → `poder` → `derrotado` / vitória do chefe).
```
