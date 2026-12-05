# Protocolo de Playtest Silencioso com Novatos (`W4-T06`)

> Baseado em Sakurai #017, #085, #167 e #246: observar onde o jogador **olha, hesita ou entedia** sem explicar verbalmente as regras antes da partida.

## 1. Objetivo & Metas
- Recrutar **3 a 4 pessoas que nunca jogaram Quiz do Caos!** (idealmente em uma TV/monitor compartilhado + celulares pessoais via QR Code na mesma rede).
- Validar a hipótese de onboarding:
  - **Funil Lobby -> Rodada 1:** `>= 90%` dos celulares entram na sala sem ajuda externa.
  - **Duração da fase VETO:** `< 15s` com `settings.vetoPoolSize = 8`.
  - **Primeira jogada de carta / interação no Mercador:** zero bloqueio nas dicas de primeira vez (`qdc.seenTips.v1`).

## 2. Regras para o Facilitador (Zero Spoiling!)
1. **Não explique o jogo verbalmente.** Entregue apenas a instrução física: *"Abra a câmera/navegador no celular e entre na sala exibida na TV."*
2. **Silêncio durante a partida.** Não diga *"clique ali"*, *"agora é hora de sabotar"* ou *"arraste o gelo"*. Se um jogador perguntar *"o que isso faz?"*, responda apenas *"tente descobrir pela tela"* e anote o ponto de atrito.
3. **Configuração da sessão de teste:**
   - Preset `standard` (ou `fast` em teste relâmpago), modo `ladder`, `vetoPoolSize: 8`, `underdogAssist: true`.
   - Limpe `localStorage` (`qdc.seenTips.v1` e `qdc.hostProgress.v1`) nos celulares e no Host antes do teste.

## 3. Roteiro de Observação por Momento

| Momento | O que medir (Tempo / Taxa) | Sinais de Atrito a Observar |
| :--- | :--- | :--- |
| **Entrada (QR / Código)** | Tempo até todos no Lobby (`< 45s`) | Dificuldade com código de 4 letras, escolha de avatar ou botão Entrar abaixo da dobra |
| **Veto Rápido (`vetoPoolSize=8`)** | Tempo até confirmar voto (`< 15s`) | Olhar perdido no celular vs TV, dúvida se precisa escolher 1 ou 2 temas |
| **1ª Preparação (Cartas 5:7)** | % que joga carta antes de `PRONTO ✓` | Título/custo ilegível, dúvida entre jogar em si mesmo vs escolher alvo (`tips.firstTargetCard`) |
| **1ª Pergunta + Sabotagens** | Tempo de reação sob Gelo / Tinta / Pombo | Jogador não percebe como limpar o obstáculo sem leitura extra |
| **1º Mercador + Tigrinho** | % que compra carta ou gira Tigrinho (`tips.firstMerchant`) | Confusão com Cheque Especial (fiado) ou desconto `-25%` do Lanterna |
| **1º Chefão & 1º Duelo** | Clareza de `tips.firstBoss` e `tips.firstDuel` | Dúvida entre apostar na arquibancada vs esperar os duelistas |
| **Fim de Jogo & Revanche** | Clique espontâneo em Revanche Expressa | Pódio 2-1-3 demorado ou CTA de nova mesa pouco visível |

## 4. Template de Registro (Top 5 Atritos -> Issues)

Preencher após cada sessão com 3-4 novatos e converter os **Top 5 atritos** em issues priorizadas:

1. **[Atrito #1 — Severidade Alta/Média/Baixa]:** Fase `___` · Quantos travaram: `_/4` · O que fizeram vs o que esperavam -> **Issue sugerida:** `...`
2. **[Atrito #2]:** `...`
3. **[Atrito #3]:** `...`
4. **[Atrito #4]:** `...`
5. **[Atrito #5]:** `...`

## 5. Registro Inicial (Pré-Playtest de Equipe)
- Status atual: **Pronto para execução em mesa real** — Veto reduzido para `8` temas em disputa, `FirstTimeTip` não-bloqueante ativo em 4 marcos iniciais (`firstMerchant`, `firstBoss`, `firstTargetCard`, `firstDuel`), textos mobile mínimos de `12px` (`text-xs`) e `AudioMixerPopover` acessível em TV e celular.
