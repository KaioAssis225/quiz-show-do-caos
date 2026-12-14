# 🎪 QUIZ DO CAOS!
### Show do Milhão × Game Show Japonês × Munchkin

Party Game multiplayer em tempo real (2 a 8 jogadores + Bots de Memes Brasileiros) jogável na **TV/PC (Telão do Host)** e no **Celular ou PC (Controles individuais)** — incluindo **Modo Host + Jogador na mesma aba** e suporte completo a **11 idiomas** (com **RTL automático para Árabe**).

## Novidades da mesa

- **Experimentar agora** abre um treino de três perguntas com dois bots. A primeira carta é Tinta de Lula. O treino é temporário, sem ranking ou telemetria, e recomeça se a conexão cair.
- **Primeira carta** garantida de sabotagem para cada participante em qualquer baralho, inclusive na revanche. O servidor reserva essas cartas antes de completar as mãos.
- **Sala** permite nomear o programa, escolher um pacote temático, convidar por WhatsApp e ocultar código, QR e link no telão com o modo streamer. A opção é visual e mantém o acesso de quem já tem o convite.
- **Retrospectiva** mostra destaques da partida, salva um PNG e permite compartilhar o resultado. Desafios de revanche aparecem no telão. O anfitrião inicia a próxima partida com a mesa inteira.

---

## 🚀 Como Rodar Agora

```bash
# 1. Instalar dependências (raiz, servidor e cliente)
npm run install:all

# 2. Iniciar servidor (3001) + frontend (5173) simultaneamente
npm run dev
```

- **Telão do Host (TV/PC):** `http://localhost:5173/?mode=host` *(você pode clicar em **"+ ME COLOCAR NA PARTIDA"** para jogar na mesma tela!)*
- **Entrar como Jogador (PC ou Celular):** `http://localhost:5173` *(ou escaneie o QR Code na tela do Host pelo celular na mesma rede Wi-Fi)*.

### Testes, Build & Pipeline de Assets
```bash
npm test                        # 22 suítes (game, characters, room-recovery, cards63, i18n, telemetry, rematch, pace, ladder, focusfire, assets, a11y-css, wave2-backend, wave2-visual, audio-v2, card-handlers-property, determinism, bots, leagues, debug-and-onboarding, docs-sync)
npm run build                   # Build de produção do frontend React/Vite em client/dist/
node tools/optimize-assets.mjs  # Otimiza sprites/cartas/chefões para WebP, registra áudios (e transcodifica se ffmpeg estiver no PATH) e regenera asset-manifest.json
node tools/check-dist-size.mjs  # Valida client/dist não-áudio < 12 MB e zero import.meta.glob eager
```

> **Telemetria anônima (opt-out):** por padrão o servidor registra 7 eventos anônimos de funil em `server/telemetry/events-YYYY-MM-DD.jsonl` (sem nomes, sem código da sala e sem IP). Para desativar em produção, defina `TELEMETRY=off` antes de `npm start`.

### Deploy Único (Produção)
Depois de `npm run build`, execute `npm start` e abra `http://localhost:3001`. O mesmo processo Express/Node serve os estáticos de `client/dist/`, as rotas `/api/*` e o Socket.IO.

Em hospedagem pública, configure `PUBLIC_ORIGIN` com a URL HTTPS do jogo e encaminhe HTTP + WebSocket upgrades para o servidor Node. No PowerShell:

```powershell
$env:PUBLIC_ORIGIN = 'https://quiz.exemplo.com'
npm start
```

Quando `PUBLIC_ORIGIN` está definido, o QR Code usa a origem configurada; sem ele, usa o IP local da rede automaticamente.

---

## ✨ Principais Destaques Implementados
- **63 Cartas Oficiais (48 Normais / 110 Cópias + 15 Lendárias) & Escada Progressiva:** baralho completo (18 Sabotagem, 12 Conhecimento/Buff, 9 Defesa, 9 Caos Global) + **15 Lendárias exclusivas** (`6/5` Soulbound) catalogadas em `server/data/cardTiers.json`. No Lobby você escolhe entre **Escada Progressiva (`ladder`, padrão)** — que começa com duas cartas no Rápido e uma no Padrão e na Maratona e libera novos pacotes nos Atos 2 e 3 e entre partidas —, **Clássico (`classic_18`)** ou **Caos Total (`chaos_total_63`)**, além do toggle **Modo Festa**.
- **Copa da Noite (Melhor de 3), Revanche em 1 Clique & Prêmios:** no `GAME_OVER`, o Host pode disparar revanche imediata sem voltar ao Lobby (`host:rematch`), acumulando placar na **Copa da Noite** (`series`, Melhor de 3), exibindo os **7 Prêmios da Noite** (incluindo Prêmios de Auditório) e oferecendo ao convidado o CTA **"Seja o Host da próxima!"** no celular.
- **Ritmo Ágil, Botão Pronto, Pausar & Escaleta:** **Botão Pronto (`player:ready`)** para humanos em `PREPARATION` e `MERCHANT`, redução automática de `prepTime` para `3s` sem cartas jogáveis, **Pausar/Retomar (`host:pause` / `host:resume`)**, `host:skipPhase` em todas as fases (incluindo `REVEAL` e `tic_tac_toe`), **Barras de Corrida (`RaceBar`)** + **Escaleta (`upcomingSegments`)** com orçamento de no máximo **1 segmento paralelo por rodada**, bônus de `correctStreak` (`+10/+20/+30`) e trava anti-focus-fire (`focusFireCap = 2`) + **Torcida Grátis (`+30 PTS`)** para endividados.
- **Elenco Unificado de 12 Personagens & 5 Humores:** artes 2.5D dinâmicas (`neutro`, `feliz`, `triste`, `maldoso`, `implacavel`) servidas em `client/public/assets/characters/<id>/<mood>.webp`, com auras por `data-mood` integradas à barra de cadastro, placar, revelação, duelo e pódio.
- **Onda 2 — Palco 2.5D, Game-Feel & Acessibilidade Completa:** Design System unificado (`--studio-*` / `--caos-*` e 9 modos `data-lighting`), `StudioStage` em 6 camadas, `CardArt` `5:7` full-bleed com `.foil` + `CardBack` (`#0B1033`), `CardCutIn` FIFO, `REVEAL` em 3 tempos (*suspense → camera punch/shake → odometer*), `BossRoundBanner` Mega-Chefão com **9 climas** (`bossVisuals.js`), pódio físico **2-1-3** (`orderPodium`), Tigrinho daltônico-safe (hachuras + `✓`/`✕`), atalhos `1–4` / `Espaço` / `Enter`, toggle **Reduzir efeitos** (`qdc.reduceFx`) e piso tipográfico `>= 12px` no celular (`0` `text-[9px]`/`text-[10px]`, `0` `.emoji` de jogador).
- **Onda 3 — Audio Engine v2, Plateia Real & Dublagem Lazy:** grafo Web Audio (`audioMixerMath.js` + `soundEngine.js`) com **5 buses** (`master`, `bgm`, `sfx`, `crowd`, `voice`), compressor e *ducking* `-9 dB` + lowpass, **5 sons reais de plateia** (`plateia-real/` com cooldown `2s`), BGM adaptativa nas **11 fases** (aceleração nos últimos `5s` e silêncio em `blind_clock`), separação Dual-Screen **`tv` / `phone` / `remote`** (`AudioMixerPopover.jsx` com 5 sliders, Som Tátil e Modo Remoto Discord), micro-SFX táteis no celular e `voiceHost.js` v2 conectando em lazy load os **9 chefões**, **12 personagens** e sistema de **legendas no Telão** (`qdc.subtitles`). Transcodificação Opus 48k (`ffmpeg`) e geração adicional de falas (`GEMINI_API_KEY`) ficam prontas via `tools/optimize-assets.mjs` e `identidade-auditiva-projeto/gerar-dublagem-gemini.mjs`.
- **Onda 4 — Motor Declarativo, PRNG Determinístico, Arquétipos de Bots, Ligas Semanais & Onboarding:** todos os **63 handlers declarativos** isolados em `server/game/cards/handlers.js` com zona `limbo` antes do descarte (`CardDeck.js`), PRNG Mulberry32 com seed por partida (`server/game/rng.js`, `Math.random` em `server/game/` restrito a `RoomManager.js`) + constantes centralizadas em `server/data/balance.json`, **4 arquétipos de bots** (`Caótico`, `Crânio`, `Apostador`, `Defensor`) sem `safeCap` artificial + **Ajuda ao Lanterna** (`-25%` no Mercador + 1 carta grátis sem mão), **Temporada da Mesa & Ligas Semanais** (`node:sqlite` + fallback JSON em `server/storage.js`) pareadas por engajamento (`<= 20` mesas) + **dificuldade adaptativa**, **Veto rápido** (`vetoPoolSize = 8`) + dicas de primeira vez (`qdc.seenTips.v1` + `docs/PLAYTEST_PROTOCOLO.md`), e **Dev Debug Drawer** exclusivo de `import.meta.env.DEV` + `DEBUG=1` (ausente do build de produção).
- **11 Idiomas de Ponta a Ponta (`pt`, `en`, `es`, `ru`, `ja`, `ko`, `zh`, `fr`, `de`, `tr`, `ar`):** **841 chaves de UI**, 63 cartas, 20 temas e **4.657 perguntas base × 11 idiomas (51.227 perguntas localizadas)** + leitura por voz no `speechLang` da sala, layout **RTL** para Árabe, **Modo Espelho** adaptativo para escritas não-latinas e modo opcional com **IA (Gemini)**.
- **Pipeline WebP & Telemetria Opt-Out:** `tools/optimize-assets.mjs` converte personagens, cartas e chefões em **150 WebPs** indexados em `asset-manifest.json` (151 entradas), mantendo o payload não-áudio de `client/dist/` abaixo de **12 MB** (validado por `tools/check-dist-size.mjs`) e `prefers-reduced-motion` + `safe-area-inset` para acessibilidade móvel.

---

## 📚 Documentação Oficial do Projeto

| Documento | Descrição |
| :--- | :--- |
| 📘 **[Documentação Mestre do Projeto](./docs/DOCUMENTACAO_PROJETO.md)** | **Comece aqui!** Arquitetura, máquina de estados (11 fases), Modos de Baralho/Escada, Copa da Noite, Ritmo/Pausar, Anti-Focus-Fire, Onda 2 (Visual 2.5D & A11y), Onda 3 (Audio Engine v2 & Dublagem), Onda 4 (Motor Declarativo, RNG, Bots, Ligas & Onboarding), Pipeline WebP, Telemetria, i18n, deploy e testes. |
| ⚖️ **[Central do Chefe de Balanceamento](./docs/CHEFE_DE_BALANCEAMENTO.md)** | Radiografia econômica e decisões calibradas (Entradas #001 a #008). |
| 🧪 **[Protocolo de Playtest Silencioso](./docs/PLAYTEST_PROTOCOLO.md)** | Roteiro de validação sem spoilers com 3–4 novatos (`Lobby -> R1 >= 90%`, `Veto < 15s`). |
| 🎬 **[Bíblia Visual do Projeto](./identidade-visual-projeto/README.md)** | Estúdio 2.5D, paleta, iluminação narrativa, HUD e câmera/motion. |
| 🎴 **[Bíblia Visual das Cartas](./identidade-visual-cartas/README.md)** | Direção de arte 2.5D das 5 famílias e catálogo visual completo das 63 cartas. |
| 🎭 **[Bíblia Visual dos Personagens](./identidade-visual-personagens/README.md)** | Standees 2.5D, elenco unificado de 12 personagens e sistema de 5 humores. |
| 👑 **[Bíblia Visual dos Chefões](./identidade-visual-chefoes/README.md)** | Invasão de palco 2.5D em grade 2×2 e fichas dos 9 chefões. |
| 🎧 **[Bíblia Auditiva do Projeto](./identidade-auditiva-projeto/README.md)** | Mixagem dual-screen, BGM adaptativa, narrador, plateia e assets de áudio. |
| 🌍 **[Fontes da Base de Perguntas](./server/data/SOURCES.md)** | Procedência e validação das 4.657 perguntas base. |
