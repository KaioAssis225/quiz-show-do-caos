# 🔤 03 — Tipografia, Telops, Botões & HUD 2.5D

A interface do **Quiz do Caos!** tem dois modos de falar com o jogador: **gritar com humor e impacto** (títulos, alertas e viradas) e **ser cristalina sob pressão** (perguntas, alternativas e números).

---

## 1. Hierarquia Tipográfica

| Nível | Função | Estilo Visual | Regra de Uso |
| :--- | :--- | :--- | :--- |
| **Display / Telop** | Logo, títulos de fase, alertas, selos | Ultra-Bold (`900`), caixa alta, leve inclinação (`-2°` a `-3°`), **contorno preto grosso + sombra sólida** | Máximo 1 por tela para não competir com a leitura |
| **Pergunta (Telão)** | Enunciado principal da rodada | Bold (`700–800`), caixa mista, entrelinha confortável (`1.25`), branco puro sobre fundo escuro | **Zero inclinação**, zero ruído atrás — legível a 3 metros |
| **Alternativas** | Botões A / B / C / D | Extra-Bold (`800`), letra-índice (`A`, `B`, `C`, `D`) num selo geométrico destacado à esquerda | Contraste alto; texto nunca encosta na borda chanfrada |
| **Placar & Timer** | Pontuação, cronômetro, rodada | `font-variant-numeric: tabular-nums`, peso `900`, leve brilho neon | Números **nunca pulam de largura** enquanto contam |
| **Micro-Labels** | Status, badges, dicas | Caixa alta, `letter-spacing` aberto (`0.08em`), peso `800` | Sempre dentro de pílulas ou placas bem delimitadas |

---

## 2. Anatomia dos Componentes Físicos 2.5D

### A. Botão de Alternativa (O "Botão de Auditório")
Um botão que dá vontade física de apertar:
- **Repouso:** Gradiente azul-elétrico vertical, borda superior iluminada (`2–3px`), **espessura sólida de `5px` embaixo** (`#172554`) + sombra difusa.
- **Hover (PC):** Sobe `2px`, aumenta brilho (`brightness(1.12)`) e desliza um reflexo diagonal suave.
- **Pressionado (`active`):** Afunda `4px` (a espessura inferior encolhe de `5px` pra `1px`), dando sensação mecânica real.
- **Travado (respondido):** Borda acende em ouro/ciano pulsante indicando "voto confirmado".
- **Revelação:**
  - *Erradas:* perdem brilho (`opacity: 0.38`, `saturate(0.4)`) e **recuam em escala (`0.96`)** como luzes desligadas.
  - *Correta:* **salta pra frente (`scale(1.04)`)**, acende em verde-esmeralda/ouro (`#10B981` + `#FDE047`) com pulso de luz atrás.

### B. Cronômetro Reativo
Não é um número parado — é o **termômetro visual da tensão**:
- **100% → 50%:** Ciano/azul estável com anel de progresso limpo.
- **50% → 25%:** Transita para âmbar/laranja (`#F59E0B`), brilho intensifica.
- **Últimos 5 segundos:** Vermelho carmesim (`#DC2626`), pulso rítmico de escala (`1.0 → 1.12`) a cada segundo + halo vermelho sincronizado com a vinheta das bordas da tela.

### C. Placar Vivo (*Odometer & Movimento*)
- **Contagem rolante:** Quando a pontuação muda, os números sobem/descem em animação rápida (`500ms`) em vez de trocar de golpe.
- **Movimento de Posição:** No `REVEAL`, as barras/bancadas deslizam fisicamente para a nova ordem do ranking:
  - Quem **subiu** ganha rastro dourado breve e seta verde pra cima.
  - Quem **desceu** dá um micro-recuo discreto.
  - O **1º lugar** mantém um detalhe dourado sutil e brilho constante no topo da bancada.

### D. Telops & Carimbos (*Stamp Slam*)
- **Telop Diagonal:** Faixa inclinada (`-3°`) que entra deslizando em alta velocidade com linhas de ação (*speedlines*) para anunciar viradas de fase ou eventos especiais.
- **Carimbo Físico:** Selos de estado (ex.: `VETADO`, `ESGOTADO`, `3X PONTOS!`) entram de `scale(2.6) rotate(-22deg)` e "batem" na superfície (`scale(1) rotate(-10deg)`) gerando um micro-tremor (`180ms`) no painel onde pousam.
