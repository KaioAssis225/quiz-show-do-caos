# Quiz do Caos — Relatório da edição P0 a P2

**Situação** — Alterações aplicadas e validadas localmente. Publicação em produção fora desta entrega. Sem novas lojas, eventos sazonais ou monetização.

A edição dá ao grupo mais formas de participar durante a espera, jogar em equipe e pedir revanche. A hipótese de produto é que essas mudanças aumentem a conclusão de partidas e o retorno do grupo. Ainda faltam dados de produção para medir esse efeito.

## O que muda para quem joga

### P0 — Ritmo e interação

- A pessoa que já respondeu acompanha quantos participantes responderam. Na final, o contador considera somente os dois finalistas.
- O painel oferece oito reações nos intervalos da partida. O telão mostra o nome, o personagem e a reação. O anfitrião pode desativá-las. O servidor limita cada participante a uma reação a cada três segundos.
- O jogo reconhece ataques recorrentes, provocações recíprocas, revanche, troca de liderança, saída do último lugar para o primeiro, acerto no último segundo, erro coletivo, sequências, vitória sobre chefão e proteção de aliado.
- O apresentador usa o contexto da partida nas falas de revelação. A narração usa a síntese de voz disponível. Não houve gravação de novas vozes. O jogo espaça comentários repetidos e conserva até 40 destaques na memória da partida.
- O relatório de ritmo mede fases, espera, uso de cartas, reações, conclusão, revanche e retorno de anfitriões. A seção de medição abaixo explica a amostra e os limites.

### P1 — Opções de partida e celular

| Recurso | Comportamento |
| --- | --- |
| Intensidade | De boa permite 1 ataque direto recebido por pessoa na rodada, Resenha permite 2 e Sem amizade permite 4. Resenha é o padrão. Chefões específicos podem reduzir o limite. |
| Equipes | O anfitrião ativa no lobby com 4, 6 ou 8 participantes, incluindo bots. A ordem de entrada alterna entre A e B. Valem os pontos somados. Na apuração vence a equipe que alcança a meta e supera a outra. Em empate, a partida continua. |
| Proteção | Cada participante pode dar um escudo a um colega durante a preparação, uma vez por partida. O escudo vale naquela rodada. Cartas de alvo direto e bots respeitam a divisão entre aliados e adversários. Efeitos globais ainda podem atingir o grupo. |
| Resultado | O telão mostra os dois times e os nomes dos vencedores. Integrantes da equipe ganhadora recebem a vitória nas estatísticas de conta elegíveis. A Copa individual e o Tudo ou Nada ficam desativados nas equipes. |
| Melhores momentos | O jogo monta uma sequência animada com até quatro destaques e o resultado. A reprodução começa ao tocar no botão e dura 12 segundos. É uma retrospectiva dentro do jogo. O arquivo compartilhável continua sendo uma imagem PNG. |
| Celular | Após tocar na carta, é possível deslizar para cima para jogá-la. O gelo aceita inclinações alternadas com permissão e mantém os cinco toques. Há vibração em aparelhos compatíveis, aviso de conexão lenta e solicitação para manter a tela ligada enquanto se joga. |

O aviso de conexão verifica o tempo de resposta a cada oito segundos com a tela visível. Aparece quando a resposta demora mais de 900 ms ou expira. A disponibilidade de sensores, vibração e tela ativa depende do dispositivo e das permissões do navegador.

### P2 — Final e continuidade da turma

**Tudo ou Nada** é opcional. No modo individual, se o líder vencer e o segundo colocado estiver com pelo menos 90% da meta, os dois recebem uma última pergunta. Para a meta de 2.000 pontos, o corte é 1.800. Há 12 segundos de resposta, sem cartas. O primeiro acerto vence. Se ambos errarem ou não responderem, o líder mantém a vitória. Quem acerta e vence recebe pelo menos 100 pontos e o suficiente para superar o placar anterior do líder. O restante da sala pode torcer uma vez por um finalista, sem alterar os pontos.

**Histórico da turma** é opcional e fica no navegador do anfitrião. Ele guarda até 60 partidas por nome de programa e consolida jogadores humanos pelo apelido. Inclui vencedor mais recente, vitórias, precisão, recorde de pontos, melhor sequência de vitórias, sabotagens, alvo mais frequente, personagem mais usado e maior desvantagem superada ao assumir a liderança em uma rodada regular.

Use um nome de programa diferente para cada grupo. Programas sem nome dividem o mesmo histórico. Apelidos iguais podem misturar estatísticas. Trocar de navegador ou limpar os dados locais pode perder o histórico. A exclusão pede confirmação e impede que a partida aberta reapareça após sincronizar ou recarregar. Para isso, permanece apenas uma marca com o horário do resultado apagado até a próxima gravação.

## Recursos da edição anterior preservados

- Primeira carta obrigatoriamente de sabotagem, inclusive em revanche. A distribuição reserva as cartas iniciais antes das extras.
- Treino com três perguntas, dois bots e Tinta de Lula na abertura, com orientações na primeira rodada.
- Convite por WhatsApp, nome de programa, modo streamer para ocultar os dados de entrada no telão e quatro pacotes de temas além do catálogo completo.
- Retrospectiva, imagem PNG, compartilhamento e desafios de revanche.
- Os novos textos foram integrados aos 11 idiomas. O catálogo de interface soma 841 chaves por idioma. A revisão visual desta edição foi em português.

## Medição de ritmo e retorno

No cenário controlado de quatro participantes, o relógio de teste avançou até as marcações de Pronto em 1, 2, 3 e 4 segundos. A leitura durou 6 segundos. As respostas chegaram em 2, 4, 6 e 10 segundos. A revelação durou 8 segundos.

| Indicador da simulação | Resultado |
| --- | ---: |
| Tempo médio até Pronto | 2,5 s |
| Preparação até todos estarem prontos | 4 s |
| Espera individual após responder | 8, 6, 4 e 0 s |
| Espera média após responder | 4,5 s |
| Rodada regular medida, sem veto ou intervalos extras | 28 s |

A pessoa mais rápida esperou oito segundos pela última resposta. Esse é o intervalo em que o contador e as reações podem ajudar. Os tempos foram definidos pelo teste para conferir o cálculo. Não representam o comportamento médio do público.

### Como consultar os indicadores

- `npm run relatorio:ritmo` agrega registros marcados como produção com `NODE_ENV=production`. Para ver o ambiente local, use `npm run relatorio:ritmo -- --local`.
- O comando usa os arquivos diários de telemetria do servidor ou o diretório indicado por `TELEMETRY_DIR`. Registros antigos sem ambiente são ignorados. `TELEMETRY=off` desativa novas gravações.
- O resumo traz salas criadas e com início de partida, partidas iniciadas e concluídas, revanches iniciadas pelo botão, equipes, finais, tempos e interações. A preparação, a leitura e a resposta usam rodadas regulares. A espera, a revelação efetiva e as interações usam os totais registrados no encerramento da partida. Tempos de treino e da pergunta extra não entram nas médias das rodadas regulares.
- O retorno usa o identificador derivado do dispositivo do anfitrião. Conta uma nova partida entre os dias 1 e 7 após o primeiro dia observado, em UTC, apenas para quem já completou a janela. Revanche no mesmo dia não conta como retorno. O resumo não exibe identificadores, nomes ou códigos de sala.
- Sem dados elegíveis, médias e proporções aparecem como `null`. Não havia registros de produção identificados no ambiente analisado. O retorno do dispositivo é uma aproximação do retorno do grupo.

## Validação da entrega

| Verificação | Resultado |
| --- | --- |
| Testes automatizados | 111 aprovados, 0 falhas e 0 ignorados em 22 arquivos. A nova suíte acrescentou 11 cenários. |
| Compilação e tamanho | Compilação de produção concluída. 10,05 MB sem áudio para um limite de 12 MB. O pacote total tem 194,91 MB, incluindo 184,86 MB de áudio carregado sob demanda. |
| Lighthouse 13.5.0 móvel | Duas medições locais da página inicial com 97 em desempenho, 100 em acessibilidade, 100 em boas práticas e 100 em SEO. Maior elemento visível em 2,5 segundos. |
| Navegador | Chromium com telão de 1366 × 768 e jogador de 360 × 740. Um anfitrião e um jogador em páginas separadas, com os demais participantes simulados no servidor. |
| Equipes e revanche | Testes de 2x2, 3x3, 4x4, quantidade inválida, empate, bloqueio de ataque entre aliados, proteção única e reinício. Conferidos no navegador o placar, a reação, o resultado, a retrospectiva e duas partidas no histórico após a revanche. |
| Final | Testes de corte, virada do vice, dois acertos, dois erros, voto único, rejeição da resposta do espectador e limpeza na revanche. Conferidos no navegador a torcida, a contagem e o resultado. |
| Celular | Toque e deslize, cinco inclinações alternadas, chamadas de vibração e ativação e liberação do bloqueio de tela com APIs simuladas. |
| Histórico | Corrigida a reinserção da partida após apagar. Verificadas a ausência de duplicata, a persistência da exclusão após recarregar e a gravação de uma revanche como novo resultado. |
| Telemetria | Relógio controlado e registros sintéticos para validar espera, separação por ambiente e retorno com janela completa. |

O Lighthouse cobre a página inicial local. A fluidez durante partidas, a latência em redes móveis e o comportamento em aparelhos físicos precisam de validação em campo. Os testes de navegador usaram avanço controlado de fases e placares preparados para alcançar os casos de vitória.

## Próxima decisão de produto

Antes de alterar os tempos padrão, observar grupos reais de quatro e oito participantes. Comparar o tempo até Pronto, a espera após responder, a conclusão e a revanche. Testar se jogadores identificam o colega que podem proteger e entendem por que entraram na final. Verificar em Android e iPhone o comportamento dos sensores, inclusive quando a pessoa nega permissão. Avaliar o retorno após a primeira janela completa de sete dias.
