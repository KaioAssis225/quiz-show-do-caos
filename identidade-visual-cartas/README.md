# 🎴 Bíblia Visual das Cartas — Quiz do Caos!

Guia de Direção de Arte para as **63 cartas únicas** do **Quiz do Caos!** (**48 cartas normais** em 4 famílias + **15 cartas lendárias**).  
*(Os Duelos foram promovidos a um Momento/Quadro Especial do jogo e não fazem mais parte do baralho.)*

---

## 1. Conceito Físico do Objeto
Cada carta no **Quiz do Caos!** é um **Cartão de Produção de TV + Card Colecionável Holográfico 2.5D** — a mistura de:
- **Cartão de Prêmio de Auditório** (*Show do Milhão* — borda chanfrada, brilho dourado, presença de palco);
- **Placa de Punição de Game Show Japonês** (*telop* inclinado, contorno preto grosso, impacto cômico imediato);
- **Física Tátil de Carta** (*Balatro / Marvel Snap* — papelão laminado com espessura física, inclinação 3D, foil especular e arte saltando em paralaxe).

### Regras de Ouro (Leitura em 0,2 segundo)
Como o jogador tem apenas **15 segundos** na fase de Preparação no celular:
1. **Cor + Moldura = Família** (reconhecimento instantâneo sem ler texto).
2. **Selo de Alvo no canto superior direito** indica em quem a carta pega:
   - `🎯 1 Rival` (alvo único)
   - `🙋 Você` (buff/defesa própria)
   - `🌍 Sala Toda` (efeito global)
3. **1 Silhueta / Gag Central Absurda** entrega o efeito visualmente antes mesmo do título.

---

## 2. Anatomia Padrão Única — Moldura Mestre (`5 : 7`)

> **Regra Rígida de Padronização:** TODAS as 63 cartas — independente da família — compartilham **exatamente a mesma geometria, posição de selo, posição de custo, janela central e placa de título**. Apenas a **paleta de cor** e o **ícone da família** mudam entre os 5 tipos.
>
> As versões aprovadas ficam em [referencias-v2](./referencias-v2) e podem ser vistas na [galeria de revisão](./revisao-cartas.html). O otimizador gera os WebPs do jogo com a ilustração e a moldura. O componente `CardArt.jsx` renderiza o logotipo, a família e o título no idioma da partida.

```text
┌═════════════════════════┐
│ [🔥 TRAPAÇA]     [120]  │ ← Cabeçalho fixo: Selo da Família (esq) + Custo/★ (dir)
│  ╭───────────────────╮  │
│  │                   │  │
│  │   ARTE CENTRAL    │  │ ← Janela padronizada (crop limpo sem texto/moldura)
│  │  (efeito paralaxe │  │
│  │   + brilho foil)  │  │
│  ╰───────────────────╯  │
│  ┌───────────────────┐  │
│  │   NOME DA CARTA   │  │ ← Placa inferior padronizada (mesma fonte nos 11 idiomas)
│  └───────────────────┘  │
└═════════════════════════┘
 ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀   ← Espessura física 2.5D do cartão (5px)
```

---

## 3. As 5 Molduras de Família

| Família | Arquivo | Qtd | Paleta Principal | Moldura & Acabamento | Textura de Fundo | Comportamento 2.5D |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| 🔴 **Trapaça** | [01-trapaca.md](./01-trapaca.md) | 18 | Carmesim `#DC2626`, Preto `#09090B`, Amarelo Alerta `#FACC15` | Listras diagonais de interdição nos cantos | *Halftone* de HQ + respingos | Micro-tremidinha nervosa (*jitter*) no hover |
| 🟡 **Conhecimento** | [02-conhecimento.md](./02-conhecimento.md) | 12 | Azul Royal `#1D4ED8`, Ouro `#FACC15`, Marfim `#FEF9C3` | Moldura chanfrada dourada estilo placa de TV | Raios de holofote (*sunburst*) | Reflexo metálico dourado suave ao inclinar |
| 🔵 **Defesa** | [03-defesa.md](./03-defesa.md) | 9 | Ciano `#0EA5E9`, Prata `#E2E8F0`, Azul Aço `#0F172A` | Placa metálica com rebites nos 4 cantos | Malha hexagonal translúcida | Brilho metálico diagonal tipo escudo polido |
| 🟣 **Caos Global** | [04-caos-global.md](./04-caos-global.md) | 9 | Roxo Neon `#9333EA`, Magenta `#EC4899`, Limão `#A3E635` | Borda irregular rasgada/elétrica | *Speedlines* radiais + espiral | Aberração cromática leve (RGB split) no hover |
| ✨ **Lendárias** | [05-lendarias.md](./05-lendarias.md) | 15 | Ouro Puro `#FDE047`, Branco `#FFFFFF`, Foil Prismático | Moldura dupla dourada + **quebra de moldura** (*frame-break*) | Estúdio estelar + raios divinos | Foil arco-íris dinâmico + partículas douradas subindo |

---

## 4. Verso da Carta (*Card Back*)
Usado em **Troca-Troca**, compra no **Mercador**, **Carta-Isca** e cartas voando em arco até o Telão antes de virar:
- **Fundo:** Azul-estúdio profundo (`#0B1033`) com padrão geométrico Art Déco dourado lembrando piso de auditório.
- **Centro:** Selo circular inclinado em rosa choque e amarelo com um **`?`** gigante e faixa **"CAOS!"** em contorno preto.
- **Virada:** Giro físico `rotateY(180deg)` em `320ms` com flash branco especular no meio do giro.

---

## 5. Vida da Carta (*Game Feel*)
1. **Em repouso na mão (Leque):** Cada carta flutua `2–3px` fora de fase com a vizinha (onda suave).
2. **Em foco (Hover/Toque):** Sobe `28px`, endireita para `0°`, inclina em 3D acompanhando o dedo/mouse, ativa o brilho *foil* e afasta suavemente as vizinhas.
3. **Arremesso:** Micro-antecipação (`60ms` encolhendo `0.94x`) → dispara para cima saindo da tela do celular → surge voando em arco 3D no **Telão do Host** com rastro colorido até acertar o pódio do alvo com *hit-stop* (`50ms`) + *screen shake*.
