# 🎭 Sistema de 5 Estados de Humor (`mood`)

Os personagens do **Quiz do Caos!** não são avatares estáticos: cada jogador (humano ou bot) possui um **estado de humor vivo** que muda a expressão do standee, a iluminação da bancada, as partículas em volta e a física 2.5D no palco.

---

## 1. Direção Visual de Cada Estado

### 1. 😐 Neutro (`neutro`)
- **Leitura Visual:** Olhar atento, sorriso leve/confiante, postura ereta atrás da bancada.
- **Paleta de Aura:** Azul estúdio suave `#38BDF8` (brilho discreto atrás do recorte).
- **Partículas:** Nenhuma (limpo).
- **Animação 2.5D:** Respiração *idle* suave (`scaleY: 1.00 → 1.03` em `2.4s`, levemente fora de sincronia entre jogadores).
- **Quando aparece:** Lobby, início da partida, fase de Veto ou após decaimento de outros humores.

### 2. 😄 Feliz (`feliz`)
- **Leitura Visual:** Sorrisão aberto, olhos brilhando ou fechados de alegria (`^ ^`), braço/prop erguido comemorando.
- **Paleta de Aura:** Verde esmeralda `#22C55E` + faíscas douradas `#FACC15`.
- **Partículas:** Estrelinhas e mini-confetes subindo em volta do pódio.
- **Animação 2.5D:** Pulinho elástico (*squash & stretch*: encolhe `0.92` e salta `+14px` com leve inclinação `±5°`).
- **Gatilhos:**
  - Acertou a pergunta na rodada;
  - Bloqueou/refletiu uma sabotagem com carta de Defesa;
  - Ganhou pontos extras ou subiu no ranking.

### 3. 😢 Triste (`triste`)
- **Leitura Visual:** Sobrancelhas caídas, boca tremendo ou cara de derrota cômica, postura encolhida olhando pra baixo.
- **Paleta de Aura:** Azul melancólico `#60A5FA` + vinheta levemente dessaturada (`saturate(0.75)`).
- **Partículas:** Nuvem cinza minúscula / gotinhas de suor ou lágrimas cartoon caindo.
- **Animação 2.5D:** Encolhimento lento (`scaleY: 0.94`, `translateY: +6px`) com leve balanço cabisbaixo.
- **Gatilhos:**
  - Errou a pergunta na rodada;
  - Sofreu sabotagem pesada (Gelo, Tinta, Roubo de Pontos) ou perdeu pontos no Chefe;
  - Caiu para as últimas posições do ranking.

### 4. 😈 Maldoso (`maldoso`)
- **Leitura Visual:** Olhar estreitado travesso/vilanesco, sorriso de canto sinistro, mãos esfregando ou apontando pro alvo, sombra dramática na testa estilo anime/HQ.
- **Paleta de Aura:** Roxo vilão `#C026D3` + carmesim `#DC2626` com pulso ameaçador.
- **Partículas:** Risadinhas estilizadas (`hehe` / ícones `😈` / faíscas roxas) + holofote roxo focado na bancada.
- **Animação 2.5D:** Inclinação pra frente (`rotateZ: -4deg` + leve zoom `1.06x`) com *micro-jitter* malicioso quando joga carta.
- **Gatilhos (Regra Principal):**
  - **Ativa quando o jogador usa muitas cartas de alvo (`targetType === 'single'`) nos rivais!**
  - Sugestão de régua pra Engine:
    - Cada carta com alvo (`targetType === 'single'`, ex: Trapaça ou Lendária de alvo) soma `+1` em `maliceScore` (ou `targetCardsUsed`).
    - Ao atingir **`>= 2` cartas de alvo nas últimas 3 rodadas** (ou **`>= 2` na partida** e ter acabado de sabotar alguém na rodada atual), o personagem entra em **`maldoso`**!
    - Se jogar uma carta de alvo estando em `neutro` ou `feliz`, pode dar um pico temporário de `maldoso` durante a fase de `PREPARATION` / `QUESTION` e consolidar o estado se continuar focando rivais.

### 5. 🔥 Implacável (`implacavel`)
- **Leitura Visual:** Expressão de "boss final / modo sério épico", olhos brilhando com chama dourada/branca, postura imponente estufando o peito, cabelo/prop esvoaçando com vento de palco.
- **Paleta de Aura:** Fogo laranja `#F97316` + ouro puro `#FDE047` + borda incandescente pulsante.
- **Partículas:** Brasas subindo, *speedlines* sutis atrás do recorte e holofote dourado exclusivo no palco.
- **Animação 2.5D:** Levitação poderosa (`float` firme) + *impact pulse* ao acertar + flash dourado no pódio.
- **Gatilhos:**
  - **Sequência de acertos (*streak*) `>= 3` rodadas seguidas**; OU
  - Acertou uma **Rodada do Chefe** mantendo a liderança; OU
  - Está em **1º lugar com vantagem confortável** e acabou de acertar mais uma pergunta.

---

## 2. Prioridade & Transição de Estados (Para a Engine)

Quando mais de uma condição acontecer ao mesmo tempo, seguir esta ordem de prioridade (do mais forte pro mais fraco):

1. **`implacavel`** *(topo da cadeia — só perde se errar a pergunta ou levar uma virada/sabotagem que quebre o streak)*
2. **`maldoso`** *(se o jogador estiver no perfil "sabotador de target", domina na fase de `PREPARATION` e `QUESTION`, e permanece no `REVEAL` se não errou feio)*
3. **`triste`** *(se acabou de errar a pergunta ou perder muitos pontos no `REVEAL`)*
4. **`feliz`** *(se acabou de acertar a pergunta ou defender uma sabotagem)*
5. **`neutro`** *(fallback padrão)*

### Assets no frontend

Cada personagem tem cinco sprites WebP com transparência no mesmo diretório.

```text
client/public/assets/characters/{characterId}/
  ├── neutro.webp
  ├── feliz.webp
  ├── triste.webp
  ├── maldoso.webp
  └── implacavel.webp
```

Os PNGs extraídos ficam em `identidade-visual-personagens/sprites-originais/`. Para regenerar os WebPs, rode `python tools/optimize_character_sprites.py` na raiz do projeto com Pillow e NumPy instalados.
