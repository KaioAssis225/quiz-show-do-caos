# 👑 Bíblia Visual dos Chefões — Quiz do Caos!

Guia de Direção de Arte para os **9 Chefões** de [bosses.json](file:///c:/Users/koian/OneDrive/Desktop/VIckKaio/server/data/bosses.json) — transformando cada **Rodada do Chefe** em uma **invasão de estúdio 2.5D** inesquecível.

---

## 1. Conceito Físico 2.5D: "A Invasão do Auditório"
Enquanto os jogadores são **Standees 2.5D** atrás das bancadas, o Chefão é um **Mega-Recorte Colossal de Palco (*Giant Boss Standee*)** com **2x a 3x a escala dos participantes**, que desce por cabos de estúdio ou irrompe atrás do telão principal:
- **Presença Monumental:** sombra gigante projetada sobre as bancadas dos jogadores + contraluz dramática (*rim light* intensa);
- **Transformação do Estúdio:** cada chefe **sequestra o cenário** do Telão (paleta do estúdio, partículas flutuantes, iluminação e filtro de câmera mudam pro tema dele);
- **Clímax de Game Show Japonês + Persona 5:** entrada com **Cut-In diagonal**, sirene vermelha, *speedlines* e *telop* gigante anunciando o poder especial.

---

## 2. Os 3 Estados Visuais do Chefão (`bossMood`)
Para dar alma ao chefe sem explodir o número de sprites (9 chefes × 3 = 27 artes, ou 9 principais + 18 variações opcionais):

| Estado | Chave (`id`) | Quando Aparece | Comportamento 2.5D |
| :--- | :--- | :--- | :--- |
| 😈 **Ameaça (Padrão)** | `ameaca` | Entrada (*Cut-In*), Leitura e Pergunta | Levitação pesada ou respiração imponente (`scaleY` lento) + holofote dramático por trás |
| ⚡ **Poder Ativo** | `poder` | No instante em que o poder especial do chefe dispara na sala | Flash de tela + *screen shake* + zoom súbito (`1.12x`) + partículas temáticas invadindo o palco |
| 💥 **Derrotado** | `derrotado` | No `REVEAL`, quando os jogadores vencem/acertam a rodada do chefe | Tomba de lado (`rotateZ: -12deg`), estrelinhas tontas ou cara de choque cômico + fumaça cartoon |

*(Se ninguém acertar a pergunta do chefe no `REVEAL`, ele mantém `ameaca`/`poder` com uma gargalhada elástica de vitória!)*

---

## 3. Os 9 Chefões em Resumo

| # | Chefão | `id` | Paleta de Invasão | Clima no Estúdio |
| :-: | :--- | :--- | :--- | :--- |
| 1 | 🐉 **O Dragão da Inflação** | `inflation_dragon` | Vermelho Brasa + Ouro + Verde Nota | Boletos em chamas e gráficos subindo em espiral |
| 2 | 🐙 **O Polvo dos Prazos Finais** | `deadline_octopus` | Roxo Abissal + Vermelho Alarme + Branco | Relógios derretendo e tentáculos na borda da tela |
| 3 | 🦖 **A Hidra do Wi-Fi Caído** | `wifi_hydra` | Ciano Glitch + Magenta + Preto | Ícones de "Sem Sinal", *scanlines* e travamentos RGB |
| 4 | 🥶 **O Yeti da Fatura Congelada** | `yeti_freeze` | Azul Glacial + Ciano + Branco Neve | Nevasca em paralaxe e estalactites no topo da TV |
| 5 | 🦁 **O Leão do Imposto de Renda** | `tax_lion` | Dourado Burocrático + Vermelho Carimbo + Verde | Carimbos gigantes e recibos caindo como neve |
| 6 | 🃏 **O Coringa do Baralho** | `chaos_joker` | Roxo Neon + Verde Ácido + Dourado | Cartas girando em ciclone 3D pelo palco inteiro |
| 7 | ⚖️ **O Juiz do Cronômetro** | `sudden_judge` | Azul Marinho Tribunal + Ouro + Vermelho | Martelo gigante batendo e cronômetro colossal atrás |
| 8 | 🎰 **O Magnata do Cassino** | `casino_tycoon` | Vermelho Veludo + Ouro Cassino + Neon | Fichas douradas, dados gigantes e luzes de Las Vegas |
| 9 | 🦉 **A Coruja Roxa** | `purple_owl` | Roxo Real + Laranja Chama + Amarelo | Balões de idiomas estrangeiros e chama de ofensiva ardendo |

---

## 4. Prompt Mestre de Estilo dos Chefões (Padrão Coruja Roxa)
Todos os prompts em [02-fichas-dos-9-chefoes.md](./02-fichas-dos-9-chefoes.md) seguem este acabamento para ficarem **100% coesos entre si e com os personagens**:

```text
Stylized 2.5D indie game boss character illustration for "QUIZ DO CAOS!", vibrant modern cartoon pop style (Paper Mario meets Brawl Stars and Japanese TV Game Show). Hilarious yet intimidating oversized boss mascot, crisp bold black ink outlines, chunky readable silhouette, glossy cel-shading with dramatic studio backlighting and rim light, thick white die-cut sticker border around the whole silhouette so it pops like a giant physical 2.5D cardboard boss standee. Centered dynamic pose, transparent background (PNG cutout), no text, no watermark, 1:1 square aspect ratio.
```

---

## 5. Arquivos desta Pasta
- [01-apresentacao-palco-boss.md](./01-apresentacao-palco-boss.md) — Coreografia 2.5D da invasão do Chefe (alerta, cut-in, domínio do palco e desfecho) + estrutura de pastas de assets.
- [02-fichas-dos-9-chefoes.md](./02-fichas-dos-9-chefoes.md) — Ficha visual completa dos **9 chefões**, seus 3 estados e **prompt pronto de geração de imagem** para cada um.
- [03-handoff-chat-engine.md](./03-handoff-chat-engine.md) — Spec pronta para colar no chat **`engine`** caso queira sincronizar os estados visuais do chefe (`bossMood` + tema de palco) no servidor.
