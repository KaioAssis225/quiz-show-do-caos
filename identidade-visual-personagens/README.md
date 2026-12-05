# 🎭 Bíblia Visual dos Personagens — Quiz do Caos!

Guia de Direção de Arte para o **elenco unificado de personagens** do **Quiz do Caos!** — onde **todos os personagens são jogáveis** e **também podem entrar como bots** na sala, reagindo em tempo real com **5 estados de humor**.

---

## 1. Conceito Físico 2.5D: O "Standee de Auditório"
Assim como as cartas são cartões físicos holográficos, cada personagem no **Quiz do Caos!** é um **Recorte 2.5D de Papelão Laminado (*Cardboard Standee*)** posicionado atrás da sua bancada/pódio no palco — misturando:
- **Paper Mario:** recorte com **borda branca grossa (*die-cut sticker*)**, sombra projetada no chão do palco e virada física em eixo Y (`rotateY`) quando reage;
- **Brawl Stars / Cartoon Pop:** caricatura expressiva, cabeça levemente exagerada para leitura instantânea no celular e cores saturadas;
- **Game Show Brasileiro & Japonês:** micro-reações dramáticas, *telops* (bordões com contorno preto grosso) e iluminação de holofote que muda conforme o humor do personagem.

### Regra de Ouro (Leitura em 0,2 segundo)
1. **Silhueta + Prop único:** mesmo pequeno no celular, o jogador reconhece quem é só pelo contorno (topete, chiquinhas, orelhas gigantes, cabelo espetado, barriga, etc.).
2. **Cor Assinatura:** cada personagem tem 1 cor principal de pódio/LED que nunca se confunde facilmente com o vizinho.
3. **Expressão = Estado de Humor:** o rosto, a postura e a aura atrás do personagem mudam ao vivo conforme o que acontece na partida.

---

## 2. Anatomia do Personagem no Palco e no Celular

```text
          [ ✨ PARTÍCULAS / ÍCONE DO HUMOR ]
                 ╭─────────────────╮
                 │   ╔═════════╗   │  ← Borda branca grossa (die-cut)
                 │   ║  ROSTO  ║   │  ← Expressão muda nos 5 estados
                 │   ║ + PROP  ║   │  ← Objeto icônico (skate, colher, etc.)
                 │   ╚═════════╝   │
          ═══════╧═════════════════╧═══════
          ║  [LED NOME]     [SCORE 1250]  ║  ← Bancada 2.5D em perspectiva
          ╚═══════════════════════════════╝
           ░░░░░ Sombra + Aura do Humor ░░░  ← Muda de cor conforme o mood
```

### Formatos de Asset
| Uso | Proporção | Acabamento |
| :--- | :---: | :--- |
| **Standee no Palco (`HostView`)** | `1:1` (busto/meio-corpo, PNG transparente) | Borda branca grossa + sombra base + troca de sprite por humor |
| **Avatar HUD (`PlayerView`)** | `1:1` circular/arredondado (zoom no rosto) | Recorte fechado no rosto + anel colorido do estado de humor |
| **Cut-In de Sabotagem / Pódio** | `1:1` em alta resolução | Mesmo asset ampliado com *speedlines* atrás |

---

## 3. Resumo dos 5 Estados de Humor (`mood`)

| Estado | Chave (`id`) | Cor de Aura / Holofote | Quando Ativa (Resumo) |
| :--- | :--- | :--- | :--- |
| 😐 **Neutro** | `neutro` | Azul Estúdio `#38BDF8` | Lobby, início de partida, ou quando nenhum gatilho forte está ativo |
| 😄 **Feliz** | `feliz` | Verde/Ouro `#22C55E` / `#FACC15` | Acerta pergunta, ganha pontos, compra bem no Mercador ou bloqueia sabotagem |
| 😢 **Triste** | `triste` | Azul Melancólico `#60A5FA` | Erra pergunta, toma sabotagem pesada, perde pontos ou cai no ranking |
| 😈 **Maldoso** | `maldoso` | Roxo/Carmesim `#C026D3` / `#DC2626` | **Usa muitas cartas de alvo (*target* / sabotagem direta)** nos rivais |
| 🔥 **Implacável** | `implacavel` | Fogo/Dourado `#F97316` / `#FDE047` | Sequência quente de acertos (*streak* ≥ 3), liderança dominante ou combo perfeito |

> Detalhes completos de prioridade, gatilhos, animações e regras da engine estão em [01-sistema-de-humor.md](./01-sistema-de-humor.md).

---

## 4. Prompt Mestre de Estilo (Consistência Visual)
Para gerar todos os personagens (e os 5 estados de cada um) no **mesmo traço 2.5D** da Coruja Roxa e das cartas:

```text
Stylized 2.5D indie game character portrait / bust-up standee for "QUIZ DO CAOS!", vibrant modern cartoon pop style (Paper Mario meets Brawl Stars and Brazilian/Japanese TV Game Show). Exaggerated expressive caricature, crisp bold black ink outlines, chunky readable silhouette, glossy cel-shading with vibrant studio rim lighting, thick white die-cut sticker border around the entire character so it looks like a physical 2.5D cardboard standee. Centered upper-body pose, clean transparent background (PNG cutout), no text, no watermark, 1:1 square aspect ratio.
```

---

## 5. Arquivos desta Pasta
- [01-sistema-de-humor.md](./01-sistema-de-humor.md) — Direção visual + regras técnicas dos **5 estados de humor** (`neutro`, `feliz`, `triste`, `maldoso`, `implacavel`).
- [02-elenco-personagens.md](./02-elenco-personagens.md) — Ficha visual completa de todos os personagens (silhueta, paleta, prop, bordão e os 5 humores de cada um).
- [03-handoff-chat-engine.md](./03-handoff-chat-engine.md) — Especificação pronta para colar no chat **`engine`** e implementar a mecânica de humor + elenco unificado (jogáveis e bots).
