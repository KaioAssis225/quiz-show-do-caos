# 🎬 Bíblia Visual do Projeto — Quiz do Caos!

Guia oficial de **Direção de Arte, Cenário 2.5D, Iluminação, HUD, Câmera e Motion** do **Quiz do Caos!** — pensado para transformar a interface web em um **programa de auditório 2.5D vivo**, com profundidade, ritmo televisivo e alma.

> **Escopo desta pasta:** 100% identidade visual do jogo (palco, cores, luz, camadas 2.5D, tipografia, interface, transições e jornada do Menu ao End Game).  
> Para a direção visual específica do baralho, consulte [../identidade-visual-cartas/README.md](../identidade-visual-cartas/README.md).

---

## 1. Conceito Central: "Estúdio de TV 2.5D Vivo"

O **Quiz do Caos!** não deve parecer um site ou dashboard com gradientes — ele deve parecer **uma transmissão de auditório caótica filmada por uma câmera viva**.

A estética combina três referências principais:
- **Espetáculo de Auditório Clássico** (*Show do Milhão* — holofotes dourados, bancadas iluminadas, piso reflexivo, botões chanfrados e placas metálicas);
- **Energia Gráfica de Game Show Japonês** (*telops* inclinados com contorno preto grosso, cortes diagonais, carimbos explosivos e humor visual imediato);
- **Profundidade Tátil 2.5D** (*Paper Mario / Balatro / Persona 5* — planos em camadas Z reais, perspectiva de palco, física de mola e iluminação reativa ao ritmo da partida).

---

## 2. Os 4 Pilares da Direção Visual

1. **Um Único Palco Contínuo:** Nunca faça cortes secos entre "páginas". O mesmo palco 2.5D permanece atrás de toda a partida — o que muda entre fases são **a iluminação, o ângulo da câmera e os painéis físicos que sobem/descem**.
2. **Iluminação Narrativa:** A cor e a intensidade da luz comunicam o estado emocional da rodada em menos de `0,2s` (azul/ouro = normal, ciano = decisão, âmbar = intervalo/loja, carmesim = pressão/alerta, verde/ouro = acerto/vitória).
3. **Volume Físico 2.5D:** Nenhum elemento importante é "chapado". Botões têm espessura clicável, placas têm sombra projetada em camada abaixo, e o chão tem perspectiva e reflexo.
4. **Dualidade Telão (TV/PC) vs. Controle (Celular):**
   - **Telão (16:9):** carrega o espetáculo visual (holofotes volumétricos, chão em perspectiva, fumaça, confete em camadas, câmera dramática).
   - **Celular (9:16):** herda exatamente a mesma paleta, tipografia e tato 2.5D, mas com fundo mais limpo e foco em **leitura instantânea e 60fps** em qualquer aparelho.

---

## 3. Mapa da Documentação

| Arquivo | O que define |
| :--- | :--- |
| [01-paleta-luz-atmosfera.md](./01-paleta-luz-atmosfera.md) | Paleta oficial (tokens HEX), os 6 modos de iluminação do estúdio e atmosfera (holofotes, névoa, reflexos, partículas) |
| [02-palco-profundidade-25d.md](./02-palco-profundidade-25d.md) | Arquitetura em 6 camadas Z reais, perspectiva CSS 3D, anatomia do palco e regras Telão vs. Celular |
| [03-tipografia-hud-componentes.md](./03-tipografia-hud-componentes.md) | Hierarquia tipográfica, estilo *telop*, botões físicos 2.5D, cronômetro reativo, placar vivo e carimbos |
| [04-jornada-visual-etapas.md](./04-jornada-visual-etapas.md) | Roteiro visual completo das **10 etapas** do jogo (Menu Inicial → End Game / Pódio) |
| [05-camera-motion-gamefeel.md](./05-camera-motion-gamefeel.md) | Movimentos de câmera, curvas *spring/bounce*, *hit-stop*, transições de TV e roadmap técnico web (60fps) |
