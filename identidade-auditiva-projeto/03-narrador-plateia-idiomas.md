# 🎙️ 03 — Narrador, Plateia Viva & Tratamento de Idiomas

O narrador e a plateia são a **alma brasileira de auditório** do **Quiz do Caos!**. Sem eles, o jogo parece um quiz genérico; com eles bem dosados, parece um programa de TV ao vivo.

---

## 1. Direção do Narrador

O narrador do **Quiz do Caos!** comanda um programa de auditório digital. Anuncia cada fase como se fosse o momento mais importante da noite e trata até os contratempos com a certeza alegre de que estavam no roteiro. Alterna entradas eufóricas com pausas secas e observações ditas quase em segredo. O humor vem da confiança exagerada com que ele conversa com a produção imaginária e comenta o que acontece no estúdio.

Na prática, a fala anuncia a ação, dá espaço para números e nomes e encaixa a piada quando houver tempo. A leitura do enunciado conserva o texto, o idioma e a dicção clara. O telão usa a síntese do navegador, com um tom mais alto nas chamadas e leitura mais contida. As camadas de gravação abaixo orientam a dublagem em Gemini TTS.

### Arquitetura Vocal em 3 Camadas
1. **Bordões & Chamadas Fixas (Pré-gerados em `client/public/audio/voice/`):**
   - ~20–25 falas icônicas geradas **uma única vez** com Gemini TTS e salvas em áudio local — **latência zero e custo zero durante a partida** (*"Atenção no estúdio!"*, *"Valendo!"*, *"Chegou o Chefão!"*, *"Match Point!"*, *"Roda o Tigrinho!"*, *"Ninguém acertou!"*, *"E o grande campeão do caos é..."*).
2. **Perguntas Dinâmicas + 11 Idiomas (`POST /api/tts` no servidor com cache):**
   - O servidor chama o Gemini TTS passando **direção de estilo conforme a fase** (carismático na rodada normal, dramático em Match Point/Chefão, nativo no idioma sorteado na Coruja Roxa) e faz **cache por `hash(lang + style + text)`** para nunca gerar duas vezes a mesma pergunta.
3. **Fallback Automático (Sem API Key / Offline):**
   - Se `GEMINI_API_KEY` não estiver configurada, cai suavemente no `window.speechSynthesis` filtrando primeiro por vozes `Online (Natural)` do navegador.

### Casting de Vozes Gemini TTS (Selecionável no Lobby)
| Persona no Estúdio | Voz Gemini | Perfil / Uso |
| :--- | :---: | :--- |
| 🎤 **Apresentador (padrão)** | `Puck` | Euforia de programa ao vivo, ar cúmplice e uma pausa seca antes da tirada |
| 🎤 **Apresentadora (opção 2)** | `Aoede` / `Kore` | Confiança diante do absurdo, com entradas mais suaves |
| 👑 **Voz dramática (chefão / ponto decisivo)** | `Fenrir` | Falso suspense, com o nome e a informação em primeiro plano |

### Prompt de Direção de Atuação (Enviado ao Gemini TTS)
- **Chamadas de palco.** Use um ataque musical e uma pausa seca. Termine a tirada com a convicção de quem tem certeza de que até o fiasco estava no programa.
- **Leitura da pergunta.** Conserve o enunciado, com ritmo firme, o idioma sorteado e dicção nativa quando houver voz disponível.
- **Chefão e ponto decisivo.** Reduza o volume no suspense e suba na revelação. Dê espaço para ouvir o nome e o resultado.

### Sincronização com `QUESTION_READING` (Regra do Servidor)
No `GameRoom.js`, a fase `QUESTION_READING` dura:
```text
duração = min(7, max(4, ceil(palavras * 0.32))) segundos
```
O ciclo de áudio do narrador segue **4 passos exatos**:
1. **Entrada em `QUESTION_READING`:** `soundEngine.duckBGM(-14, 250)` + ativa filtro low-pass (`650Hz`) ➔ dispara `voiceHost.speak(questionText, speechLang)`.
2. **Enquanto fala (`utter.onstart`):** BGM permanece contida; nenhum SFX alto interrompe a leitura.
3. **Ao terminar naturalmente (`utter.onend`):** Restaura suavemente a BGM (`unduckBGM(300)`).
4. **Transição `QUESTION_READING → QUESTION`:** Se o tempo acabou e a fala ainda estava rodando, chama `speechSynthesis.cancel()` imediatamente, toca o **Gongo de TV Japonesa ("VALENDO!")** e libera a BGM de tensão total!

### Frases Curtas / Bordões Opcionais (Sem Poluir)
O narrador pode soltar chamadas curtas (`< 1,8s`) apenas em **marcos grandes** (nunca em toda jogada):
- Entrada de chefão — *“Interrompemos a programação!”* (ou silêncio dramático seguido da vinheta do chefão).
- Ponto decisivo — *“Segura o troféu, produção!”*
- Fim de jogo — *“Confete autorizado!”*

---

## 2. Plateia Viva (Reações de Auditório)

A plateia toca **apenas no Telão (`HostView`)** (e no modo Solo/Remoto), sempre curta (`0,8s–2,5s`) e controlada pelo `crowdGain`:

| Gatilho no Jogo | Reação da Plateia | Duração | Papel Emocional |
| :--- | :--- | :-: | :--- |
| Acerto normal / maioria acertou | Aplausos calorosos de estúdio | `1,6s` | Recompensa coletiva |
| Acerto em 1º com `winStreak >= 3` | Aplausos + assovio / *"Uhuuul!"* | `2,0s` | Destaca quem está imparável |
| Sabotagem pesada ou Carta Lendária | *"OOOOOH!!"* chocado de auditório | `1,2s` | Amplifica a maldade e o drama |
| Ninguém acertou no `REVEAL` | *"Aaaah..."* decepcionado + vaia cômica leve | `1,5s` | Humor de programa ao vivo |
| Jogador cai no Fiado (`inDebt`) | Risadinha abafada / *"ihhh..."* | `1,0s` | Zoação leve |
| Vitória no Pódio (`GAME_OVER`) | Aplausos longos + gritos de festa | `3,5s` | Clímax da partida |

### Bibliotecas Reais Recomendadas (Plateia de Gente de Verdade)
Para substituir qualquer ruído sintetizado por **plateia humana real** (sem risco de copyright):
- **Freesound (CC0 / Domínio Público)** e **Wikimedia Commons (CC0 / CC BY)** — já incluídos como amostras reais em `identidade-auditiva-projeto/plateia-real/` (`crowd_applause.wav`, `crowd_oooh.mp3`, `crowd_laugh.wav`, `crowd_boo.wav`).
- **Mixkit Free SFX** (`mixkit.co/free-sound-effects/crowd/` e `/applause/`) — biblioteca gratuita adicional de reações de estúdio.

---

## 3. Tratamento Especial dos 11 Idiomas (`i18n`)

O jogo possui **51.227 perguntas localizadas em 11 idiomas** (`server/data/i18n/languages.json`), cada um com seu campo `speechLang` (`pt-BR`, `en-US`, `es-ES`, `ru-RU`, `ja-JP`, `ko-KR`, `zh-CN`, `fr-FR`, `de-DE`, `tr-TR`, `ar-SA`).

### Caso A — 9ª Chefe: 🦉 A Coruja Roxa (`purple_owl`)
1. **Invasão:** Toca o stinger exclusivo da Coruja Roxa (**piado de coruja + jingle paródia de 2 notas ascendentes estilo notificação ameaçadora de app de idiomas**).
2. **Leitura no Telão (`HostView`):** Passa `utter.lang = publicState.question.speechLang` para o `voiceHost.speak()` — o narrador lê a pergunta **no idioma sorteado** (Japonês, Russo, Árabe, Coreano, etc.)!
3. **Fallback de Voz:** Se o sistema operacional do Host não tiver voz instalada para aquele `speechLang` específico, ainda dispara o jingle temático + efeito vocal estilizado para não falhar silenciosamente.

### Caso B — Carta `babel_curse` (Torre de Babel)
1. **No Telão (`HostView`):** A pergunta e o narrador **continuam normalmente em `pt-BR`** (pois o efeito é só na vítima). No `battleFeed`, toca o stinger da família `trapaca` com leve eco místico.
2. **No Celular da Vítima (`PlayerView`):** Ao detectar o efeito ativo em `privateState.effects`, dispara um **alerta pessoal de *glitch* vocal + sino agudo** (`babel_hit`) + vibração `[60, 40, 80]`.
