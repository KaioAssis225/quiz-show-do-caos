# 📺📱 01 — Arquitetura Dual-Screen, Mixagem & Háptico

O maior erro em jogos party web (estilo *Jackbox*) é deixar música e narrador tocando em todos os celulares ao mesmo tempo — gerando eco, atraso de rede e fadiga em 2 minutos. Esta especificação resolve isso pela raiz.

---

## 1. Matriz de Responsabilidade Sonora (Palco vs. Controle)

| Camada Sonora | 📺 Telão (`HostView`) | 📱 Celular (`PlayerView` — Padrão) | 💻 Celular (`Modo Solo/Remoto`) |
| :--- | :---: | :---: | :---: |
| **BGM Adaptativa (Trilha)** | ✅ Sim (Canal Principal) | ❌ Mudo | ✅ Sim (Volume reduzido `0.65`) |
| **Narrador (`voiceHost.js`)** | ✅ Sim (com *ducking*) | ❌ Mudo | ✅ Sim |
| **Plateia (Aplausos, "Oooh", Vaia)** | ✅ Sim | ❌ Mudo | ✅ Sim |
| **Stingers de Chefão / Reveal / Pódio** | ✅ Sim | ❌ Mudo | ✅ Sim |
| **Roleta do Tigrinho (Áudio principal)** | ✅ Sim | ❌ Mudo | ✅ Sim |
| **Micro-SFX Táteis (Botão, Carta, Trava)** | ✅ Só se `isHostPlaying = true` | ✅ Sim (`< 250ms`, seco) | ✅ Sim |
| **Alerta Pessoal de Sabotagem Recebida** | ✅ No `battleFeed` (som geral) | ✅ Sim (som pessoal na vítima) | ✅ Sim |
| **SFX de Minigames Locais (Gelo, Tinta)** | ✅ Só se `isHostPlaying = true` | ✅ Sim | ✅ Sim |
| **Vibração Háptica (`navigator.vibrate`)** | ❌ N/A | ✅ Sim (Android / browsers compatíveis) | ✅ Se suportado |

### Regras Especiais de Modo
1. **Modo Host-Jogador na Mesma Aba (`isHostPlaying = true`):**
   - O `HostView` acumula o canal do Palco + os micro-SFX táteis do próprio jogador, **sem disparar eventos duplicados** (o `soundEngine` aplica *debounce* de `45ms` por `sfxId`).
2. **Toggle `"🔊 Modo Remoto / Discord"` no Celular:**
   - Para grupos jogando à distância (sem TV compartilhada ou sem compartilhamento de áudio), o jogador pode ativar um botão no topo do `PlayerView` que habilita BGM + Narrador + Plateia localmente.

---

## 2. Topologia de Mixagem (Web Audio API)

Para que **5 cartas jogadas ao mesmo tempo** + **plateia** + **BGM** nunca distorçam (*clipping*) nem virem barulho caótico, todo o áudio passa por uma cadeia de mixagem profissional:

```text
  [ BGM Synth / Loops ] ──▶ BiquadFilter (Low-Pass) ──▶ bgmGain (Ducking) ──┐
                                                                             │
  [ SFX / Cartas / UI ] ──────────────────────────────▶ sfxGain ─────────────┼──▶ DynamicsCompressorNode ──▶ MasterGain ──▶ Destination
                                                                             │        (Limiter suave)
  [ Plateia / Ambience ] ─────────────────────────────▶ crowdGain ───────────┘
```

### Níveis de Referência (Ganho Padrão)
| Bus | Ganho Padrão | Papel na Mix |
| :--- | :---: | :--- |
| **`masterGain`** | `0.90` | Controle global + botão Mute |
| **`bgmGain`** | `0.38` | Nunca compete com voz nem stingers; cai para `0.10` (`-12dB` a `-16dB`) em *ducking* |
| **`sfxGain`** | `0.78` | Camada de foco principal (cliques, cartas, acertos, chefões) |
| **`crowdGain`** | `0.48` | Atmosfera de auditório — presente nos picos, discreta no fundo |

### Compressor de Segurança (`DynamicsCompressorNode`)
- `threshold: -10` dB
- `knee: 12` dB
- `ratio: 6`
- `attack: 0.004` s (segura transientes de múltiplas cartas)
- `release: 0.15` s

---

## 3. Política Anti-Poluição Sonora (*Voice Stealing & Cooldown*)

Em rodadas caóticas com 6–8 jogadores + bots:
- **Cooldown por SFX:** Nenhum efeito idêntico pode disparar mais de 1 vez a cada `60ms` (exceto `ice_tap` e `tigrinho_tick`, que têm ritmo próprio).
- **Fila curta no `battleFeed`:** Se 3 cartas chegam no mesmo frame, escalonar os stingers em **`+90ms`** cada (efeito "metralhadora limpa" em vez de explosão embolada).
- **Prioridade Máxima:** Stingers de **Carta Lendária**, **Invasão de Chefão** e **Reveal** aplicam *micro-ducking* de `-8dB` por `600ms` na BGM para cortar limpo na mix.

---

## 4. Padrões de Feedback Háptico no Celular (`navigator.vibrate`)

Wrapper seguro (`vibrate(pattern)` que ignora silenciosamente no iOS/desktop):

| Evento no Celular | Padrão (`ms`) | Sensação Física |
| :--- | :--- | :--- |
| Selecionar carta / passar o dedo | `[12]` | Clique seco de papelão |
| Jogar carta / travar resposta | `[20, 25, 35]` | Impacto firme de botão de auditório |
| Martelada no gelo (`MinigameIce`) | `[18]` (sobe para `[45]` ao quebrar) | Batida seca → estilhaço |
| Receber sabotagem (`splat`, `freeze`, `babel`) | `[60, 40, 80]` | "Susto" imediato na mão |
| Últimos 3 segundos sem responder | `[15]` a cada `1s` | Pulso de urgência discreto |
| Acerto / Vitória no Pódio | `[30, 40, 30, 40, 90]` | Celebração na palma da mão |
| Erro / Nome Sujo (`inDebt`) | `[120]` | Peso seco de derrota |
