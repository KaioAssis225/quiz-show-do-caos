# 🎵 02 — Trilha Sonora Adaptativa & Máquina de Estados

A trilha do **Quiz do Caos!** não é um único loop repetitivo: ela é uma **Máquina de Estados Musical** que acompanha a iluminação 2.5D do estúdio e muda de energia em sincronia exata com `publicState.phase`.

---

## 1. Paleta Musical Oficial

- **Base Harmônica:** Acid Jazz / Funk de Big Band (*Persona 5* / programas de auditório de alto orçamento) — baixo elétrico *slap*, piano Rhodes elétrico, metais (*brass stabs*) e bateria viva.
- **Brilho Arcade:** Sintetizador FM / *bells* metálicos inspirados em *Game Shows Japoneses* dos anos 90/2000.
- **Tensão Clássica:** *Drone* grave pulsante + relógio mecânico metálico estilo *Show do Milhão* nas horas decisivas.
- **Regra de Transição:** Trocas de fase usam **crossfade rápido (`250ms–400ms`)** ou **corte seco com stinger** (no `REVEAL` e na invasão de Chefão) para manter ritmo de TV ao vivo.

---

## 2. Mapa Musical das 11 Fases (`GameRoom.js`)

| Fase (`publicState.phase`) | Clima / Referência | BPM | Instrumentação & Camadas | Comportamento Dinâmico |
| :--- | :--- | :-: | :--- | :--- |
| **Menu Inicial** | *Abertura do Programa* | `112` | Baixo funk + Rhodes quente + brass suave + *shaker* | Volume confortável; ao entrar na sala, *riser* curto de prato |
| **`LOBBY`** | *Aquecimento de Auditório* | `116` | Groove festivo de estúdio + palmas rítmicas leves no fundo | Cada jogador que conecta dispara um acorde ascendente harmonizado na escala da música |
| **`VETO`** | *Painel de Decisão* | `104` | Percussão seca (*rimshot* + baixo staccato) | Cada tema vetado dispara um carimbo grave (`THUMP!`) + *buzz* seco; tema escolhido abre acorde dourado |
| **`PREPARATION`** (12–15s) | *Clima de Trapaça / Heist* | `132` | Bateria acelerada + baixo travesso + filtro aberto | Nos últimos **5s**, entra *hi-hat* dobrado avisando que a loja de trapaças vai fechar |
| **`QUESTION_READING`** (4–7s) | *Foco Absoluto* | `90` (Drone) | *Pad* grave de suspense (*Show do Milhão*) + filtro **Low-Pass em `650Hz`** | **Ducking automático (`-14dB`)** enquanto o narrador fala. Ao terminar: gongo **"VALENDO!"** |
| **`QUESTION`** (15–25s) | *Adrenalina & Pressão* | `112` ➔ `220` | Baixo pulsante + relógio metálico + marimba tensa | **Aceleração contínua** ao longo do tempo da pergunta — sem faixa separada: acelera progressivamente até a velocidade máxima frenética (`~220 BPM`) nos últimos 5s! |
| **`REVEAL`** (8s) | *O Clímax da Rodada* | — | **Corte seco (`180ms` de silêncio)** ➔ Stinger de resultado + Plateia | Acorde triunfante se alguém acertou; *sad trombone* + vaia cômica se todos erraram; *stinger* extra se alguém atingiu **Match Point** |
| **`MERCHANT`** (25s) | *Camelô / Cassino Malandro* | `118` | Jazz malandro com acordeão/sax + estalos de dedo | Volume cede `-6dB` momentaneamente quando a roleta do **🐯 Tigrinho** entra em giro |
| **`MINIGAME_BET`** | *Aposta na Mesa* | `128` | Groove de cassino com fichas tilintando | Tensão leve enquanto jogadores definem aposta/range |
| **`MINIGAME_PLAY`** | *Arcade Frenético (WarioWare)* | `145` | Sintetizador FM rápido + bateria arcade | **⚠️ REGRA DE OURO (`blind_clock`):** No Relógio Cego, a BGM **muta em fade-out total após `1,8s`** para ninguém usar o BPM como metrônomo! |
| **`MINIGAME_REVEAL`** | *Veredito da Aposta* | — | Rufar curto de tambores (`450ms`) ➔ Fanfarra ou *fail* | Premiação com cascata de moedas; perda com som de mola/bueiro |
| **Rodada de Chefão** (`isBossRound`) | *Invasão de Estúdio* | `150` | **Big Band Metal / Brass agressivo** + guitarra/synth distorcido | Sobrepõe `PREPARATION` e `QUESTION` após o **Stinger de Invasão de `1,2s`** específico do chefe |
| **`GAME_OVER`** | *Grande Final & Pódio* | `122` | Fanfarra dourada de auditório + metais triunfantes + aplausos longos | Entrada escalonada do pódio (3º ➔ 2º ➔ 1º com notas subindo); *slide whistle* cômico ao mostrar quem terminou em `inDebt` |

---

## 3. Áudio Especial do 🐯 Tigrinho (`TigrinhoPanel`)

Quando `publicState.tigrinho.recentSpins` recebe um novo giro no Telão:
1. **Partida:** Som mecânico de alavanca de caça-níquel puxada (`CLANK-ZIP!`).
2. **Giro sincronizado com `finalAngle`:** Sequência de *ticks* de pino de madeira/plástico batendo na roleta — começa rápido (`45ms` entre ticks) e desacelera em curva *ease-out* até parar exatamente no ângulo final.
3. **Desfecho por Multiplicador:**
   - **Perdeu (`0x`):** *Womp-womp* seco + risada abafada da plateia.
   - **Ganho Médio (`1.5x–3x`):** Sino de cassino + cascata curta de fichas.
   - **Jackpot (Multiplicador alto):** Sirene festiva + chuva longa de moedas + grito da plateia!
