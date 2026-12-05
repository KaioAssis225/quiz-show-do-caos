# 💥 04 — Assinaturas Sonoras: Cartas, Humores, Minigames & 9 Chefões

Cada elemento do **Quiz do Caos!** tem uma **identidade acústica instantânea** para que o jogador reconheça o que aconteceu mesmo sem olhar para o Telão.

---

## 1. As 5 Famílias de Cartas (Stingers de `300ms–550ms`)

| Família | Cor Visual | Assinatura Sonora (`battleFeed` no Telão) | Micro-SFX no Celular (ao jogar) |
| :--- | :--- | :--- | :--- |
| 🔴 **Trapaça** | Carmesim | **Risadinha sacana / malandra** (*"he-he-he!"* travesso) | Snap seco + clique malicioso |
| 🟡 **Conhecimento** | Ouro/Azul | Arpejo cristalino de sinos (*glockenspiel*) + brilho ascendente | *Chime* limpo de confirmação |
| 🔵 **Defesa** | Ciano/Prata | **Escudo encorpado e quente** (impacto grave sólido + cúpula harmônica, sem agudo afiado!) | Trava firme e macia |
| 🟣 **Caos Global** | Roxo Neon | **Caos puro:** explosão grave + redemoinho dissonante + glitch elétrico + trovão | Pulso grave com *glitch* |
| ✨ **Lendárias** | Foil Dourado | **Acorde orquestral dourado + coro brilhante + *sub-bass drop*** (aplica *micro-ducking* na BGM!) | Arremesso cinematográfico com brilho harmônico |

### Micro-SFX de Manuseio da Mão (Celular)
- **Passar o dedo / levantar carta (`card_hover`):** Fricção curtíssima de papel laminado (`35ms`, ruído filtrado suave).
- **Arremessar carta (`card_throw`):** *Whoosh* ascendente (`140ms`) sincronizado com a carta saindo do celular.
- **Compra no Mercador (`merchant_buy`):** *Ka-ching* clássico de caixa registradora.
- **Compra bloqueada / Erro (`ui_denied`):** *Buzzer* curto e seco (`110ms`).

---

## 2. Os 5 Estados de Humor & Auras (`publicState.players[]`)

| Estado / Gatilho | Assinatura Sonora | Detalhe de Game Feel |
| :--- | :--- | :--- |
| 🔥 **Implacável (`winStreak >= 2`)** | **Dopamina progressiva + Conquista Épica (5x+)** | `1x–4x` sobe `+2 semitons` a cada acerto; **a partir de `5x`** muda para uma **fanfarra épica de conquista** com sub-impacto e brilho celestial, continuando a evoluir em `6x`, `7x+`! |
| 😄 **Feliz (Acerto / Bloqueio)** | Acorde maior brilhante em metais/marimba | Limpo, otimista e curto (`450ms`) |
| 😢 **Triste / Zicado (`missStreak >= 2`)** | *Wind chime* gelado + brisa ártica curta ao errar | Reforça o visual de "zicado" sem ser irritante |
| 😈 **Maldoso (`sabotageCount >= 2`)** | Risadinha sacana curta quando dispara carta | Toca no Telão quando o "vilão da sala" apronta outra |
| 💳 **Nome Sujo (`inDebt`)** | **Trombone de falha de desenho animado** (*"qué-qué-qué-quééénhauuum"*) | Clássico cômico ao entrar no fiado e no pódio de endividados |
| ⚠️ **Match Point (`score >= targetScore`)** | **Empolgação + Acorde Suspenso ("quase lá!")** | Batida animada + arpejo subindo que **para sem resolver** (mistura de euforia + ânsia de faltar só 1 passo!) |

---

## 3. Minigames de Sabotagem (Celular)

- **🧊 Gelo (`MinigameIce`):**
  - Ao congelar: *crack* agudo de congelamento instantâneo.
  - A cada toque/martelada (1º ao 4º): batida seca no gelo **subindo `+2 semitons` a cada toque**!
  - No 5º toque (liberação): **estilhaço cristalino completo** + vibração `[45]`.
- **🖤 Tinta (`MinigameInk`):**
  - Ao receber: *SPLAT!* viscoso e cômico.
  - Ao esfregar o dedo: som suave de pano/rodo limpando vidro (*scrub* modulado pela velocidade do dedo).
  - Ao limpar: *sparkle* de vidro limpo!
- **⏱️ Relógio Cego (`blind_clock`):**
  - Som de *tick* nos primeiros `1,8s` ➔ **silêncio absoluto** (BGM muta) ➔ clique seco de cronômetro ao travar o palpite.

---

## 4. Os 9 Chefões (`server/data/bosses.json`) — Voz Própria & Comentários Ácidos!

Cada chefão possui **1 Stinger curto (`0,5s`) + 1 Voz Única e Personalidade Própria (Gemini 3.8 TTS)** com piadas e comentários ácidos ao invadir o palco (amostras já geradas em `identidade-auditiva-projeto/chefoes-vozes/`):

| # | Chefão | `id` | Voz Gemini | Personalidade & Falas Ácidas |
| :-: | :--- | :--- | :---: | :--- |
| 1 | 🐉 **Dragão da Inflação** | `inflation_dragon` | `Fenrir` | Banqueiro arrogante — zoa o salário e a desvalorização dos pontos |
| 2 | 🐙 **Polvo dos Prazos Finais** | `deadline_octopus` | `Kore` | Chefe neurótica e acelerada — *"Era pra ontem! Cortei seu tempo!"* |
| 3 | 🦖 **Hidra do Wi-Fi Caído** | `wifi_hydra` | `Puck` | Troll sarcástico da internet — zoa o roteador caindo na sua vez |
| 4 | 🥶 **Yeti da Fatura Congelada** | `yeti_freeze` | `Algenib` | Monstro gigante grave e debochado — congela os botões |
| 5 | 🦁 **Leão do Imposto de Renda** | `tax_lion` | `Charon` | Fiscal burocrático e frio — *"Caiu na malha fina, 30% é meu!"* |
| 6 | 🃏 **Coringa do Baralho** | `chaos_joker` | `Puck` (maníaco) | Palhaço caótico rindo — embaralha a mão toda |
| 7 | ⚖️ **Juiz do Cronômetro** | `sudden_judge` | `Orus` | Juiz severo e seco — *"Sem choro, sem recurso, condenado!"* |
| 8 | 🎰 **Magnata do Cassino** | `casino_tycoon` | `Umbriel` | Dono de cassino malandro e sedutor — *"A casa sempre ganha..."* |
| 9 | 🦉 **Coruja Roxa** | `purple_owl` | `Aoede` | Docemente fofa e passivo-agressiva — *"Oi, sumido! Pulou sua lição..."* |

---

## 5. Casting de Vozes dos 13 Personagens (`07-roteiro-falas-personagens-quiz-do-caos.md`)

Mapeamento recomendado de vozes **Gemini 3.8 Flash TTS** para os **13 competidores** (624 takes fixos), garantindo contraste de timbre entre personagens parecidos:

| # | Personagem | `id` | Voz Gemini | Perfil Vocal (Resumo do Roteiro 07) |
| :-: | :--- | :--- | :---: | :--- |
| 1 | **Craque Filho** | `craque_filho` | `Orus` | Médio-grave articulado, arrancada de narrador esportivo |
| 2 | **Betão** | `betao` | `Charon` | Grave aberto, riso curto e respiração de palco de domingo |
| 3 | **Lulu** | `lulu` | `Puck` | Média clara e luminosa, sorriso audível e convite educado |
| 4 | **Serginho Caridoso** | `serginho_caridoso` | `Fenrir` (ágil) | Média elástica, entra em segredo e muda no susto da pegadinha |
| 5 | **Xuxu** | `xuxu` | `Leda` | Média-alta clara e leve, doçura espacial mesmo na maldade |
| 6 | **Menina da Sandália** | `menina_sandalia` | `Kore` | Média projetada e precisa, pausa de passarela antes da tirada |
| 7 | **Grávida de Itu** | `gravida_itu` | `Aoede` | Média suave e convincente demais ao vender exageros absurdos |
| 8 | **Mana Aria** | `mana_aria` | `Callirrhoe` | Média quente e acolhedora de café da manhã falando com o papagaio |
| 9 | **Sorrisão** | `sorrisao` | `Zephyr` | Média coloquial, solar e arejada de pista de skate |
| 10 | **Cachorro Orelha** | `cachorro_orelha` | `Achird` | Média calorosa e curiosa + latidos breves escritos nos takes |
| 11 | **Davi Britto** | `davi_britto` | `Sadachbia` | **Sotaque baiano forte (Salvador)**, jovem vigoroso/frontal, ritmo acelerado e teatralidade bem-humorada |
| 12 | **Chorão** | `chorao` | `Algenib` | **Sotaque paulista do litoral (Santos)**, médio-grave firme e levemente áspero |
| 13 | **Supla** | `supla` | `Umbriel` | **Sotaque paulistano bem anasalado**, brilhante/rascante e viradas em inglês |

---

## 6. Prompts Prontos para Geração de Samples (Opcional — ElevenLabs SFX / Suno / Udio)

Caso queiram gerar samples reais `.ogg` para os slots opcionais da engine híbrida:

- **BGM Lobby (`bgm_lobby.ogg`):** *"Upbeat Japanese TV game show meets Persona 5 acid jazz loop, funky slap bass, warm Rhodes electric piano, punchy brass stabs, 116 BPM, clean broadcast studio mix, seamless loop, no vocals."*
- **BGM Pergunta (`bgm_question.ogg`):** *"High-stakes TV quiz show tension loop, pulsing synth bass, crisp metallic ticking percussion, marimba ostinato, 124 BPM, dramatic yet playful, seamless loop, no vocals."*
- **BGM Chefão (`bgm_boss.ogg`):** *"Energetic big band jazz rock boss battle theme for a chaotic TV game show, aggressive brass section, fast drums, bright FM synth lead, 150 BPM, seamless loop, no vocals."*
- **Plateia Aplausos (`crowd_applause.ogg`):** *"Live TV studio audience enthusiastic applause and short cheers, crisp broadcast microphone, 2 seconds, clean fade out."*
- **Plateia Choque (`crowd_oooh.ogg`):** *"Live TV game show studio audience collective dramatic 'OOOOH!' gasp reaction, comedic and energetic, 1.2 seconds."*
- **Stinger Lendária (`sfx_card_legendary.ogg`):** *"Heroic golden game show fanfare chord with shimmering harp glissando, punchy brass hit and deep sub-bass impact, 0.8 seconds."*
