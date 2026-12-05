# ⚙️ 05 — Engenharia Web Audio & Spec de Handoff Técnico

Especificação pronta para implementação no cliente React/Vite (para enviar ao **Claude / Core** quando quiserem evoluir o áudio real do jogo).

---

## 1. Arquitetura Híbrida: Procedural First + Samples Opcionais

O `client/src/utils/soundEngine.js` (v2) funciona em **camada dupla**:
1. **Motor Procedural (Web Audio API):** Todo SFX e camada rítmica básica tem uma função sintetizada garantida — o jogo **nunca quebra** nem fica mudo se faltar um arquivo `.ogg`.
2. **Camada de Samples (`AudioBuffer` cacheado):** Qualquer arquivo colocado em `client/public/audio/<id>.ogg` assume automaticamente aquele som com fidelidade de estúdio.

### Padrão Central (`playSound`)
```js
// Pseudocódigo da API pública do SoundEngine v2
playSound(id, { bus = 'sfx', pitchSemitones = 0, volume = 1, cooldownMs = 60 } = {})
// 1. Verifica mute / canal (host vs player) / cooldown por id
// 2. Se AudioBuffer(id) estiver carregado em cache -> toca com playbackRate = 2^(pitchSemitones/12)
// 3. Senão -> executa fallbackSynth[id]({ pitchSemitones, volume })
```

### Estrutura de Pastas de Assets (Opcional e Incremental)
```text
client/public/audio/
├── bgm/
│   ├── bgm_lobby.ogg
│   ├── bgm_prep.ogg
│   ├── bgm_question.ogg
│   ├── bgm_merchant.ogg
│   ├── bgm_minigame.ogg
│   └── bgm_boss.ogg
├── crowd/
│   ├── crowd_applause.ogg
│   ├── crowd_oooh.ogg
│   ├── crowd_boo.ogg
│   └── crowd_victory.ogg
├── cards/
│   ├── sfx_card_trapaca.ogg
│   ├── sfx_card_conhecimento.ogg
│   ├── sfx_card_defesa.ogg
│   ├── sfx_card_caos.ogg
│   └── sfx_card_lendaria.ogg
└── bosses/
    └── sfx_boss_<bossId>.ogg   # 9 arquivos opcionais (fallback procedural garantido)
```

---

## 2. API Recomendada do `SoundEngine` v2 (`client/src/utils/soundEngine.js`)

| Método | O que faz |
| :--- | :--- |
| `unlock()` | Desbloqueia `AudioContext` no primeiro clique do usuário (`App.jsx`) |
| `setRole('host' \| 'player' \| 'remote')` | Aplica automaticamente a matriz Dual-Screen (silencia BGM/Crowd no `player`) |
| `setChannelVolume(bus, value)` | Controles independentes no header (`bgm`, `sfx`, `crowd`, `master`) |
| `setPhaseMusic(phase, opts)` | Gerencia a Máquina de Estados da BGM (`isBossRound`, `minigameId`, crossfade e mute no `blind_clock`) |
| `setTensionLevel(level)` | `0` (normal), `1` (últimos 5s: hi-hat + pitch escalation) |
| `duckBGM(db = -14, ms = 250)` / `unduckBGM(ms = 300)` | Abaixa BGM + fecha low-pass (`650Hz`) durante fala do narrador ou stingers grandes |
| `playCardStinger(family, cardId)` | Dispara assinatura da família (com fila escalonada de `+90ms` se várias chegarem juntas) |
| `playCorrect(winStreak = 0)` | Aplica *pitch escalation* de `+2 semitons` por streak (até `+10`) |
| `playBossEvent(bossId, state)` | Toca `ameaca` (invasão 1.2s), `poder` ou `derrotado` |
| `playTigrinhoSpin(finalAngle, multiplier)` | Agenda ticks desacelerando sincronizados com a roleta + stinger de resultado |
| `vibrate(pattern)` | Dispara `navigator.vibrate()` com *guard* seguro no `PlayerView` |

---

## 3. Melhorias no `VoiceHost` v2 (`client/src/utils/voiceHost.js` + `/api/tts`)

1. **Motor Principal — Gemini TTS (`gemini-3.8-flash-tts`):**
   - **Bordões fixos (`playCue(cueId)`):** toca direto os áudios pré-gerados em `client/public/audio/voice/<cueId>.wav` (zero latência, zero custo em runtime).
   - **Perguntas dinâmicas (`speak(text, { lang = 'pt-BR', voice = 'Puck', style = 'host' })`):** chama `POST /api/tts` no servidor Node (com cache em memória/disco por `hash(lang+voice+style+text)`), toca via Web Audio `AudioBuffer` conectado ao compressor e dispara:
     - ao iniciar ➔ `soundEngine.duckBGM(-14, 200)`
     - ao terminar ➔ `soundEngine.unduckBGM(300)`
2. **Suporte aos 11 idiomas (`purple_owl`):**
   - Passa `publicState.question.speechLang` (`ja-JP`, `ru-RU`, `ar-SA`, etc.) para o Gemini TTS ler nativamente com entonação de apresentador de TV!
3. **Fallback automático & Cancelamento limpo:**
   - Se `GEMINI_API_KEY` não estiver no `.env` do servidor (ou falhar a rede), faz fallback transparente para `speechSynthesis` (priorizando vozes `Online (Natural)`).
   - Ao sair de `QUESTION_READING` para `QUESTION`, chama `voiceHost.stop()` imediatamente + toca `sfx_valendo_gong`.

---

## 4. Mapa de Gatilhos Reativos no Cliente (Eventos do Servidor)

| Origem no Estado (`SocketContext`) | Condição / Diff | Gatilho Sonoro |
| :--- | :--- | :--- |
| `publicState.phase` | Mudança de fase | `soundEngine.setPhaseMusic(phase, { isBossRound, minigameId })` |
| `publicState.phase === 'QUESTION_READING'` | Entrada na fase | `voiceHost.speak(question.text, { lang: question.speechLang || 'pt-BR' })` |
| `publicState.phase === 'QUESTION'` | `timeLeft <= 5` | `soundEngine.setTensionLevel(1)` + `tick_urgent` a cada 1s |
| `publicState.battleFeed` | Novo item inserido | `soundEngine.playCardStinger(item.family, item.cardId)` (escalonado `+90ms`) |
| `publicState.isBossRound` | Início da rodada com `currentBoss` | `soundEngine.playBossEvent(currentBoss.id, 'ameaca')` |
| `publicState.tigrinho.recentSpins` | Novo giro detectado | `soundEngine.playTigrinhoSpin(spin.finalAngle, spin.multiplier)` |
| `publicState.minigame` | `id === 'blind_clock'` em `MINIGAME_PLAY` | Após `1800ms`: `soundEngine.muteBGMForBlindClock()` |
| `privateState.effects` (Celular) | Novo efeito sofrido (`ice`, `ink`, `babel`, etc.) | `playSound('sfx_hit_' + effect)` + `vibrate([60, 40, 80])` |
| `publicState.players` (Reveal) | Alguém acertou vs. ninguém acertou | `playCorrect(streak)` + `crowd_applause` **ou** `playWrong()` + `crowd_boo` |
| `publicState.players` (Reveal) | Alguém atingiu `score >= targetScore` | `playSound('sfx_match_point')` |

---

## 5. Checklist de UX & Controles de Áudio

- [ ] **Unlock de Autoplay:** Desbloquear `AudioContext` no primeiro clique ("Criar Sala / Telão" ou "Entrar").
- [ ] **Controles no Header do Telão (`HostView`):** 3 botões/sliders rápidos — **🎵 Música**, **💥 Efeitos** e **🎙️ Narrador**.
- [ ] **Controles no Header do Celular (`PlayerView`):** Toggle **📳 Som/Vibração Tátil** + opção **🔊 Modo Remoto (Discord)** (desligada por padrão).
- [ ] **Silêncio de Aba Inativa (Opcional):** Reduzir `masterGain` se o usuário minimizar o celular para não vazar som fora da partida.
