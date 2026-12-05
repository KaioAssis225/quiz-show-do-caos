# 🎬 Coreografia 2.5D da Rodada do Chefe

Como a **Rodada do Chefe** se desenrola visualmente no Telão (`HostView`) e no Celular (`PlayerView`) para parecer um **evento especial de TV** — não apenas uma pergunta com fundo vermelho.

---

## 1. Os 4 Atos da Invasão

### Ato 1 — Alerta de Invasão (`0.0s → 0.8s`)
- As luzes azuis normais do estúdio **apagam de golpe** (`brightness(0.35)`).
- Giroflex/holofotes na cor do chefe começam a varrer o palco em diagonal.
- A câmera do Telão aplica um leve **Dutch Tilt** (`rotate(-1.5deg)`) + vibração de graves (*rumble*).
- No celular dos jogadores, a borda pulsa com alerta de perigo (`🚨 CHEFE NA ÁREA!`).

### Ato 2 — Cut-In Explosivo (`0.8s → 2.4s`)
- Uma faixa diagonal rasga o Telão estilo **Persona 5 / Game Show Japonês** com *speedlines* correndo atrás.
- O **Mega-Standee do Chefe** entra deslizando com *overshoot* elástico + *hit-stop* de `80ms`.
- Aparece o **Nome do Chefe** em *telop* gigante + o **Cartão do Poder Especial** (`powerName` + `powerDesc`) carimbando com `stampSlam`.

### Ato 3 — Domínio do Palco (Durante `QUESTION_READING` e `QUESTION`)
- O Chefe sobe para a posição de destaque atrás/acima do painel da pergunta, com sua **silhueta quebrando o topo do card** (*frame-break*).
- O fundo do estúdio adota o **clima exclusivo do chefe** (nevasca pro Yeti, glitch pra Hidra, moedas/boletos pro Dragão, etc.).
- No momento em que o poder ativa (ex: congelar todos, trocar idioma, cortar tempo), o chefe troca brevemente para o estado **`poder`** com flash + *screen shake*.

### Ato 4 — Desfecho no `REVEAL`
- **Jogadores venceram o chefe** (1+ jogadores acertaram):
  - O Chefe troca para o estado **`derrotado`** (tomba de lado com efeito elástico, fumaça cartoon e carimbo `"CHEFE DERROTADO!"` ou `"SOBREVIVERAM!"`).
  - O Pote dourado explode em moedas voando até os acertadores.
- **Chefe massacrou a sala** (ninguém acertou):
  - O Chefe cresce `1.12x` no centro em estado **`poder`**, rindo com flash dramático e carimbo `"MASSACRE DO CHEFE!"`.

---

## 2. Anatomia do Palco na Rodada do Chefe

```text
╔══════════════════════════════════════════════════════╗
║   ⚡ [CLIMA / PARTÍCULAS DO CHEFE NO FUNDO] ⚡       ║
║                  ╭───────────────╮                   ║
║                  │  MEGA-STANDEE │ ← 2.5x escala     ║
║                  │   DO CHEFÃO   │   (frame-break!)  ║
║             ╔════╧═══════════════╧════╗              ║
║             ║  PODER: [NOME DO PODER] ║              ║
║             ║   [PERGUNTA DO CHEFE]   ║              ║
║             ╚═════════════════════════╝              ║
║    [Pódio 1]   [Pódio 2]   [Pódio 3]   [Pódio 4]     ║
║     (suando / alerta!)                               ║
╚══════════════════════════════════════════════════════╝
```

---

## 3. Estrutura de Assets Esperada no Frontend

```text
client/public/assets/bosses/{bossId}/
  ├── ameaca.png      # Pose principal intimidadora (Cut-In e Pergunta)
  ├── poder.png       # Pose disparando o poder especial / Vitória do Chefe
  └── derrotado.png   # Pose derrotado/indignado no Reveal
```

*(Para o MVP, apenas `ameaca.png` já transforma completamente o Telão; `poder.png` e `derrotado.png` entram como evolução 2.5D com fallback via filtro CSS + animação.)*
