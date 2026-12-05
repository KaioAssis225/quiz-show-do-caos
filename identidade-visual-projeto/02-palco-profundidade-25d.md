# 🏛️ 02 — Arquitetura do Palco 2.5D & Sistema de Camadas

O segredo de um **2.5D convincente na Web** é separar tudo em **planos reais de profundidade** que se movem em velocidades diferentes (paralaxe) e projetam sombras uns nos outros.

---

## 1. Mapa das 6 Camadas de Profundidade (Eixo Z)

```text
   [ CÂMERA DO ESPECTADOR ]
             │
   Z-5  ─────┼── Overlay & Impacto (Telops diagonais, flashes, carimbos, confete frontal)
   Z-4  ─────┼── HUD & Painéis Motorizados (Telão da pergunta, cronômetro, alternativas)
   Z-3  ─────┼── Primeiro Plano do Palco (Bancadas físicas em arco, piso reflexivo inclinado)
   Z-2  ─────┼── Parede de Fundo (Telão LED de código/QR, arcos de neon, grade de pixels)
   Z-1  ─────┼── Atmosfera Viva (Holofotes volumétricos, névoa baixa, poeira de estúdio)
   Z-0  ─────┴── Horizonte do Estúdio (Gradiente profundo + vinheta de lente)
```

### Regras entre Camadas
- **Separação por Contraste:** Camadas de fundo (`Z-0` a `Z-2`) têm saturação e contraste **20–30% menores** que os elementos interativos (`Z-3` a `Z-5`). O jogador nunca confunde cenário com botão.
- **Sombra de Contato + Sombra Projetada:** Todo painel ou bancada em `Z-3`/`Z-4` usa duas sombras:
  1. Uma **espessura sólida inferior** (`0 5px 0 <cor-escura>`) que cria o volume físico 2.5D;
  2. Uma **sombra difusa ampla** (`0 14px 30px rgba(0,0,0,0.55)`) que "descola" o objeto do fundo.

---

## 2. Geometria 2.5D do Palco (CSS 3D)

### Chão em Perspectiva
- Um plano inclinado na base do Telão (`perspective: 1100px`, `rotateX(62deg)`) com linhas radiais sutis de palco + reflexo colorido dos holofotes.
- Dá imediatamente a sensação de **espaço físico** sem precisar de modelos 3D pesados.

### Bancadas Físicas em Arco
- Em vez de uma grade plana de retângulos, as bancadas dos participantes ficam apoiadas no piso em perspectiva, levemente anguladas para o centro.
- Cada bancada tem:
  - **Base chanfrada** com faixa de neon indicando status (aguardando / respondeu / líder);
  - **Display frontal** de pontuação com contraste alto;
  - **Anel de luz no chão** que acende quando o participante entra ou pontua.

### Painéis Motorizados
- O telão de perguntas, a placa de tema e o toldo da loja **não "brotam" com fade simples**: eles descem do topo (`translateY(-110%) → 0`) como estruturas presas por cabos/trilhos de estúdio, com leve *overshoot* elástico ao travar no lugar.

---

## 3. Dualidade: Telão (16:9) vs. Celular (9:16)

As duas telas precisam parecer **partes do mesmo estúdio**, mas com cargas visuais diferentes:

| Aspecto | 📺 Telão do Host (TV / PC 16:9) | 📱 Controle do Jogador (Celular / PC 9:16) |
| :--- | :--- | :--- |
| **Fundo** | Palco completo (`Z-0` a `Z-3`), piso reflexivo, holofotes volumétricos, fumaça e confete | Versão simplificada (`Z-0` + brilho suave de luz + textura sutil) para foco total |
| **Prioridade** | **Espetáculo coletivo** (todo mundo olha junto e reage em voz alta) | **Velocidade de leitura e toque** (dedão alcança tudo fácil em 15s) |
| **Profundidade 2.5D** | Perspectiva de palco, bancadas, painéis motorizados, câmera viva | Espessura física nos botões, elevação por sombra, *tilt* tátil e feedback de impacto |
| **Densidade** | Textos gigantes legíveis a 3 metros de distância | Hierarquia limpa: 1 ação principal por vez, zero poluição visual |
| **Performance** | Pode usar animações contínuas ricas + partículas | Leve, focado em `transform` e `opacity` para rodar a 60fps até em celulares simples |
