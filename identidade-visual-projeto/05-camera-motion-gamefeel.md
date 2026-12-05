# 🎥 05 — Câmera Viva, Motion, Game Feel & Performance Web

O que separa uma interface "parada" de um jogo com **alma** é o **movimento intencional**: nada aparece ou some sem física, e cada impacto tem peso.

---

## 1. Linguagem de Movimento (Curvas & Ritmo)

Nunca use `linear` para objetos físicos do palco. Trabalhe com 3 assinaturas de tempo:

| Tipo de Ação | Duração | Curva Sugerida | Sensação |
| :--- | :---: | :--- | :--- |
| **Micro-interação** (hover, clique de botão) | `90–140ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Resposta instantânea e mecânica |
| **Entrada de Painel / Telão** (descida com mola) | `320–480ms` | *Spring* leve (`overshoot` de 3–5%) | Objeto físico pesado travando no trilho |
| **Mudança de Luz / Atmosfera** | `450–700ms` | `ease-in-out` | Transição cinematográfica de estúdio |
| **Carimbo / Impacto** (*Stamp Slam*) | `260–360ms` | Rápido na descida + *bounce* curto | Batida seca com peso |

---

## 2. Movimentos de Câmera de Estúdio

Aplicados no container principal do palco no Telão (`transform` acelerado por GPU):
- **Breathing (Menu / Lobby):** Oscilação quase imperceptível (`scale: 1.000 ↔ 1.008`, `translateY: ±2px` em loop lento de `6s`).
- **Push-In (Leitura da Pergunta):** Zoom lento contínuo (`1.00 → 1.03` em `4s`) aumentando o foco.
- **Dutch Tilt (Alerta Máximo):** Inclinação dramática suave (`rotate(-1.5deg)` + `scale(1.03)` para não vazar borda).
- **Camera Punch (Revelação / Impacto):** Zoom rápido (`1.00 → 1.025 → 1.00` em `220ms`) acompanhando momentos de explosão visual.

---

## 3. Regras de *Game Feel* (Juice Calibrado)

- **Antecipação (`50–70ms`):** Antes de um painel disparar ou um elemento saltar, ele dá uma micro-contração na direção oposta.
- **Hit-Stop (`50–80ms`):** Uma pausa congelada minúscula no exato instante de um impacto forte (carimbo, acerto decisivo, virada) multiplica a sensação de peso.
- **Screen Shake em 3 Níveis:**
  - *Leve* (`±2px`, `160ms`): veto confirmado, botão travado, erro simples.
  - *Médio* (`±5px`, `260ms`): carimbo de impacto, virada de placar.
  - *Forte* (`±9px`, `360ms`): entrada do Modo Alerta Máximo ou grande virada final.
  - *(Regra: nunca empilhe shakes infinitos — sempre encerre limpo no `0, 0`.)*

---

## 4. Catálogo de Transições de TV

1. **Flash de Holofotes:** Clareamento curto (`180ms`) com *mix-blend-mode: screen* para entrada no estúdio.
2. **Wipe Diagonal:** Faixa inclinada (`-12deg`) com a cor dominante da nova fase varrendo a tela em `350ms`.
3. **Descida por Trilhos:** Painéis entram pelo topo com *bounce* suave e recolhem para cima/baixo ao sair.
4. **Dimmer de Palco:** Fundo reduz luminosidade sem sumir, mantendo o senso de espaço físico contínuo.

---

## 5. Performance Web & Evolução em 3 Níveis

Para manter **60fps no navegador e no celular** sem reescrever o MVP:

| Nível | Tecnologia | O que entrega | Custo / Peso |
| :--- | :--- | :--- | :--- |
| **Nível 1 (Base 2.5D)** | **CSS 3D (`perspective`, `preserve-3d`) + Motion (Framer Motion) + Canvas 2D leve** | Piso em perspectiva, holofotes CSS, botões físicos, painéis motorizados, câmera viva, transições de TV e confete em camadas. Já entrega **~75% da identidade 2.5D**. | Muito leve (ideal pro MVP) |
| **Nível 2 (Palco Híbrido)** | **PixiJS** ou **Three.js** apenas nas camadas `Z-0` a `Z-2` do Telão | Holofotes volumétricos reais, piso reflexivo dinâmico e partículas fluidas atrás da UI React, mantendo o celular 100% leve em CSS 3D. | Médio no Telão, leve no celular |
| **Nível 3 (Polimento)** | **Shaders GLSL** (pós-processamento opcional) | *Bloom* sutil nos neons, névoa volumétrica e vinheta cinematográfica de lente de TV. | Opcional (com toggle) |

### Regras de Ouro de Performance & Acessibilidade
- Animar **exclusivamente** `transform`, `opacity` e `filter` leve (nunca `top/left/width/height` em loop).
- Respeitar `prefers-reduced-motion: reduce` (desliga *shake*, *Dutch tilt* e varredura rápida de holofotes, mantendo cores, profundidade estática e legibilidade intactas).
