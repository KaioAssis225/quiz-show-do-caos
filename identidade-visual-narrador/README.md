# 🎩 Bíblia Visual do Narrador & Robozão — Quiz do Caos!

Identidade visual oficial do apresentador **O Ringmaster Caótico (Puck)** e de seu assistente de teleprompter **O Robozão da Produção**, no padrão 2.5D (*Paper Mario × Brawl Stars × Game Show de Auditório*).

## 1. O Ringmaster Caótico (Narrador / Puck)
- **Visual oficial:** Cartola roxo-escura flutuante com broche `?` dourado brilhante, cabelo roxo-escuro arrepiado, olhos dourados afiados, smoking roxo/carmesim com ombreiras douradas de franja, gravata borboleta dourada, luvas brancas e microfone retrô dourado.
- **Asset de produção:** `client/public/assets/narrator/narrador-sheet.webp` (`1024×1024`, grade 2×2).
- **Mapeamento da Grade 2×2:**
  - **Superior Esquerdo (`0% 0%`) — `apresentando`:** Lobby, Veto, Preparação normal, Mercador, Pódio.
  - **Superior Direito (`100% 0%`) — `deboche`:** Zero acertos, ninguém respondeu, sabotagem refletida, derrota no Tigrinho.
  - **Inferior Esquerdo (`0% 100%`) — `chocado`:** Todos acertaram, virada de liderança, vitória no Tigrinho.
  - **Inferior Direito (`100% 100%`) — `tenso`:** Rodada de Chefão, Match Point, Relógio Cego, Duelo.

## 2. O Robozão da Produção
- **Visual oficial:** Robô de estúdio retrô prateado e azul-real com visor LED ciano entediado (`-_-`), antena dourada torta com luz vermelha no topo, headset de estúdio, gravatinha borboleta vermelha e ficha branca de teleprompter nas garras.
- **Asset de produção:** `client/public/assets/narrator/robozao.webp` (`512×512`).
- **Quando entra:** Automaticamente em `QUESTION_READING` (quando o Robozão assume a leitura do enunciado após a deixa sarcástica do Puck).

## 3. Folha 3 — Poses Especiais P0–P2 (`narrador-sheet-3.webp`)
- **Asset de produção:** `client/public/assets/narrator/narrador-sheet-3.webp` (`1024×1024`, grade 2×2).
- **Mapeamento da Grade 2×2:**
  - **Superior Esquerdo (`0% 0%`) — `final_tudo_ou_nada`:** Final súbita *Tudo ou Nada* (microfone ao alto com raios dourados).
  - **Superior Direito (`100% 0%`) — `equipes_versus`:** Abertura do *Modo Equipes* (Time A × Time B com brilho coral/ciano).
  - **Inferior Esquerdo (`0% 100%`) — `comeback_surpresa`:** Virada da lanterna (`comeback`) e acerto no último segundo (`last`).
  - **Inferior Direito (`100% 100%`) — `claquete_recap`:** Retrospectiva *Melhores Momentos* de 12s (piscadinha + claquete + confete).
