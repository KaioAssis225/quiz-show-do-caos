# Roteiro de voz dos personagens do Quiz do Caos

Os 13 competidores ganharam uma personalidade de palco e três falas para cada uma de 16 situações. São **624 takes fixos em português do Brasil**. O mesmo repertório serve para personagens escolhidos por jogadores e personagens controlados pelo jogo.

## Direção de gravação

- Interprete as caricaturas do elenco com vozes originais. A graça vem do jeito de reagir, das referências de palco e dos objetos da ficha. O casting pode escolher timbres que distingam os personagens, especialmente os que compartilham uma referência visual.
- Cada linha da coluna **Fala para gravar** é um take. Use a personalidade, a direção de voz e o humor indicado como instrução de atuação. O ID, o gatilho e as rubricas ficam fora da locução.
- Grave um WAV por take em `personagens/{characterId}/{fase}/{id-do-take}.wav`. Exemplo `personagens/craque_filho/reveal/solo_correct-02.wav`. Use `lobby`, `preparation`, `reveal`, `intervention`, `minigame_reveal` e `game_over` como nomes de pasta para as tabelas deste roteiro.
- Mantenha as falas curtas, com uma ideia por take. Deixe a pausa da piada dentro da fala e dispense efeitos sonoros na gravação de voz. No Cachorro Orelha, os latidos escritos fazem parte da interpretação. Na Mana Aria, o papagaio é o interlocutor imaginado.

## Disparo no telão

| Momento | Regra de seleção |
| --- | --- |
| Lobby e início | Confirme o personagem antes de tocar a entrada. Use `lobby_join` uma vez por participante no lobby e `first_round` uma vez por partida, se houver espaço. Reconexão e atualização de estado preservam o disparo já consumido. |
| Ritmo da partida | Siga a régua do roteiro dos chefões. Abaixo de 35% da meta, deixe a reação mais aberta. Entre 35% e 74%, encurte as pausas. A partir de 75%, poupe comentários e dê peso às reações decisivas. Use a maior pontuação para identificar a faixa. |
| Chefão | Use `boss_arrival` depois da entrada do próprio chefão, se sobrar tempo em `PREPARATION`. Sua reação de revelação tem preferência. A fala do competidor entra como comentário opcional. |
| Revelação | Use `lastReveal.breakdown` para distinguir resposta enviada de ausência de resposta. Para `solo_correct` e `all_correct`, exija dois ou mais elegíveis. Conte bots e exclua desistentes imunes que ficaram sem responder. Com um único elegível que acerta, use `correct`. |
| Zero acertos e silêncio | Para `zero_correct`, exija pelo menos uma resposta e escolha um participante que errou. `no_answer` é individual e só entra após o fim do prazo, para um participante elegível sem resposta. Se toda a sala ficou em silêncio, dê prioridade à reação geral do roteiro dos chefões. |
| Sequência | Use `streak_three` na passagem de dois para três acertos consecutivos. Use `correctStreak` para essa contagem. `winStreak` conta as rodadas seguidas em que o jogador foi o primeiro a acertar. Registre a transição uma vez por rodada. |
| Cartas e defesa | Atribua a fala ao autor, ao alvo ou ao defensor conforme o resultado da ação. Use `defense_success` no bloqueio ou reflexo confirmado. Se o evento for privado ou o `battleFeed` trouxer somente texto sem autoria inequívoca, dispense a reação pública. |
| Minigame | Use `minigame_win` em `MINIGAME_REVEAL` depois do resultado. Em provas com várias mesas, confirme o vencedor daquela mesa no detalhamento. Um empate fica com a reação do narrador. |
| Pódio | Aguarde `GAME_OVER` e um `winner.id` confirmado. Dê a palavra ao vencedor depois do anúncio do narrador. Se houver tempo, escolha um único participante para `match_loss`. |

Em cada janela, escolha uma única reação de personagem. Proteja a leitura do enunciado, a contagem do Relógio Cego e o anúncio do resultado. Na revelação, prefira `streak_three`, depois `solo_correct`, `all_correct` ou `zero_correct`, e complete com `correct`, `wrong` ou `no_answer` se houver espaço. Entre participantes igualmente elegíveis, alterne a vez e evite repetir a última variante. Cancele uma fala enfileirada quando sua fase vencer.

O humor da tabela indica a interpretação do take. O retrato da bancada continua seguindo `mood`, e o gatilho da fala vem da ação que acabou de acontecer.

## Elenco e falas

### Craque Filho

**ID** `craque_filho`

**Personalidade.** Comentarista de bancada que enxerga cada rodada como um jogo de futebol. Corneta a jogada, cobra leitura de jogo e se empolga quando alguém merece aplauso. Quando erra, aceita a revisão se puder reclamar do próprio chute.

**Voz.** Médio-grave, articulado, com arrancada de narrador esportivo. Segure a primeira sílaba da palavra decisiva e solte o resto com ritmo de transmissão. Microfone, pão e prancheta funcionam como piadas pontuais.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Comenta olhando a escalação. |
| Feliz | Abre o sorriso de gol. |
| Triste | Mão na testa de quem viu o replay. |
| Maldoso | Corneta com sorriso de canto. |
| Implacável | Fala firme, como em fim de campeonato. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Microfone tá aberto já? Bora ver quem entrou pra jogar e quem veio só fazer figuração.” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Pega um pão com manteiga pra mim aí que hoje eu só saio depois do apito final.” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Todo mundo com cara de campeão no aquecimento, quero ver na hora que a bola rolar.” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bola no centro! Lê direito o telão antes de sair chutando qualquer coisa.” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Começou o jogo, rapaziada, nada de dormir no primeiro lance.” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira pergunta já vale ponto, entra ligado, porra!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Olha o tamanho do reforço que jogaram em campo contra a gente.” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Entrou o chefão! Marca em cima que esse bicho não alivia.” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Agora sim engrossou o caldo, quero ver quem pipoca pro chefão.” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Bati de primeira no ângulo! Anota aí!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Essa eu li antes mesmo da pergunta terminar, fácil demais!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Golaço, caralho! Pode ir buscar lá no fundo!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Caramba, só eu acertei essa? O resto do time ficou no vestiário!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Só a minha entrou?! Bota no replay que eu carrego essa mesa sozinho!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Chutei colocado e ninguém acompanhou, que passeio!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Aí sim! O time inteiro cravou no gabarito!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Todo mundo acertou, até parece que combinaram a jogada no intervalo.” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Porra, que leitura coletiva linda de ver!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Ninguém acertou?! Pode chamar o VAR e cancelar essa rodada inteira.” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “A gente chutou pra todo lado, menos pro gol, puta merda.” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Que vergonha coletiva, turma, zero acertos num chute só!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Isolei a bola na arquibancada, que merda de chute.” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Errei feio, não dá nem pra culpar o gramado.” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Vi a resposta certa na minha cara e cliquei na outra, vai se lascar.” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei ajeitando o corpo pra bater e o juiz apitou o fim!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Dormi no ponto e nem encostei na bola.” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Acabou o tempo antes de eu clicar, que vacilo amador!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três seguidas! Hoje eu tô pedindo música no Fantástico!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Hat-trick no telão, pode entregar a bola do jogo!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Terceira seguida na gaveta, ninguém me marca hoje!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Toma esse carrinho limpo aí, deixou o flanco aberto!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Ficou olhando só pra pergunta e tomou a carta nas costas!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Sem marcação você toma mesmo, chora lá pro juiz!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei, isso aí foi falta pra cartão vermelho, pô!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Me pegaram no contrapé bonito agora, droga.” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Bela jogada, admito, mas precisava sobrar logo pra mim?” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Li o seu passe antes mesmo de você soltar a bola, otário!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Aqui a zaga tá acordada, essa porcaria não passa não!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Defesa limpa de manual, segue o jogo!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Levei o minigame na raça, pode gritar gol!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Na hora que apertou eu chamei a responsa e resolvi!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Essa vitória vai direto pros melhores momentos!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Apita o final que o campeonato é meu, caralho!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeão! Agora traz o troféu e um pão na chapa!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Pode encerrar a transmissão com esse baile que hoje não deu pra ninguém!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Fim de jogo, mérito de quem levou, na próxima eu acerto esse esquema tático.” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje eu errei chute demais, vou pro vestiário repensar a vida.” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Parabéns pro campeão, mas a prancheta da revanche já tá aberta.” |

### Betão

**ID** `betao`

**Personalidade.** Apresentador de domingo que age como se o relógio do estúdio estivesse sempre atrasado. Abraça o caos, chama a produção pelo canto da boca e transforma até a própria derrota em encerramento de quadro.

**Voz.** Grave aberto com riso curto e respiração de palco ao vivo. Use arrancadas rápidas e uma pausa seca na hora da piada. Relógio e microfone dão a assinatura.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Conversa de bancada entre quadros. |
| Feliz | Ri e acelera a última palavra. |
| Triste | Desacelera como quem perdeu o ponto do programa. |
| Maldoso | Faz segredo com a produção. |
| Implacável | Assume o horário nobre com voz cheia. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Boa tarde, meu povo, o domingo começou oficialmente!” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Câmera dois, confere meu relógio aí que eu cheguei no segundo exato.” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Alô produção, pode soltar o áudio que eu já tô pronto!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira pergunta no ar, ao vivo e sem rede de proteção!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Rodou a vinheta, agora o couro vai comer!” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bora acelerar essa bagaça que a audiência tá olhando!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Eita porra, abre o plano aberto que o chefão nem cabe na tela!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Chegou visita pesada, produção, segura os cabos!” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Veio com vinheta cara e tudo, quero ver na hora do vamo ver.” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acertei! Põe nos melhores momentos de domingo!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Joga o holofote aqui que essa eu cravei bonito!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Na mosca, meu Brasil!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Corta tudo pra mim, só eu acertei essa joça!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Só eu?! Cadê a reprise em câmera lenta, produção?” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “No meio desse deserto só brotou o meu acerto, respeita o pai!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Parece programa ensaiado, a sala inteira cravou!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Aí sim, abraça a plateia toda que hoje tá bonito!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Gabarito geral, abre todas as câmeras!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Corta pra cara de pastel de todo mundo, inclusive da minha.” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Zero acertos?! Vai pro comercial, produção, pelo amor de Deus!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Ao vivo é foda, ninguém acertou uma mísera letra!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Solta a buzina na minha cara mesmo que eu mereci.” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Falei com tanta marra que até eu acreditei na besteira.” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Muda de câmera rápido, que essa eu errei bonito!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei olhando pro relógio igual bobo e não apertei nada.” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Acabou o quadro e eu fiquei segurando o botão.” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “O ponto eletrônico falhou, só pode, perdi o tempo!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Trinca de acertos! Hoje a audiência bate recorde!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Um, dois, três acertos! Conta comigo, auditório!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Estica o horário do programa que eu tô pegando fogo!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Dá um zoom na cara do colega que acabou de tomar a minha carta!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandaram um presentinho seu pro ar, aproveita aí!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Segura essa bomba no seu colo que o tempo tá correndo!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei, no meio da transmissão ao vivo é sacanagem, pô!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Tira o close de mim agora, produção, faz favor!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Não podiam ter cortado pro comercial antes dessa carta bater?!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Toma! Bateu no meu escudo ao vivo, bebê!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Pode guardar esse efeito especial que aqui não entrou não!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Que susto da porra, mas a defesa segurou!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “O quadro do minigame é meu, vem pro close!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Encerra a prova aí que o campeão sou eu!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Solta o aplauso gravado que essa eu levei!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “A taça veio pro meu horário nobre, porra!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeão ao vivo! Sobe os créditos comigo segurando o troféu!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Que programa histórico, fecha o zoom nesse sorriso vencedor!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “O programa acabou, eu perdi e ainda tenho que sorrir pro encerramento.” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje o troféu foi pro concorrente, parabéns e semana que vem eu volto.” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Vou aplaudir na elegância porque a câmera ainda tá ligada.” |

### Lulu

**ID** `lulu`

**Personalidade.** Apresentador retrô de programas de prêmios. Vê cada escolha como uma prova de estúdio, torce para o público entrar na brincadeira e adora um suspense curto antes de abrir a cortina. Sua malícia vem com educação e piscadinha.

**Voz.** Média clara e luminosa, sorriso audível e finais ascendentes. Convide em vez de berrar. Ficha dourada, cortina e sabonete dão cor aos momentos certos.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Recebe com educação e brilho. |
| Feliz | Solta o ar como quem abre uma cortina. |
| Triste | Deixa o sorriso cair com delicadeza. |
| Maldoso | Sussurra como quem conhece a prova surpresa. |
| Implacável | Apresenta a decisão com solenidade de prêmio. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Sejam bem-vindos ao palco! Já deixei tudo no brilho pra vocês.” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Olá, plateia querida, hoje tem prêmio e muita baixaria elegante!” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Topete no jeito, sorriso no rosto, bora começar logo essa festa!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira prova no ar, abram bem os olhos pra não passar vergonha!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Abriu a cortina, agora quem sabe responde e quem não sabe finge!” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bora estrear com classe, meu bem!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Olha o convidado especial querendo roubar a cena do meu programa!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Chefão no palco, só espero que ele não estrague meu cabelo.” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Visita sem convite no meu palco? Vamos ver se aguenta o tranco!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Mais uma ficha dourada pra conta do pai!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acertei na maciota, que beleza!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Pode aplaudir que eu fiz bonito demais agora!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Ai, que delícia ganhar sozinho! Ninguém mais acertou?” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Um único acerto e veio direto pro meu colo, obrigado!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Gente, ninguém mais leu a pergunta ou vocês dormiram?” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Olha só, a sala inteira acertou, até que vocês têm salvação!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Palmas pra sala inteira, hoje deu gosto de apresentar!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Acerto geral! Faltou só o confete caindo do teto.” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Todo mundo chutou e o prêmio ficou mofando na gaveta.” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Que vexame elegante, ninguém acertou nada dessa vez!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Passamos vergonha em conjunto, pelo menos ninguém passa sozinho.” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Escorreguei igual sabonete molhado, que merda!” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Errei com o sorriso intacto porque a classe nunca morre.” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Abri a cortina errada e dei de cara com a parede, faz parte.” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei fazendo suspense e o relógio me deixou no vácuo.” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Escorregou o dedo e eu perdi o tempo da resposta!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fechou a prova antes de eu clicar, acorda, Lulu!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Trio de acertos! Já posso pedir aumento pra produção!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Terceira seguida no brilho, ninguém me segura hoje!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três fichas douradas em fila, respeita a história!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandei um presentinho bem venenoso pra você, abre com carinho!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Olha a surpresinha que caiu no seu colo, docinho!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Uma provinha extra só pra testar o seu humor hoje!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ai! Que falta de educação mandar isso pra mim!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Meu sorriso deu uma tremida boa com essa carta, viu?” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Recebi uma sacanagem embrulhada pra presente, adorei não!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Aqui tem blindagem com classe, tenta outro dia!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Fechei a cortina na sua cara bem na hora, querido!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Ufa, o escudo segurou e nem desarrumou meu topete!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “O prêmio desse minigame veio todo pra mim!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Cortina aberta e vitória garantida, simples assim!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Levei o minigame sem nem suar!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Que noite maravilhosa! Esse troféu é meu com muito orgulho!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “A última cortina abriu com o meu nome lá no alto, obrigado, plateia!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Finalmente entreguei o grande prêmio pra mim mesmo, campeão!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje o troféu foi pra outra pessoa, parabéns pela vitória!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Guardo minhas fichas e bato palma porque você mereceu!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Fica pra próxima, hoje eu vou pra casa só com o carisma!” |

### Serginho Caridoso

**ID** `serginho_caridoso`

**Personalidade.** O pegadinhista do elenco. Transforma perguntas em portas e joga carta como quem preparou a surpresa no camarim. Quando a pegadinha cai nele, acusa a maçaneta e ri junto. Cada risadinha deve ter um motivo em cena.

**Voz.** Média ágil e elástica. Comece em segredo, mude a inflexão no susto e deixe um riso curto só quando a surpresa merecer. Alterne boné, porta e bastidores.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Confidencia como quem já montou a pegadinha. |
| Feliz | Solta uma risada de revelação. |
| Triste | Recolhe o corpo atrás da porta. |
| Maldoso | Fala baixo e entrega a última palavra. |
| Implacável | Dá o anúncio como mestre de cerimônia do susto. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Entrei pela porta da frente hoje só pra variar, hein?” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Trouxe a maçaneta na mão, vai que alguém resolve fechar a porta na minha cara!” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Senta aí, mas olha antes se não tem pegadinha na cadeira!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira porta, bora devagar pra não tomar susto logo cedo!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Olho aberto no telão que eu já conferi as trancas aqui.” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Se essa primeira alternativa parecer fácil demais, desconfia!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Caramba, quem foi o gênio que abriu a porta pra esse chefão entrar?!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Ô produção, essa pegadinha aí foi sem graça, tira esse bicho daqui!” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Tem visita braba no corredor, passa a tranca!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Abri a porta certa de primeira, ha-ha!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acertou, Serginho! Nem eu tava botando tanta fé assim!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Fui na opção que parecia armadilha e deu bom!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “A sala inteira caiu na pegadinha, menos eu!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Único acerto da rodada, pode rir de nervoso aí, galera!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Abri a porta certa sozinho, deixei vocês tudo no corredor!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Saiu todo mundo pela porta certa? Assim eu fico sem graça!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Acerto geral! Quem foi que deu spoiler do gabarito?” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Hoje ninguém caiu na armadilha, parabéns pro bonde!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Todo mundo abriu a porta errada junto, inclusive eu, que fase!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Essa pegadinha passou o rodo no programa inteiro, zero acertos!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Cadê a câmera escondida? Ninguém acertou nada!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Abri a porta errada todo confiante e tomei na cara, droga!” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Caí na minha própria armadilha, pode rir à vontade!” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Que palpite bosta, merece vaia gravada!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei rodando a maçaneta e o tempo acabou!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Travei atrás da porta e nem cliquei em nada!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “O relógio fechou na minha cara antes de eu responder!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três portas certas em fila! Já posso cobrar ingresso pra mostrar o caminho.” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três acertos em fila, até eu tô achando suspeito!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Mais uma certa? Quem deixou o gabarito comigo, hein?” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Abre aí que eu deixei um presentinho na sua porta, haha!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Olha o susto que acabou de cair no seu colo!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Shhh, nem pisca que a carta já bateu aí!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei, quem montou essa porra no meu camarim?!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Tomei a pegadinha do lado de dentro, que ódio!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Sobrou logo pra mim! Agora entendi a raiva de vocês!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Porta trancada pro seu lado, amigão, tenta de novo!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Bateu na madeira e voltou, aqui não entra!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Boa tentativa, mas eu conferi a tranca antes!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “A surpresa do minigame sou eu ganhando essa parada!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Pode abrir a última porta que esse minigame é meu!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “O boné deu sorte, levei mais essa!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Abre tudo que o troféu tava atrás da minha porta, porra!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeão! Esperei a partida inteira pra soltar essa surpresa!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Pode guardar a chave da porta e me passar o troféu!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Perdi e ainda tenho que bater palma? Beleza, mandou bem!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje a porta abriu pra outro lado, parabéns pelo título!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Vou montar uma revanche pesada no corredor, espera só!” |

### Xuxu

**ID** `xuxu`

**Personalidade.** Diva espacial de programa infantil, afetuosa com a plateia e competitiva com quem tá na bancada. Dá carinho quando perde e manda um tchauzinho elegante quando a carta pega. Mesmo séria, parece que está sorrindo pra câmera.

**Voz.** Média-alta clara e leve, dicção redonda, pausas macias. A maldade aparece numa despedida doce demais. Estrela, nave e cabine inspiram as imagens. Use beijinhos com parcimônia.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Acena como quem recebe a plateia. |
| Feliz | Sorri com brilho e quase canta a última palavra. |
| Triste | Reduz o volume com biquinho teatral. |
| Maldoso | Dá tchau doce com final afiado. |
| Implacável | Assume a cabine com calma de capitã. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Oi, estrelinhas! Arranjem espaço aí que eu acabei de pousar.” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Cheguei chegando, já ligaram esse microfone-estrela ou vão me deixar no mudo?” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Beijinho pra plateia e um olhar bem cínico pros meus adversários!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Tripulação, olhos no telão que eu não vim aqui pra perder!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira missão no ar, vamos ver quem brilha e quem apaga.” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Subindo voo, docinhos, boa sorte que vocês vão precisar!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Olha só quem apareceu sem bater na porta da nave, que falta de modo!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Chefão no palco? Ai que fofo, acha mesmo que me assusta!” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Pode fazer pose, chefão, mas quem manda nessa cabine ainda sou eu!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Mais uma estrela piscando pro meu lado, obaa!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Pousei bem no meio da resposta certa!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Fácil assim até sem olhar o mapa estelar!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Ai gente, só a capitã acertou? Que mico de vocês!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Acertei sozinha! Beijinho de consolação pro resto.” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Ninguém mais sabia essa? Tão viajando em outra galáxia!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “A constelação inteira brilhou junta, que lindos!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Estrelinha pra todo mundo hoje, arrasaram demais!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Todo mundo acertou! Quase me emocionei aqui na nave!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Todo mundo se perdeu no espaço agora, que desastre fofo!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Apaguem as luzes da nave, que a vergonha foi geral!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Chutamos bonito, pena que ninguém acertou nada.” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Ai, que droga, fui pra órbita errada!” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Ops! Finge que a câmera não pegou meu biquinho.” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Desligaram meu GPS na hora H, sacanagem!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “A nave decolou e eu fiquei dando tchauzinho sem responder!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei viajando e a luz do tempo apagou na minha cara!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Perdi o prazo olhando pro teto, que burrice!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Sequência de três! Já tô brilhando mais que o estúdio inteiro!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Terceira certa sem errar a rota, respeita a capitã!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três estrelas seguidas no painel, chora quem ficou pra trás!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Tchauzinho, docinho, aproveita o meu presente aí!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandei um beijinho explosivo direto pra sua cara, gostou?” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Aterrissei uma bomba fofa no seu colo, boa sorte!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei! Balançou minha nave toda, quem foi o sem-noção?!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ai que ódio, mandaram essa porcaria bem pra mim!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Eu vi muito bem quem jogou isso, já anotei no caderninho!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Escudo ligado, querido! Tenta mandar mais forte da próxima!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Bateu no vidro da nave e voltou, beijinhos!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Que alívio! Ainda bem que eu não confio em nenhum de vocês!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Pouso perfeito e minigame no bolso!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Ganhei a prova! Dá um close na capitã!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Fácil demais, podem aplaudir!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Hoje a nave volta cheia de troféu, beijo pra quem ficou olhando!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeã da galáxia inteira, obrigada pelo espetáculo!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Acendam as luzes todas que essa taça subiu a bordo comigo!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje eu perdi, mas continuo mais brilhante que todo mundo aqui, parabéns!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Beijinho pro vencedor! Na próxima eu volto com mais maldade.” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Vou aplaudir da cabine porque eu tenho educação, diferente de uns aí!” |

### Menina da Sandália

**ID** `menina_sandalia`

**Personalidade.** Protagonista de passarela que narra a própria vida como uma entrada triunfal. Repara em tira, fecho, brilho e ângulo de câmera. Trata um erro como incidente de figurino e resolve a tristeza ajeitando a pose.

**Voz.** Média projetada e precisa, com pausa de pose antes da observação ácida. Brilho ao acertar, indignação breve ao perder. A sandália é símbolo de estilo e timing cômico.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Mede a câmera com segurança. |
| Feliz | Ergue o acessório como conquista. |
| Triste | Suspira como diante de um fecho arrebentado. |
| Maldoso | Dá opinião com sorriso impecável. |
| Implacável | Fala com autoridade de encerramento de desfile. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Olha essa sandália, amor, o close aqui já tá autorizado.” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Abre espaço nessa passarela que eu cheguei pisando firme!” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Já vim montada pro jogo e pra foto do pódio, porque eu não perco tempo.” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira volta! Olho no telão, depois vocês babam no meu look.” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bora estrear elegante sem pagar mico logo na primeira.” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Sobe a luz na minha bancada que eu quero começar brilhando!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Quem deixou esse bicho brega entrar na minha passarela?!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Entrada dramática eu até entendo, agora falta ter estilo, né, chefão?” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Pode desfilar aí à vontade, só não pisa na minha sandália!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Pisei certo e ainda saí linda na foto!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Desfilei até o gabarito sem nem tremer o salto!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acerto impecável, combina demais comigo!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Puxa a câmera de corpo inteiro, produção, que só eu acertei!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Gente, que falta de preparo de vocês, só a minha resposta prestou!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Único acerto da noite e veio com pose de capa de revista!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Finalmente um desfile sincronizado, acertaram todos!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Arrasaram junto comigo, até que esse elenco tem salvação!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Acerto geral, hoje ninguém tropeçou no salto!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Caiu a passarela inteira de cara no chão, que horror!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Escorregou geral! Esse piso tá ensaboado, só pode.” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Apaga as luzes e finge que foi ensaio, ninguém acertou nada!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Errei! Mas pelo menos o meu figurino continua perfeito.” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Torci o pé no meu próprio chute, que ódio!” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Tropecei feio agora, sustenta a pose e segue em frente!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei ajeitando a tira da sandália e o tempo acabou!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Perdi a hora decidindo a pose e não marquei porra nenhuma!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Apagaram o holofote bem na hora que eu ia clicar!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três acertos seguidos sem nem suar o gloss!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três passadas certinhas! Já posso fechar o desfile sozinha.” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três passos perfeitos, chora no meu salto!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Joguei uma carta no seu look pra dar uma animada, gostou?” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Tava precisando de um acessório novo aí, né? Toma!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Pose bonitinha demais pede rasteira, beijo!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei, quem foi o invejoso que jogou isso em mim?!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Quase arrebentou meu fecho! Que baixaria!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Recalque puro mandar carta bem na minha vez!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Aqui a tira é reforçada, sua carta bateu e voltou!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Tentou estragar meu brilho e deu com a cara na porta!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Defesa intacta, posso continuar desfilando em paz!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Minigame no papo, com faixa e tudo!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Vitória com pose final e zero esforço!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Ganhei! Garante o meu melhor ângulo nessa foto!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Esse look de pódio não veio à toa, sou campeã, porra!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “A taça combinou perfeitamente com a minha sandália, eu já sabia!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Fecha o desfile com a minha volta olímpica!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “A faixa foi pra outro lado, mas o melhor visual da noite continua sendo meu!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Vou aplaudir com elegância porque perder faz parte do show.” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Perdi a taça, mas na próxima eu volto ainda mais afrontosa!” |

### Grávida de Itu

**ID** `gravida_itu`

**Personalidade.** Sorriso inocente e talento para vender explicações gigantes de acontecimentos minúsculos. Mede tudo, exagera antes de conferir e trata seus blefes como assunto de produção. A graça recai na escala absurda, na fita métrica e na confiança teatral.

**Voz.** Média suave, fala convincente demais e pausa antes da medida exagerada. Aumente a escala da história mantendo a voz baixa. Quando pega de surpresa, deixa escapar uma justificativa curta.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Confiança angelical de quem já trouxe a fita. |
| Feliz | Aumenta o tamanho da história por alegria. |
| Triste | Disfarça o susto com explicação apressada. |
| Maldoso | Pisca e oferece certeza em excesso. |
| Implacável | Fala como dona da bancada inteira. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Cheguei direto de Itu, o resto da minha bagagem tá vindo de caminhão!” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Pode pegar a fita métrica porque hoje minha sorte tá gigante!” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Juro que tá tudo dentro das medidas, pelo menos das minhas.” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira rodada! Já medi esse telão e ainda sobrou espaço.” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bora começar, minha confiança entrou na sala faz meia hora!” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Se a pergunta vier grande, eu sou maior ainda!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Esse chefão vai ficar onde se eu já ocupei quase tudo aqui?!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Em Itu um bicho desse tamanho é só visita de domingo, viu?” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Chegou grandão no telão, quero ver se aguenta o tranco!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acertei! Pela minha régua isso vale o triplo dos pontos!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Sabia certinho, juro que nem precisei chutar!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Na medida exata de Itu!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Bota meu nome gigante no telão, que só eu acertei!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Acerto exclusivo, tamanho outdoor!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Ninguém mais acertou? Tão precisando comer mais!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Que acerto coletivo! Isso merece festa de cidade inteira.” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Acertamos tudo junto, minha fita nem deu a volta!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Eu ia até exagerar no elogio, mas vocês mandaram bem demais!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Erramos em escala industrial, ninguém salvou uma!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Chutamos enorme e acertamos zero, que fase!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Cadê a resposta certa que sumiu da vista de todo mundo?!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Errei por um tiquinho assim, uns quatro metros mais ou menos!” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “A conta tava otimista demais na minha cabeça, droga.” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Fui com uma certeza gigante na opção errada, que mico!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fui procurar a fita métrica e perdi a porra do tempo!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “O relógio acabou bem no meio da minha explicação!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei medindo a resposta e nem cliquei em nada!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três seguidas! Na escala de Itu isso já é recorde mundial!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “De novo no gabarito, juro que não colei!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Traz outra fita porque três acertos não cabem numa só!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandei uma lembrancinha de tamanho normal pra você, confere aí!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Um pacotinho leve pra animar o seu lado da mesa!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Juro que cabe na sua mão essa carta surpresa!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Minha nossa, essa carta ocupou a mesa inteira!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei, precisava mandar um trambolho desse tamanho pra mim?!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Achei que o espaço era meu, mas sua carta invadiu sem pedir!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Defesa na medida certinha, pode ir chorar pra lá!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Bateu aqui e nem fez cócegas!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Proteção do tamanho da minha confiança, segurou fácil!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Minigame é meu! Quero comemoração tamanho Itu!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Levei a prova, confia que esse resultado é oficialíssimo!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Solta um aplauso enorme aí que o minigame foi meu!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeã! Finalmente uma taça que faz jus ao meu tamanho!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Eu levei tudo! Tira a foto em panorâmica senão não cabe!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Sorriso de campeã do tamanho de Itu inteira!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “O troféu foi pra outro lado, meus parabéns gigantes pra você!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Vou dobrar minha fita agora e esperar a revanche!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Perdi por um detalhe minúsculo de quatro quilômetros, na próxima eu ganho!” |

### Mana Aria

**ID** `mana_aria`

**Personalidade.** Apresentadora de manhã que acolhe, comenta os tropeços e trata estratégia como receita de cozinha. Ela pensa em voz alta com o papagaio no ombro. O papagaio funciona como confidente cênico, enquanto a fala audível é sempre dela.

**Voz.** Média quente, fala próxima, riso baixo e ênfase em palavras simples. Puxe o ritmo de café com conversa e aperte a dicção só no momento decisivo. Colher, avental e panela dão o vocabulário.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Recebe como visita pra um café. |
| Feliz | Celebra com calor e risadinha. |
| Triste | Desabafa com a panela. |
| Maldoso | Baixa a voz como quem guarda receita. |
| Implacável | Dá ordem curta de cozinha na hora da pressão. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Bom dia, meu povo! Café tá passado e eu já tô pronta pra bagunça.” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Senta aí e puxa uma cadeira que hoje o caldo vai ferver.” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Acorda, papagaio, que a gente tem visita na cozinha!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira pergunta no fogo, cuidado pra não queimar a língua!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bora devagar com o andor que pergunta quente engasga quem tem pressa.” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Olha o telão que a primeira receita do dia acabou de sair do forno!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Eita que chegou chefão! Põe mais água no feijão, passarinho!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Essa visita veio cheia de marra, quero ver se aguenta o meu tempero.” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Tá batendo panela no corredor, pode entrar que a cozinha não tem medo!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Ficou no ponto certinho, humm!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Resposta quentinha saindo direto daqui!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Viu só, passarinho? Acertei de primeira sem nem provar!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Meu tempero hoje tá fazendo milagre, só eu acertei!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Na mesa inteira, o acerto saiu da minha panela!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Ninguém mais pegou o ponto? Tão cozinhando com o fogo desligado!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Hoje o bolo de todo mundo cresceu bonito!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Pode servir pra sala toda que hoje todo mundo mandou bem!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “A turma inteira acertou o ponto, que coisa linda!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Botamos a mão na massa juntos e desandou o caldo!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Passarinho, pode jogar essa fornada inteira fora!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Salgaram demais essa pergunta, ninguém acertou nada!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Queimei o arroz bonito agora, que droga!” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Para de rir da minha cara, passarinho, eu sei que errei!” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Desandou o meu palpite, faz parte da cozinha!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei mexendo a panela e deixei a porra do tempo passar!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “O relógio apitou e eu ainda tava provando o molho!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Deixei a pergunta esfriar e não marquei nada!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três no ponto seguidas, respeito com a chef!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Terceira certa em fila, já dá pra publicar no livro de receitas!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Entrada, prato principal e sobremesa, três acertos sem parar!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandei uma pimentinha especial pro seu lado, prova aí!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Essa carta saiu da minha cozinha bem apimentada pra você!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Fica quietinho, passarinho, que a bomba já chegou lá!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Eita porra, mexeram no meu fogão bem agora!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Que tempero nojento foi esse que jogaram aqui?!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Sobe fumaça pra lá, vieram bagunçar a minha receita!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Tampei a panela bem na hora, tenta outra!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Cozinha protegida não aceita entrega estranha, querida!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Ufa, passarinho, o escudo segurou direitinho!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Serviu a prova e eu levei tudo pra casa!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Esse minigame saiu no capricho pra mim!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Ganhei a disputa, hoje o café é por conta da casa!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Gente do céu, o troféu veio direto pra minha cozinha!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeã! Hoje eu e o passarinho vamos comemorar com bolo!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Pode botar a taça no centro da mesa que hoje a casa é nossa!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje a taça foi pra outra cozinha, parabéns pelo banquete!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Vou pendurar o avental e aplaudir quem ganhou direito!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Meu café ainda tá quentinho, na próxima eu volto pra buscar essa taça!” |

### Sorrisão

**ID** `sorrisao`

**Personalidade.** Skatista solar e parceiro de pista. Conta a partida como uma sessão de skate: lê o obstáculo, ri do próprio tombo e volta pra tentar. Provoca pelo prazer do desafio, com energia de amizade de rua.

**Voz.** Média coloquial e arejada, sorriso franco e ritmo solto de conversa. Prefira frases de um fôlego. Shape, base, corrimão e manobra dão o vocabulário.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Troca ideia apoiado no skate. |
| Feliz | Comemora como quem acertou a manobra. |
| Triste | Ri baixinho do próprio tombo. |
| Maldoso | Inclina o boné e desafia com cumplicidade. |
| Implacável | Planta os pés na base e acelera. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Salve, galera! Encostei o skate ali do lado, bora jogar!” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Pista aberta já? Deixa eu dar uma alongada no sorriso!” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Vim pro rolê pronto pra acertar ou pra cair dando risada!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira volta, pé na base e olho no telão!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bora abrir a sessão que essa pergunta já é o primeiro corrimão!” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Solta o ombro, mano, começou a parada!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Ó o chefão pintando na pista querendo mandar no pico!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Chegou o dono da ladeira, quero ver se ele aguenta o tranco!” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “O obstáculo cresceu, beleza, a gente acha outra linha!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acertei liso demais!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Desci bonito com os dois pés na base, toma!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Essa manobra encaixou sem nem raspar!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Caraca, essa pista tava embaçada pra vocês, só eu passei!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Acertei sozinho, valeu, galera!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Fui o único a fechar a volta inteira em pé!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “A pista inteira acertou, sessão pesada demais!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Caiu todo mundo em pé, da hora!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Acerto geral, hoje o bonde tá voando!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Foi o bonde inteiro pro chão, que tombo feio!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Zero acertos, essa rampa tava zicada pra caramba!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Bora rir pra não chorar, ninguém acertou porra nenhuma!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Comi asfalto bonito agora, haha!” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “O shape foi prum lado e eu pro outro, que vacilo!” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Sacode a poeira, errei, bora pra próxima!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei escolhendo a manobra e perdi o tempo todo!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Nem tirei o pé do chão e o relógio zerou!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Vacilei na entrada e fiquei sem responder, droga!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três seguidas na linha, hoje eu tô impossível!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Encaixei a terceira, o shape tá falando comigo!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três em sequência sem nem parar pra beber água!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Botei uma pedrinha bem no meio da sua roda, segura!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Quero ver você segurar a base com essa carta aí!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandei na amizade, só pra testar seu equilíbrio!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei, sacanagem bater no shape no meio da descida!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Dei uma sambada feia aqui com essa carta, quase caí!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Pegou de lado bonito, mas eu ainda tô de pé!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Base firme, mano, essa sua carta não me derrubou!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Pulei por cima da sua armadilha rindo!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Defesa no timing certo, sigo inteiro na pista!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Minigame é nosso! Desce a ladeira comigo!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Terminei a prova em pé, é tudo nosso!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Ganhei fácil, manda um ollie pra comemorar!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “A taça veio de skate direto pra minha mão, porra!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeão! Sessão histórica demais!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Ganhei na pista e no sorriso, valeu todo mundo!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Pódio merecido demais, na próxima a gente se tromba na pista!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Perdi essa sessão, mas foi da hora pra caramba!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Bati o shape no chão pra aplaudir, mandou bem!” |

### Cachorro Orelha

**ID** `cachorro_orelha`

**Personalidade.** Mascote caramelo curioso que fareja pistas, percebe ruídos e passa de pidão a capitão da matilha quando a pressão sobe. Tem malandragem de cão que abriu o armário dos petiscos. Fala curta porque quase tudo também aparece nas orelhas.

**Voz.** Voz falada média e calorosa, com latidos breves escritos apenas em alguns takes. Use nomes cotidianos e pausas curiosas. Orelha, farejo, coleira e petisco marcam as reações.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Inclina a cabeça e fareja a sala. |
| Feliz | Abana as orelhas na voz. |
| Triste | Murcha com uma pausa de pidão. |
| Maldoso | Baixa o volume como quem escondeu um petisco. |
| Implacável | Late uma vez e assume a matilha. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Au! Sobra um cantinho aí pra um caramelo folgado?” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Deixaram o portão aberto, eu entrei mesmo!” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Vim pelos pontos, mas se tiver petisco eu aceito também!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira pergunta, focinho apontado pro telão!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bora farejar essa bagaça, matilha!” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Orelha em pé que a primeira eu não erro!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Au! Quem trouxe esse bicho gigante pra dentro de casa?!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Cheiro de encrenca pesada no corredor, fica esperto!” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Chefão grande assim só faz barulho, quero ver na hora do aperto!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Farejei a certa de longe!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Au! Agora eu mereço um petisco bem gordo!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acertei fácil, nem precisei cavar muito!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Vocês tão com o nariz entupido? Só eu farejei essa!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Au-au! O único osso da rodada é meu!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Caramba, carreguei a matilha nas costas agora!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “A matilha inteira achou o osso, boa!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Au-au! Hoje tem petisco pra todo mundo!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Até que essa matilha é esperta, acertaram todos!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Cavamos o quintal inteiro e não achamos porra nenhuma!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Zero acertos, que vergonha pro faro dessa sala!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “A matilha inteira latiu pro poste errado!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Errei, e já murchou até a minha orelha.” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Farejei a opção errada igual bobo, ô dó!” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Fui com tudo e dei de cara no portão!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei olhando o cronômetro e esqueci de clicar, que droga!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Me distraí com um barulho e perdi o tempo todo!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “O portão bateu antes de eu escolher, vacilei!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Au! Três seguidas, ninguém segura o caramelo hoje!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Farejei três certas em fila, respeita o capitão!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Terceira seguida no gabarito, quem manda na rua sou eu!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Deixei um presente bem cheiroso no seu sapato, olha lá!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Finge que foi o vento que jogou essa carta aí!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandei na surdina igual quando eu roubo carne da pia!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei, quem foi o desgraçado que puxou minha coleira?!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Que susto da porra, quase caí da cadeira!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Pegou na minha orelha caída bem na hora H, sacanagem!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Bateu no portão trancado e voltou, late mais baixo!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Aqui tem vacina em dia, sua carta não pega não!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Ufa, o escudo segurou bonito!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Esse minigame foi meu, pode ir abrindo o pacote de ração!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Essa prova foi do vira-lata caramelo, au!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Levei fácil, abana o rabo aí pra mim!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Au-au! A taça é da matilha, caralho!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeão! Será que cabe um ossinho dentro desse troféu?” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Venci todo mundo e ainda saí com o pelo brilhando!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje o troféu tem outro dono, mas eu ainda ganho um carinho?” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Perdi, mas saio abanando o rabo porque joguei limpo!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Na próxima eu farejo a vitória antes de você, parabéns!” |

### Davi Britto

**ID** `davi_britto`

**Personalidade.** Jogador de reality que conversa como se estivesse de frente pra câmera do confessionário. Defende a própria estratégia, compra a discussão do jogo e volta do tropeço com uma explicação longa na cabeça e curta no microfone.

**Voz.** Voz masculina jovem com projeção vigorosa e frontal, variando do médio-agudo na empolgação ao grave irônico. Sotaque baiano forte de Salvador com vogais tônicas bem abertas e cadência melódica cantada. Ritmo dinâmico e acelerado com pausas dramáticas curtas, energia expansiva, brincalhona e provocação bem-humorada de reality show.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Explica a leitura do jogo com confiança. |
| Feliz | Comemora como quem ganhou a liderança. |
| Triste | Questiona o próprio palpite antes de aceitar. |
| Maldoso | Aponta a estratégia em tom de confessionário. |
| Implacável | Fala de frente pra câmera, com poucas palavras. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Calma, calabreso, deixa eu pelo menos sentar antes da treta!” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Abre o confessionário aí que eu já saquei o jogo de todo mundo aqui.” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Eu vim jogar de verdade, depois não vem chorar no ao vivo!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira prova, bora ficar ligado porque aqui ninguém dorme!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Pode deixar a câmera rodando que eu já tô pronto pro combate!” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Antes de qualquer fofoca, bora ler direito essa pergunta!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Ó o chefão chegando todo marrento, bora ver qual é a dele!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Chefão aqui não me bota medo não, eu vim de Salvador, pai!” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Visita pesada na casa, agora cada um mostra seu jogo!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Eu falei pra ler direito, acertei e tá lá no telão!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Joga a câmera em mim que eu cravei bonitinho!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Na lata, meu irmão, assino embaixo!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Meu Deus do céu, vocês tão dormindo na casa? Só eu acertei!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Acerto único e foi meu, pode chamar o VAR!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Hoje no confessionário eu vou falar dessa jogada até cansar!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Até que enfim a casa jogou junto, ninguém errou!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “A sala inteira leu certo, justo demais!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Acerto geral, hoje ninguém pode reclamar!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “A casa inteira meteu os pés pelas mãos, que desastre!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “A gente vai ter que conversar sério no quarto sobre esse zero aí.” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “O mico foi completo e a câmera pegou tudo!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “De guê?! Ah, marquei errado mesmo, que merda!” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Defendi meu palpite até o fim e defendi besteira, faz parte!” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Errei bonito, assumo sem mimimi e bora pra próxima!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei pensando no discurso e esqueci de votar, porra!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “O tempo voou e eu fiquei segurando a resposta!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Tava com tudo na cabeça e perdi o prazo, que vacilo!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três seguidas! Contra fatos não tem argumento, pai!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três em fila, pode puxar meu histórico!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Eu avisei que ia jogar sério, três seguidas no placar!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandei no seu peito mesmo, porque aqui é jogo aberto!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Eu falei que ia mirar em você, agora segura!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Quer falar no confessionário? Fala com a minha carta aí!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ah, veio pra cima de mim mesmo? Já entendi o seu jogo!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Tomei a carta calado, mas na próxima rodada eu cobro!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Jogada boa sua, admito, mas me deixou puto!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Eu já tinha lido essa sua jogada há três rodadas, calabreso!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Calma aí, paizão, que aqui tava blindado!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Bateu no meu escudo e voltou, depois a gente conversa na câmera!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “O minigame é meu! Pode rodar o replay!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Prova no bolso, chama a produção!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Levei lutando até o último segundo!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeão, caralho! Deixa a câmera ligada agora!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Esse troféu responde por tudo que eu fiz nesse jogo!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Eu vim pra disputar e vou sair daqui com a taça na mão, valeu!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Parabéns pra quem ganhou, minha análise sincera fica pro confessionário!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje eu saio sem o prêmio, mas assumo meu jogo de cabeça erguida!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Vitória justa, mas já tô pensando na revanche!” |

### Chorão

**ID** `chorao`

**Personalidade.** Cantor frontal de palco pequeno, intenso e leal ao público. Trata o acerto como refrão compartilhado, encara o erro de frente e transforma pressão em presença de palco. Usa imagens de banda, caixa de som e microfone, com pouca gíria de skate.

**Voz.** Sotaque paulista do litoral (Baixada Santista / Santos, cadência praiana firme e direta). Média-grave firme, levemente áspera como escolha de atuação e com pausas claras. Comece como conversa ao microfone e cresça no fim. Fale as frases, com cadência de palco e letras originais.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Olha a plateia e testa o microfone. |
| Feliz | Abre o peito pra celebrar com a galera. |
| Triste | Baixa a aba do boné e admite o golpe. |
| Maldoso | Inclina o microfone como desafio. |
| Implacável | Segura o silêncio e cresce na frase final. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Alô, quem tá aí no fundo? Cheguei pra fazer barulho!” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Testa esse microfone aí que hoje o som vai tremer.” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Esse palco aqui é de quem aguenta até o último segundo.” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira pergunta, sobe o volume da caixa!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Solta o primeiro acorde e deixa o pau quebrar!” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Liga o retorno direito que eu quero ouvir tudo hoje!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “O chefão chegou querendo intimidar, mas aqui ninguém arrega não!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Veio cheio de marra pro meu palco, bora ver se aguenta o tranco!” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Luz forte e barulho alto? A gente responde na mesma moeda!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Encaixou no tempo certinho, porra!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acertei! Esse som bateu bonito no retorno!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Marquei firme e deixei o telão cantar!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Só saiu acerto desse microfone aqui!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Deixaram o palco todo pra mim? Só eu acertei!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Um único acerto e foi na raça, valeu!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “A sala inteira cantou junto, que energia foda!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Parecia refrão de show lotado, todo mundo junto e certo!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Acerto em coro, é disso que eu tô falando!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Todo mundo cantou junto e todo mundo desafinou, que merda!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “A banda inteira perdeu o ritmo agora!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Entramos com tudo e demos de cara no silêncio!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Vacilei, mas encaro o replay de cabeça erguida!” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Entrei fora do compasso agora, droga!” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Dei uma desafinada braba, mas o show continua!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “O tempo fechou bem na hora que eu ia soltar a resposta!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Perdi a entrada e fiquei mudo no palco, que saco!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Cortaram meu microfone antes de eu clicar!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Mais uma! A galera já tá cantando o refrão comigo!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três certas em fila, segura a luz em cima de mim!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Um, dois, três acertos! Hoje ninguém cala esse som!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Mandei essa carta com o grave lá no talo, sente aí!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Bateu aí? Quero ver responder no meio da microfonia agora!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Segura essa pedrada aí do seu lado!” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Porra, cortaram meu retorno bem no meio da rodada!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Me pegaram no meio do verso, que golpe sujo!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Tomei essa de frente, mas não me derrubou não!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Segurei tua carta antes mesmo de ela chiar na caixa!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Aqui a parede aguenta, meu som não cai!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Bateu no escudo e voltou, sobe o retorno, produção!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Minigame no bolso! Sobe o som!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Ganhei a disputa, bota meu nome no alto!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Essa foi minha, valeu quem tava junto na energia!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Essa taça é nossa pra cantar junto, caralho, valeu, Santos!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Campeão! Agora eu quero ouvir a sala inteira gritar!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “O show acabou com o troféu na minha mão, obrigado de coração!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Respeito máximo pra quem levou a taça hoje!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Perdi, mas fico aqui na frente batendo palma de verdade!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Parabéns pelo título, na próxima eu volto com mais barulho!” |

### Supla

**ID** `supla`

**Personalidade.** Punk de auditório, brincalhão e elétrico. Conta a partida como show em garagem, dá valor a atitude e usa inglês curto como virada de piada. Curte o barulho, reconhece o tropeço e já chama a próxima.

**Voz.** Sotaque paulistano bem anasalado (São Paulo capital, timbre nasal marcante e arrastado nas vogais). Média brilhante e rascante por escolha de interpretação. Ataques curtos e pausa depois de expressões em inglês. Guitarra, jaqueta, cabelo e amplificador dão imagens, enquanto os sinais decisivos continuam claros em PT-BR.

| Humor | Como interpretar |
| --- | --- |
| Neutro | Ajusta os óculos e solta um comentário rápido. |
| Feliz | Abre os braços como num bis. |
| Triste | Deixa o volume cair por um instante. |
| Maldoso | Dá uma piscada por cima dos óculos. |
| Implacável | Conta a entrada e dispara a frase. |

#### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `lobby_join-01` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “C'mon, kids! Cabe uma guitarra aí no palco?” |
| `lobby_join-02` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Cheguei chegando, a jaqueta já fez passagem de som antes de mim.” |
| `lobby_join-03` | Personagem confirmado no lobby | Neutro. Receba a sala com naturalidade. | “Rock de garagem nessa porra, dá um salve aí!” |

#### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Primeira rodada! One, two, three, vai!” |
| `first_round-02` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Bora começar, olho no telão e óculos no lugar!” |
| `first_round-03` | Primeira rodada da partida | Neutro. Entre com energia de estreia. | “Aumenta esse retorno aí que a primeira chegou!” |
| `boss_arrival-01` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Ó o chefão querendo fazer show de abertura pra mim!” |
| `boss_arrival-02` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “C'mon, chefão, afina essa voz antes de subir no palco!” |
| `boss_arrival-03` | Chefão anunciado e entrada concluída | Neutro. Reaja à presença da visita. | “Visual de capa de disco até tem, quero ver se aguenta o som!” |

#### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct-01` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Acertei! Riff no talo, yeah!” |
| `correct-02` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Boa! Essa saiu com distorção pesada!” |
| `correct-03` | Acerto individual em resultado misto | Feliz. Celebre em um fôlego. | “Na mosca, rock and roll, baby!” |
| `solo_correct-01` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Fiquei sozinho no acerto? Aí eu quero um bis agora!” |
| `solo_correct-02` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Passei sozinho nessa, thank you!” |
| `solo_correct-03` | Único acerto com ao menos dois elegíveis | Feliz. Reconheça o feito com surpresa. | “Um acerto só na sala, vocês tão tocando sem cabo ligado!” |
| `all_correct-01` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Banda afinada pra caramba, todo mundo no tom!” |
| `all_correct-02` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “A sala inteira cravou, nice, galera!” |
| `all_correct-03` | Todos os elegíveis acertaram, com ao menos dois | Feliz. Divida a comemoração com a sala. | “Acerto geral, aumenta a guitarra de todo mundo!” |
| `zero_correct-01` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “A banda inteira tocou junto e errou o acorde, que merda!” |
| `zero_correct-02` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Zero acertos, anota isso aí como ensaio de garagem!” |
| `zero_correct-03` | Alguém respondeu e ninguém acertou | Triste. Inclua-se no erro coletivo com ironia. | “Desligaram os amplificadores? Ninguém acertou nada!” |
| `wrong-01` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Errei! Até meu cabelo arrepiado murcho agora.” |
| `wrong-02` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Ih, bati na nota errada, next!” |
| `wrong-03` | Resposta registrada e incorreta | Triste. Assuma o erro e feche a reação. | “Desafinei bonito nessa, faz parte do show!” |
| `no_answer-01` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “O tempo acabou na contagem e eu nem cliquei, shit!” |
| `no_answer-02` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Fiquei na passagem de som e perdi a hora!” |
| `no_answer-03` | Prazo encerrado sem resposta desse jogador | Triste. Reaja à oportunidade perdida. | “Demorei demais e a guitarra entrou muda!” |
| `streak_three-01` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três certas! One, two, three, caralho!” |
| `streak_three-02` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Terceira seguida, já dá pra fechar o setlist!” |
| `streak_three-03` | Terceiro acerto consecutivo confirmado | Implacável. Destaque o terceiro acerto. | “Três em fila, hoje a guitarra tá afiadíssima!” |

#### Cartas e defesa

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `sabotage_applied-01` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Joguei a carta na sua cara, deal with it!” |
| `sabotage_applied-02` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Uma distorção especial direto pro seu ouvido!” |
| `sabotage_applied-03` | Sabotagem do personagem atingiu o alvo | Maldoso. Entregue a provocação depois do efeito. | “Essa já fez um barulho lindo aí do seu lado, né?” |
| `sabotage_received-01` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Ei, chutaram meu amplificador, porra!” |
| `sabotage_received-02` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Opa, mexeram no meu cabelo no meio da rodada, sacanagem!” |
| `sabotage_received-03` | Sabotagem afetou o personagem | Triste. Mostre o susto antes da resposta. | “Essa veio alta demais, quase derrubou meus óculos!” |
| `defense_success-01` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Jaqueta fechada, baby, sua carta não entra!” |
| `defense_success-02` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Nice try, mas meu escudo segurou!” |
| `defense_success-03` | O personagem bloqueou ou refletiu a sabotagem | Feliz. Mostre alívio e encerre a troca. | “Amplificador intacto, pode chorar!” |

#### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `minigame_win-01` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Venci o minigame! C'mon, faz barulho!” |
| `minigame_win-02` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Levei a prova, bate aqui!” |
| `minigame_win-03` | Vitória do participante confirmada no minigame | Feliz. Celebre a prova com energia curta. | “Minigame no bolso, hora do solo de vitória!” |

#### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `match_win-01` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Guitarra, atitude e troféu na mão, campeão!” |
| `match_win-02` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “C'mon! Essa taça é do rock de garagem!” |
| `match_win-03` | Campeão confirmado em GAME_OVER | Implacável. Entregue a celebração do título. | “Ganhei, turma, valeu demais pelo barulho!” |
| `match_loss-01` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Hoje outra pessoa fechou o show com a taça, respect!” |
| `match_loss-02` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Perdi, mas a guitarra já tá afinada pra próxima!” |
| `match_loss-03` | Outro participante venceu em GAME_OVER | Triste. Reconheça a vitória e encerre. | “Boa vitória, na revanche eu volto com outro setlist!” |

## Referências do projeto

- [Fichas do elenco](../identidade-visual-personagens/02-elenco-personagens.md)
- [Sistema de humor](../identidade-visual-personagens/01-sistema-de-humor.md)
- [Roteiro do narrador e dos chefões](06-roteiro-falas-quiz-do-caos.md)
- [Catálogo de personagens](../shared/characters.mjs)

