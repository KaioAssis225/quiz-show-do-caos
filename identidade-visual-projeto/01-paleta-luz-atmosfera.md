# 🎨 01 — Paleta Oficial, Iluminação & Atmosfera de Estúdio

A luz no **Quiz do Caos!** funciona como um **diretor de fotografia ao vivo**: ela diz ao jogador o que sentir antes mesmo de ele ler qualquer texto na tela.

---

## 1. Paleta Base (Design Tokens)

### Fundos de Estúdio (Escuros Profundos para Alto Contraste)
| Token | Hex | Uso |
| :--- | :---: | :--- |
| `studio-deep` | `#090D26` | Base do palco, profundidade máxima e bordas de vinheta |
| `studio-navy` | `#0B1033` | Céu do estúdio, painéis escuros e superfícies reflexivas |
| `studio-royal` | `#161D52` | Zona iluminada do fundo e gradiente principal do palco |
| `studio-surface` | `#1E296B` | Painéis, molduras secundárias e bancadas em repouso |

### Cores de Destaque (A Assinatura do Show)
| Token | Hex | Papel Visual |
| :--- | :---: | :--- |
| `gold-bright` | `#FDE047` | Brilho especular de troféu, bordas metálicas e luz principal |
| `gold-show` | `#FACC15` | Ouro oficial do programa (placas, destaques, pontuação) |
| `gold-deep` | `#B45309` | Chanfro inferior 2.5D e sombra metálica dourada |
| `neon-cyan` | `#38BDF8` | Holofote esquerdo, tecnologia, decisão e foco |
| `neon-magenta` | `#EC4899` | Holofote direito, energia pop japonesa e euforia |
| `electric-blue` | `#1D4ED8` | Botões principais de auditório (alternativas A/B/C/D) |

### Cores Semânticas (Feedback Instantâneo)
| Token | Hex | Significado |
| :--- | :---: | :--- |
| `hit-emerald` | `#10B981` | Alternativa correta, ganho de pontos, confirmação positiva |
| `alert-amber` | `#F59E0B` | Atenção, metade do tempo, iluminação de bastidores/loja |
| `danger-crimson` | `#DC2626` | Últimos 5 segundos, erro, bloqueio e Modo Alerta Máximo |
| `danger-dark` | `#2B070C` | Fundo dramático de alta tensão / sirene |

---

## 2. Os 6 Modos de Iluminação do Estúdio

Em vez de trocar de "tema" abruptamente, o estúdio faz **crossfade suave (`450ms–700ms`)** entre 6 presets de luz:

| Modo | Onde entra | Luz Dominante | Holofotes | Vinheta / Atmosfera |
| :--- | :--- | :--- | :--- | :--- |
| **1. Show Clássico** | Menu & Lobby | Azul Royal `#161D52` + Ouro `#FACC15` | 3 feixes lentos (ouro, ciano, magenta) | Poeira dourada flutuando, brilho acolhedor |
| **2. Sala de Decisão** | Veto de Temas | Ciano `#38BDF8` + Índigo `#1E1B4B` | 2 feixes frios convergindo no painel central | Atmosfera limpa, foco estratégico |
| **3. Foco no Telão** | Leitura da Pergunta | Estúdio escurecido 40% (*dimmer*) | 1 holofote branco-dourado cravado no centro | Fundo contido para 100% de legibilidade |
| **4. Adrenalina** | Hora da Resposta | Evolui: Azul → Âmbar → Vermelho (5s finais) | Feixes aceleram conforme o timer cai | Borda pulsa em vermelho nos últimos 5s |
| **5. Bastidores Quentes** | Intervalo / Loja | Âmbar `#F59E0B` + Roxo Escuro `#2E1065` | Spots individuais quentes tipo vitrine | Quebra de temperatura, clima de mercado noturno |
| **6. Alerta Máximo** | Rodada Especial / Clímax | Carmesim `#DC2626` + Preto `#160406` + Ouro | Sirenes vermelhas giratórias cruzadas | Névoa vermelha subindo do chão + faíscas |
| **7. Apoteose** | End Game / Pódio | Ouro `#FDE047` + Branco Quente + Magenta | Feixes apontando para o alto em leque + feixe vertical no 1º lugar | Chuva de confete em 2 camadas de profundidade |

---

## 3. Elementos de Atmosfera 2.5D

Para o palco "respirar" mesmo quando ninguém está clicando:
- **Holofotes Volumétricos (*Light Shafts*):** Cones translúcidos (`opacity: 0.12–0.22`, `mix-blend-mode: screen`) ancorados no teto fazendo varredura lenta em arco.
- **Piso Reflexivo:** Reflexo vertical suave e borrado (`blur(12px)`, `opacity: 0.25`) dos neons e bancadas no chão escuro do palco.
- **Partículas de Profundidade:**
  - *Fundo:* pontinhos lentos e pequenos (`2–3px`, baixa opacidade) criando sensação de ar de estúdio.
  - *Frente (em momentos de clímax/vitória):* confetes ou faíscas maiores e levemente desfocadas (`blur(1–2px)`) cruzando perto da "lente da câmera".
- **Vinheta de Lente:** Escurecimento sutil nos 4 cantos (`radial-gradient`) que mantém o olhar sempre preso no centro do espetáculo.
