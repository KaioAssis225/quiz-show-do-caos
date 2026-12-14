# Roteiro de voz do Quiz do Caos

Roteiro para gravação em português do Brasil. As tabelas indicam **quando disparar**, **como interpretar** e **o que vai ao microfone**. Os IDs servem para nomear os arquivos e ligar os takes aos eventos. As rubricas de atuação ficam fora do texto falado.

## Direção de gravação

- **Narrador em Puck (Classificação +16).** Apresentador egocêntrico e irônico, sem gritaria nem caricatura forçada. Mistura o charme calmo e venenoso do *ELE* (As Meninas Superpoderosas), a pose de dono do palco do *Caine* (O Incrível Circo Digital) e o sarcasmo seco do *Cosmo*. Fala com naturalidade de estúdio, sorri na provocação e solta a patada +16 com tom casual, quase entediado quando os jogadores erram. Enunciado, nome e pontuação vêm sempre limpos.
- **Chefões com o casting existente.** Grave as falas fixas uma por arquivo. Use o mesmo nível de energia dentro de cada personagem, com as mudanças de humor marcadas nas tabelas. Em vozes lentas, encurte a pausa antes de acelerar a dicção.
- **Geração dinâmica.** Substitua `{{tema}}`, `{{idioma}}`, `{{resposta}}`, `{{jogador}}` e `{{pontos}}` antes de sintetizar. Nome e pontuação vêm do estado público. Na leitura, use o idioma exibido no telão. Chamadas e comentários continuam em português do Brasil.
- **Arquivos.** Use `speaker/fase/cue-take.wav`. Exemplo `yeti_freeze/reveal/one_correct-01.wav`. Os scripts de teste Gemini do projeto escrevem WAV. Grave o texto da última coluna e envie a direção de atuação como instrução separada.

## Disparo e ritmo

| Momento | Regra do roteiro |
| --- | --- |
| Começo, meio e reta final | Decisão proposta para o roteiro. A primeira rodada tem fala própria. Depois, use começo abaixo de 35% da meta, meio de 35% a 74% e reta final a partir de 75%, pela maior pontuação. Entrada de chefão e ponto decisivo têm prioridade sobre essa faixa. |
| Segunda, terceira e demais visitas | Conte aparições **por ID do chefão, por partida**, uma por rodada de chefe. O sorteio atual percorre os nove antes de repetir qualquer um. Ao voltar, prefira a fala que lembra o resultado da última visita daquele chefe. Use a fala genérica de segunda ou terceira em diante se faltar histórico. Novo jogo zera a memória. Reconexão não conta como visita. |
| Entrada do chefe | Depois da vinheta, toque uma entrada. Se houver tempo, o narrador chama e o chefe responde. Se a preparação estiver curta, o chefe fala sozinho. Avise sobre a proteção só com um texto compatível com o poder. |
| Pergunta | A chamada opcional vem antes da leitura. Dê prioridade ao enunciado em `QUESTION_READING`. Ao abrir o cronômetro, use no máximo uma chamada curta. Em Relógio Cego, termine a fala antes da contagem silenciosa. |
| Zero respostas, zero acertos e acerto único | Use `lastReveal.breakdown` para distinguir respostas registradas de acertos. Zero respostas ganha `no_answers`. Com respostas e zero acertos, use `zero_correct`. Um acerto ganha `one_correct`. `all_correct` exige que todos os participantes elegíveis acertem e que haja pelo menos dois. Bots entram na contagem. Exclua quem caiu e ficou imune sem responder. Em sala com apenas um participante elegível, use uma reação de acerto único que não pressuponha rivais. |
| Revelação normal e de chefe | Leia a resposta e, se couber, acrescente **uma** reação. Na rodada de chefe, a reação é dele. Na normal, é do narrador. Use o comentário de poder só quando o efeito foi confirmado e sem engolir os casos de zero ou um acerto. |
| Placar e momentos raros | Troca de líder exige novo primeiro lugar isolado. Empate continua aberto. Sequência e recuperação disparam na transição, uma vez. Ponto decisivo só recebe fala de vitória quando o jogo confirmou campeão. Eventos raros concorrem pelo mesmo espaço de reação. |
| Retratos de chefão | Na entrada, use **Ameaça**. Durante a intervenção, **Poder ativo**. Com zero acertos, **Vitória**. Com acertos, use **Derrota** quando a fala mostrar surpresa ou contrariedade. Em repartição neutra, **Poder ativo** ainda serve. |
| Fala repetida e fechamento | Alterne os takes disponíveis e evite repetir a mesma variante na rodada seguinte. Corte avisos vencidos na troca de fase. No pódio, toque a chamada fixa seguida de uma locução do resultado. |

A narração que roda hoje no telão usa `speechSynthesis`. O projeto também tem scripts Gemini, perfis de casting e amostras WAV de teste. Este roteiro é a pauta de gravação e de seleção das falas.

## Narrador

### Lobby

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `welcome-01` | Receber jogadores na sala | sorriso calmo e venenoso | “Bem-vindos ao Quiz do Caos, queridos. Escolham um lugar e tentem não passar tanta vergonha hoje.” |
| `welcome-02` | Receber jogadores na sala | vaidoso, tom baixo no fim | “Peguem seus personagens. Eu ensaiei essa abertura no espelho e tô ótimo demais pra esperar.” |
| `welcome-03` | Receber jogadores na sala | animado na medida, dono do programa | “A luz vermelha acendeu, então o palco já é meu. Quer dizer, bem-vindos ao Quiz do Caos.” |
| `welcome-04` | Receber jogadores na sala | falso acolhimento, suave | “Sentem nos seus banquinhos, meus anjos. Prometo que a humilhação vai ser bem rapidinha.” |
| `welcome-05` | Receber jogadores na sala | sarcasmo seco | “Escolham qualquer boneco aí, faz diferença nenhuma quando todo mundo aqui vai errar igual.” |
| `welcome-06` | Receber jogadores na sala | leve, irônico | “Hora de escolher quem vai sofrer no telão hoje. Já pegou o seu? Que pena.” |
| `lobby_wait-01` | Sala aguardando mais participantes | entediado, seco | “Ainda falta gente nessa porra ou vocês tão esperando convite impresso?” |
| `lobby_wait-02` | Sala aguardando mais participantes | tom baixo, vaidoso | “Tem cadeira vazia no meu palco, e eu detesto esperar. Entrem logo.” |
| `lobby_wait-03` | Sala aguardando mais participantes | sorriso forçado | “Tô aqui segurando o carisma sozinho faz tempo. Cadê o resto do elenco?” |
| `rematch-01` | Volta ao lobby após uma partida | malicioso, satisfeito | “Voltaram, é? Adoro quando vocês pedem bis da própria derrota.” |
| `rematch-02` | Volta ao lobby após uma partida | sarcasmo leve | “Mais uma partida? Pelo visto a surra anterior não foi suficiente.” |
| `rematch-03` | Volta ao lobby após uma partida | dono do estúdio | “Cortina aberta de novo. Escolham logo os personagens pra gente recomeçar.” |

### Veto

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `veto_open-01` | Abertura do veto | ironia suave, direta | “Vetem até dois temas. Vou fingir que a opinião de vocês vale alguma coisa, olha como eu sou bonzinho.” |
| `veto_open-02` | Abertura do veto | malícia leve | “Escolham dois assuntos pra jogar fora, já que estudar ninguém estudou mesmo.” |
| `veto_open-03` | Abertura do veto | rápido, seco | “Dois vetos pra cada um. Cortem o que dá medo e não enrolem.” |
| `veto_open-04` | Abertura do veto | vaidoso | “Olha eu sendo generoso deixando vocês riscarem dois temas da minha pauta.” |
| `veto_open-05` | Abertura do veto | sarcasmo seco | “Mandem dois temas pro lixo de uma vez que eu quero ver é gente errando.” |
| `veto_open-06` | Abertura do veto | provocador | “Qual matéria faz vocês suarem frio? Risca logo duas.” |
| `veto_done-01` | Veto concluído | corte seco | “Chega de escolha. O que sobrou vai pro telão agora.” |
| `veto_done-02` | Veto concluído | sorriso satisfeito | “Vetos fechados. Acabou a democracia, agora eu mando de novo.” |
| `veto_done-03` | Veto concluído | firme pro estúdio | “Fechou! Roda esse sorteio, produção.” |

### Preparação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_round-01` | Primeira rodada | entrada elegante, tom venenoso | “Estamos no ar. Primeira rodada, peguem as cartas e tentem não me entediar.” |
| `first_round-02` | Primeira rodada | sarcasmo leve | “Primeira rodada! Façam cara de quem sabe alguma coisa, a câmera gosta de teatro.” |
| `first_round-03` | Primeira rodada | animado, direto | “Abriu o jogo. Vamos ver quem joga sujo antes mesmo da primeira pergunta.” |
| `round_early-01` | Rodadas iniciais | suave, irônico | “Comecinho tranquilo ainda, né? Aproveitem enquanto vocês ainda são amigos.” |
| `round_early-02` | Rodadas iniciais | instigador | “Tá calmo demais aqui. Alguém taca uma carta no coleguinha pra dar graça.” |
| `round_early-03` | Rodadas iniciais | risada curta, seco | “Aquecendo ainda. Depois não vem reclamar que a sabotagem foi pesada.” |
| `round_early-04` | Rodadas iniciais | observador cínico | “Já tem gente olhando mais pras cartas do que pra mim. Que falta de consideração.” |
| `round_early-05` | Rodadas iniciais | casual | “Começo de partida é bonito assim mesmo, todo mundo sorrindo antes da primeira facada.” |
| `round_early-06` | Rodadas iniciais | provocação leve | “Vão jogar certinho mesmo ou já tem alguém escondendo trapaça na mão?” |
| `round_mid-01` | Meio da partida | satisfeito com a briga | “Metade do programa e o clima já azedou. Dá pra sentir o ranço daqui.” |
| `round_mid-02` | Meio da partida | provocação direta | “Próximo tema na tela. Essa carta parada aí tá criando mofo pra quê?” |
| `round_mid-03` | Meio da partida | ácido, sorriso torto | “Meio do jogo! O líder já tá insuportável e o lanterna tá desesperado, ótimo.” |
| `round_mid-04` | Meio da partida | sarcasmo seco | “O placar tá ficando sério, pena que a cara de vocês continua uma piada.” |
| `round_mid-05` | Meio da partida | tom baixo, venenoso | “Vai esperar perder de vez pra usar essa carta, meu bem? Joga logo.” |
| `round_mid-06` | Meio da partida | animado na medida | “Segue o jogo. Quero ver traição barata quando a pergunta apertar.” |
| `round_late-01` | Reta final | baixo, vaidoso | “Reta final, meus amores, agora cada ponto dói. Produção, cuida bem do troféu.” |
| `round_late-02` | Reta final | firme, tenso | “Chegamos na parte boa. Quem errar agora vai dormir pensando nisso.” |
| `round_late-03` | Reta final | tom baixo | “O troféu tá logo ali. Basta uma cagada do líder pra virar tudo.” |
| `round_late-04` | Reta final | direto, seco | “Reta final. Parem de olhar pro lado, confiram as cartas e boa sorte.” |
| `round_late-05` | Reta final | irônico | “Guardou carta pro grande momento? Pois bem, é agora.” |
| `round_late-06` | Reta final | seco, impaciente | “Últimas rodadas. Se for pra fazer merda, pelo menos façam rápido.” |
| `theme-01` | Chamada do tema sorteado | animado, claro | “Olha o telão. O tema agora é {{tema}}, boa sorte.” |
| `theme-02` | Chamada do tema sorteado | seco, curioso | “Caiu {{tema}}. Quero ver quem vai fingir que entende disso.” |
| `theme-03` | Chamada do tema sorteado | apresentador clássico com ironia | “Sobe na tela, produção. Vamos falar de {{tema}}.” |
| `boss_tease-01` | Invasão confirmada, antes da voz do chefe | falso susto, volta pro sorriso | “Eita, caiu a energia? Brincadeira, só chamei um chefão pra estragar a paz de vocês.” |
| `boss_tease-02` | Invasão confirmada, antes da voz do chefe | tom baixo, sinistro | “Baixem a luz, queridos. Tem visita chegando no estúdio.” |
| `boss_tease-03` | Invasão confirmada, antes da voz do chefe | grave, seco | “Silêncio no palco. O chefão acabou de entrar.” |
| `boss_tease-04` | Invasão confirmada, antes da voz do chefe | apresentador irônico | “Abre espaço, produção. Trouxe um convidado especial pra dar trabalho.” |
| `boss_tease-05` | Invasão confirmada, antes da voz do chefe | sorriso leve | “Quando o jogo fica fácil demais, eu chamo um chefão pra morder vocês.” |
| `boss_tease-06` | Invasão confirmada, antes da voz do chefe | provocador | “Olhem pro corredor. Tem visita e ela não veio pra bater papo.” |
| `match_point_one-01` | Um concorrente em ponto decisivo | alerta tenso | “{{jogador}} já tá na cara do gol. Vão deixar ganhar fácil assim?” |
| `match_point_one-02` | Um concorrente em ponto decisivo | provocado, rápido | “{{jogador}} bateu a meta. Se ninguém sabotar agora, eu vou ficar decepcionado.” |
| `match_point_one-03` | Um concorrente em ponto decisivo | venenoso | “Olha {{jogador}} já se achando campeão. Pena que ainda falta uma rodada pra dar tudo errado.” |
| `match_point_many-01` | Vários concorrentes em ponto decisivo | animado | “Tem mais de um no páreo! Agora eu quero dedo no cu e gritaria.” |
| `match_point_many-02` | Vários concorrentes em ponto decisivo | cínico | “Vários na cara do troféu. Adoro quando a amizade acaba na última rodada.” |
| `match_point_many-03` | Vários concorrentes em ponto decisivo | rápido pro estúdio | “Metade da sala empatada na meta! Segura o troféu aí, produção.” |
| `normal_after_boss-01` | Primeira rodada normal após o chefão | aliviado falso | “Pronto, o bicho foi embora. Agora quem volta a mandar sou eu.” |
| `normal_after_boss-02` | Primeira rodada normal após o chefão | irônico | “Sobreviveram ao chefão? Milagre. Pena que o resto do jogo continua.” |
| `normal_after_boss-03` | Primeira rodada normal após o chefão | sorriso cínico | “Passou o susto. Podem voltar pras cartas agora.” |
| `teams_start-01` | Abertura de partida no Modo Equipes | grandioso, provocador | “Batalha de equipes no palco! Time A contra Time B — e lembrem que cada um tem um escudo de aliado pra salvar o colega.” |
| `teams_start-02` | Abertura de partida no Modo Equipes | irônico, animado | “Hoje o caos é em dupla e trio! Escolham bem quem proteger, porque se um afundar, leva o time inteiro junto.” |
| `ally_shield-01` | Escudo de Aliado ativado na preparação | admirado, sarcástico | “Olha que bonito, jogou escudo pro colega de time! Quero ver se a amizade dura até o fim da rodada.” |
| `ally_shield-02` | Escudo de Aliado ativado na preparação | sorriso cínico | “Escudo de aliado na mesa! Um salvando a pele do outro — fofo, quase me emocionei.” |
| `final_open-01` | Abertura da final súbita Tudo ou Nada | tenso, teatral | “Tudo ou Nada no palco! Dois finalistas, doze segundos, zero cartas. Quem acertar primeiro leva o troféu!” |
| `final_open-02` | Abertura da final súbita Tudo ou Nada | grave, suspense | “Empate na boca do gol! Apaguem as luzes, produção — doze segundos no relógio, sem carta e sem perdão!” |

### Leitura da pergunta

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `language_intro-01` | Idioma estrangeiro confirmado no telão | malicioso, curto | “Surpresa. Agora lê essa porra em {{idioma}}.” |
| `language_intro-02` | Idioma estrangeiro confirmado no telão | irônico, rápido | “Mudamos pra {{idioma}} porque português tava fácil demais.” |
| `language_intro-03` | Idioma estrangeiro confirmado no telão | seco | “Prepara o tradutor mental que o enunciado veio em {{idioma}}.” |
| `suspense_intro-01` | Abertura curta de leitura decisiva | baixo, firme | “Silêncio e escutem até o fim.” |
| `suspense_intro-02` | Abertura curta de leitura decisiva | tom baixo | “Presta atenção nessa aqui.” |
| `suspense_intro-03` | Abertura curta de leitura decisiva | firme, rápido | “Ouçam tudo antes de sair clicando igual doido.” |
| `robozao_intro-01` | Apresentador passa a leitura da pergunta ao Robozão | irônico, pigarro cínico | “Eu jamais gastaria meus tokens... cof, cof, minha voz lendo perguntas idiotas pra vocês. Vai, Robozão.” |
| `robozao_intro-02` | Apresentador passa a leitura da pergunta ao Robozão | risada debochada, vaidoso | “EU ler as perguntas? Hahahahaha! Não me faça piadas. Solta o Robozão aí.” |
| `robozao_intro-03` | Apresentador passa a leitura da pergunta ao Robozão | direto pro estúdio, preguiçoso | “Produção, solta o Robozão pra ler as perguntas.” |
| `robozao_intro-04` | Apresentador passa a leitura da pergunta ao Robozão | esnobe, sorriso seco | “Meu cachê é caro demais pra ler enunciado. Robozão, faz o trabalho braçal aí pra mim.” |
| `robozao_intro-05` | Apresentador passa a leitura da pergunta ao Robozão | sarcasmo seco, entediado | “Eu tenho cara de teleprompter agora? Lê essa tranqueira aí, lata-velha.” |

### Resposta e cronômetro

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `go-01` | Alternativas liberadas | direto, rápido | “Valendo!” |
| `go-02` | Alternativas liberadas | rápido, animado | “Responde logo!” |
| `go-03` | Alternativas liberadas | seco | “Já!” |
| `go-04` | Alternativas liberadas | curto | “Vai!” |
| `go-05` | Alternativas liberadas | impaciente leve | “Clica logo!” |
| `go-06` | Alternativas liberadas | animado | “Manda ver!” |
| `time_low-01` | Pouco tempo restante | urgente, irônico | “Tá acabando o tempo, seus lerdos.” |
| `time_low-02` | Pouco tempo restante | rápido | “Segundos finais! Vão ficar olhando pro nada?” |
| `time_low-03` | Pouco tempo restante | ácido | “Bora, o relógio não vai esperar vocês pensarem.” |
| `all_locked-01` | Todos responderam antes do tempo | corte seco | “Todo mundo clicou. Agora vamos ver o estrago.” |
| `all_locked-02` | Todos responderam antes do tempo | satisfeito | “Fechou. Ninguém mais muda nada.” |
| `all_locked-03` | Todos responderam antes do tempo | rápido, malicioso | “Palpites travados. Hora de ver quem passou vergonha.” |

### Revelação

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `correct_answer-01` | Resposta correta revelada | claro, direto | “No telão: a resposta era {{resposta}}.” |
| `correct_answer-02` | Resposta correta revelada | seco, vaidoso | “Óbvio que era {{resposta}}, até eu sabia.” |
| `correct_answer-03` | Resposta correta revelada | direto | “O gabarito confirma {{resposta}}.” |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | sarcasmo seco | “Ninguém acertou porra nenhuma. Parabéns pela consistência, seus animais.” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | falsa gratidão seca e ameaçadora | “Zero acertos? Os senhores estão fazendo o seu apresentador muito feliz, muito obrigado.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | irônico | “Chutaram tudo errado com uma convicção linda.” |
| `zero_correct-04` | Houve respostas, mas ninguém acertou | decepção calma | “A pergunta tava dada e mesmo assim erraram em grupo.” |
| `zero_correct-05` | Houve respostas, mas ninguém acertou | surpresa seca | “Nem um acerto. Abaixa a nota dessa turma, produção.” |
| `zero_correct-06` | Houve respostas, mas ninguém acertou | ácido, direto | “Quatro opções na tela e conseguiram errar todas as certas.” |
| `no_answers-01` | Ninguém registrou resposta | tom baixo, seco | “Ninguém respondeu? Dormiram ou ficaram sem ar com o meu charme?” |
| `no_answers-02` | Ninguém registrou resposta | irônico | “Zero cliques. Travou o cérebro de todo mundo ao mesmo tempo?” |
| `no_answers-03` | Ninguém registrou resposta | sarcasmo seco | “Acabou o tempo e ninguém apertou nada. Excelente participação.” |
| `one_correct-01` | Só um acertou | irônico, animado na medida | “Um único acerto. Joga um confete solitário aí, produção.” |
| `one_correct-02` | Só um acertou | alívio cômico | “Aleluia, um cérebro funcionando nessa sala.” |
| `one_correct-03` | Só um acertou | sorriso malicioso | “Um acertou e o resto ficou com cara de tacho.” |
| `one_correct-04` | Só um acertou | sarcasmo leve | “Uma pessoa salvou a pátria no meio desse bando de anta.” |
| `one_correct-05` | Só um acertou | surpresa seca | “Por um triz não dava zero de novo. Pelo menos alguém leu.” |
| `one_correct-06` | Só um acertou | direto | “Um único sobrevivente no gabarito. Que vergonha pros outros.” |
| `one_correct_named-01` | Só um acertou, com nome público | sorriso venenoso | “Só {{jogador}} acertou. O resto pode ir chorar no canto.” |
| `one_correct_named-02` | Só um acertou, com nome público | destaque claro | “{{jogador}} carregou a inteligência da sala inteira agora.” |
| `one_correct_named-03` | Só um acertou, com nome público | irônico | “Único acerto de {{jogador}}. Pelo menos um aqui prestou atenção.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | desconfiado | “Todo mundo acertou? Que merda é essa, quem vazou a cola?” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | irritado falso | “Acerto geral. Parem de ir bem que estraga a minha graça.” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | desconfiado | “Todo mundo acertou junto? Tão colando no grupo, né?” |
| `all_correct-04` | Todos acertaram, com dois ou mais participantes | aplauso irônico | “Acertaram todos. Calma que a próxima aperta.” |
| `all_correct-05` | Todos acertaram, com dois ou mais participantes | seco pro estúdio | “Gabarito completo? Sobe o nível dessas perguntas, produção.” |
| `all_correct-06` | Todos acertaram, com dois ou mais participantes | sorriso forçado | “Parabéns pra sala inteira. Aproveitem enquanto tá fácil.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | cínico, direto | “Metade riu, metade se fodeu. Equilíbrio perfeito.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | provocador leve | “Uns comemoram, outros já tão inventando desculpa.” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | ácido | “O palco rachou no meio. Adoro quem erra olhando feio pro lado.” |
| `lead_swap-01` | Nova liderança isolada após a revelação | animado | “Olha a virada no placar! Mudou quem manda aqui.” |
| `lead_swap-02` | Nova liderança isolada após a revelação | claro, provocador | “{{jogador}} tomou a ponta. Quero ver quanto tempo aguenta aí.” |
| `lead_swap-03` | Nova liderança isolada após a revelação | provocador | “Tem líder novo na área. O antigo já pode descer do salto.” |
| `lead_swap-04` | Nova liderança isolada após a revelação | claro | “Puxaram o tapete lá em cima. Acende o telão, produção.” |
| `lead_swap-05` | Nova liderança isolada após a revelação | venenoso | “{{jogador}} assumiu a liderança. Já prepara as costas pras facadas.” |
| `lead_swap-06` | Nova liderança isolada após a revelação | animado | “Agora é {{jogador}} no topo. Quem vai derrubar primeiro?” |
| `lead_tie-01` | Empate na liderança | divertido | “Empate no topo! Briguem aí pra ver quem fica.” |
| `lead_tie-02` | Empate na liderança | sarcasmo seco | “Empatados em primeiro. Dois teimosos dividindo o mesmo degrau.” |
| `lead_tie-03` | Empate na liderança | irônico | “Empate lá em cima. Traz só um troféu, produção, quero ver como resolvem.” |
| `streak_three-01` | Três acertos consecutivos recém-alcançados | provocador | “Três seguidas! Alguém taca uma carta aí antes que fique metido.” |
| `streak_three-02` | Três acertos consecutivos recém-alcançados | irônico | “Três certas em sequência. Já tá se achando gênio, né?” |
| `streak_three-03` | Três acertos consecutivos recém-alcançados | direto | “Uma, duas, três seguidas. Parem de olhar e sabotem logo.” |
| `comeback-01` | Acertou após duas ou mais rodadas sem acerto | ironia leve | “Milagre no estúdio, acertou uma depois de tanto vexame.” |
| `comeback-02` | Acertou após duas ou mais rodadas sem acerto | sarcasmo acolhedor | “Olha quem acordou. Finalmente saiu um acerto.” |
| `comeback-03` | Acertou após duas ou mais rodadas sem acerto | risada leve | “Voltou pro jogo. Achei que tinha esquecido como lê.” |
| `sabotage_backfire-01` | Reflexão de sabotagem confirmada no palco | riso curto | “Refletiu na cara! Quem mandou tentar ser malandro sem olhar o escudo?” |
| `sabotage_backfire-02` | Reflexão de sabotagem confirmada no palco | sarcasmo puro | “A carta voltou pro remetente. Toma essa de troco.” |
| `sabotage_backfire-03` | Reflexão de sabotagem confirmada no palco | charme venenoso | “Bateu e voltou. Ai, como é bom quando o feitiço vira.” |
| `winner_pending-01` | Vitória confirmada antes do pódio | suspense suave | “O placar fechou. Segura o nome só mais um segundo.” |
| `winner_pending-02` | Vitória confirmada antes do pódio | grave, teatral | “Temos um vencedor, mas eu gosto de fazer suspense antes de contar.” |
| `winner_pending-03` | Vitória confirmada antes do pódio | solene irônico | “Acabou a disputa. Vamos pro pódio.” |
| `show_rivals-01` | Destaque de rivalidade ou vingança no palco | malicioso, divertido | “Isso aí já virou perseguição pessoal no palco! Produção, traz a pipoca que o clima azedou.” |
| `show_rivals-02` | Destaque de rivalidade ou vingança no palco | irônico, venenoso | “Que troca de carinho maravilhosa! Adoro quando a rivalidade sai do controle.” |
| `show_comeback-01` | Destaque de virada saindo da lanterna pro topo | surpresa teatral | “Do último lugar direto pro topo! Que virada absurda, produção — o líder antigo tá em choque.” |
| `show_comeback-02` | Destaque de virada saindo da lanterna pro topo | animado, impactado | “Saiu da lanterna pra liderança numa tacada só! Agora sim o palco pegou fogo.” |
| `show_last_sec-01` | Destaque de acerto no último segundo | tenso, admirado | “No apagar das luzes! Acertou no último segundo com o cronômetro gritando.” |
| `show_last_sec-02` | Destaque de acerto no último segundo | energético leve | “Que sangue frio! Salvou a resposta faltando menos de um segundo no relógio.” |
| `show_hot_streak-01` | Destaque de cinco acertos seguidos | provocador, animado | “Cinco acertos seguidos! Alguém taca uma sabotagem nesse ser humano antes que ele ganhe sozinho.” |
| `show_hot_streak-02` | Destaque de cinco acertos seguidos | irônico, agitado | “Pegou fogo no estúdio! Cinco em sequência sem errar uma — a mesa tá assistindo de camarote?” |
| `show_cold_streak-01` | Destaque de três erros seguidos | deboche seco | “Três erros seguidos! Alguém verifica se esse celular ainda tá ligado.” |
| `show_cold_streak-02` | Destaque de três erros seguidos | zombaria leve | “A zica bateu forte! Três rodadas errando tudo — nem chutando de olho fechado dava tão ruim.” |

### Mercador e Tigrinho

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `merchant_open-01` | Mercador abriu | vendedor malandro | “O Mercador abriu. Comprem logo, e se pegarem fiado a cobrança vem com juros.” |
| `merchant_open-02` | Mercador abriu | pressa leve | “Banca aberta! Gastem esses pontos antes que o vizinho leve a melhor.” |
| `merchant_open-03` | Mercador abriu | sedutor venenoso | “O Mercador chegou com estoque novo. Vai resistir ou vai se endividar, docinho?” |
| `merchant_open-04` | Mercador abriu | direto | “Balcão aberto. Aqui você troca ponto por maldade.” |
| `merchant_open-05` | Mercador abriu | impaciente | “Escolham logo as cartas que o Mercador não tem o dia todo.” |
| `merchant_open-06` | Mercador abriu | irônico | “Promoção imperdível: tudo caro e tudo sujo, do jeito que vocês gostam.” |
| `merchant_closed-01` | Mercador fechou | corte rápido | “Fechou a lojinha. Agora vão lá usar essas porcarias.” |
| `merchant_closed-02` | Mercador fechou | leve | “O Mercador foi embora. Espero que ninguém tenha ficado devendo.” |
| `merchant_closed-03` | Mercador fechou | seco | “Acabou as compras. De volta pro jogo.” |
| `tigrinho_win-01` | Giro com ganho líquido público | espanto cômico | “Eita porra, o Tigrinho pagou mesmo? Confere se não bugou.” |
| `tigrinho_win-02` | Giro com ganho líquido público | animado leve | “Soltou a carta! O Tigrinho ficou com pena e deu pontos.” |
| `tigrinho_win-03` | Giro com ganho líquido público | sarcasmo | “Ganhou no giro. Cuidado que a sorte cobra depois.” |
| `tigrinho_loss-01` | Giro com perda líquida pública | risada seca | “O Tigrinho comeu tudo. Quem mandou confiar num tigre?” |
| `tigrinho_loss-02` | Giro com perda líquida pública | zombaria | “Rodou, brilhou e perdeu os pontos. Pelo menos a música foi boa.” |
| `tigrinho_loss-03` | Giro com perda líquida pública | seco | “Perdeu no giro de novo. O vício tá bonito hoje.” |
| `debt-01` | Entrada no fiado com estado público | tom baixo, malicioso | “Pegou fiado, é? Agora seu nome tá no caderninho.” |
| `debt-02` | Entrada no fiado com estado público | malicioso | “Abriu dívida com o Mercador. Adoro ver gente enrolada em parcela.” |
| `debt-03` | Entrada no fiado com estado público | irônico | “Entrou no fiado. Boa sorte tentando pagar isso sem chorar.” |
| `rematch_debt-01` | Jogador quitou o fiado, com mudança confirmada no estado público | alívio irônico | “Pagou o fiado! Que sem graça, eu já tava preparando a cobrança.” |
| `rematch_debt-02` | Jogador quitou o fiado, com mudança confirmada no estado público | surpresa irônica | “Quitou a dívida? Quem diria que existe gente honesta aqui.” |
| `rematch_debt-03` | Jogador quitou o fiado, com mudança confirmada no estado público | seco | “Conta paga. Pode tirar o nome do Serasa do Caos.” |

### Entrada e apostas do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `duel_bet-01` | Apostas abertas no duelo | satisfeito | “Tem duelo no palco. Apostem os pontos pra ver dois desesperados se enfrentando.” |
| `duel_bet-02` | Apostas abertas no duelo | rápido | “Duelo armado. Quem tiver coragem bota ponto na mesa.” |
| `duel_bet-03` | Apostas abertas no duelo | provocador | “Dois no palco e o resto apostando. Adoro quando lucram com a desgraça alheia.” |
| `group_bet-01` | Apostas abertas no jogo coletivo | animado, ironia no fim | “Apostas abertas pro minigame! Quem autorizou essa baixaria? Fui eu, claro.” |
| `group_bet-02` | Apostas abertas no jogo coletivo | animado leve | “Minigame coletivo na tela. Apostem antes que a sorte mude.” |
| `group_bet-03` | Apostas abertas no jogo coletivo | cínico | “Vai todo mundo pro minigame agora. Podem apostar seus pontos.” |

### Minigame em andamento

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `duel_go-01` | Duelo liberado | firme | “Desafiantes prontos? Comecem logo.” |
| `duel_go-02` | Duelo liberado | rápido | “Começou o duelo. Sem choro.” |
| `duel_go-03` | Duelo liberado | curto | “Caiam dentro.” |
| `group_go-01` | Minigame coletivo liberado | animado | “Valendo o minigame! Tentem não fazer papel de bobo.” |
| `group_go-02` | Minigame coletivo liberado | energético leve | “Começou! Dedo rápido e zero dignidade.” |
| `group_go-03` | Minigame coletivo liberado | animado | “Todo mundo pronto? Já tá valendo.” |
| `blind_clock-01` | Instrução antes da contagem silenciosa | tom baixo | “Silêncio agora e contem na cabeça. Quero ver esse relógio falhar.” |
| `blind_clock-02` | Instrução antes da contagem silenciosa | baixo, provocador | “Contem em silêncio, meus anjos. Se errarem por pouco, eu vou rir.” |
| `blind_clock-03` | Instrução antes da contagem silenciosa | seco | “Agora é só vocês e a contagem na cabeça. Boa sorte.” |
| `mg_odd_or_even-01` | Regra do minigame Ímpar ou Par | animado, provocador | “Ímpar ou Par no palco! Escolham o lado, joguem um número de zero a cinco e rezem pra soma ficar do lado de vocês.” |
| `mg_odd_or_even-02` | Regra do minigame Ímpar ou Par | irônico, rápido | “Duelo de Ímpar ou Par! Escolhe um número no celular e torce pra matemática não te humilhar hoje.” |
| `mg_tic_tac_toe-01` | Regra do minigame Jogo da Velha Turbo | energético, corte seco | “Jogo da Velha Turbo! Cinco segundos por jogada, fechou três em linha levou o duelo. Piscou, perdeu.” |
| `mg_tic_tac_toe-02` | Regra do minigame Jogo da Velha Turbo | firme, pressa leve | “Tabuleiro na tela! Montem uma fileira de três antes que o relógio de cinco segundos jogue por vocês.” |
| `mg_two_or_one-01` | Regra do minigame 2 ou 1 | animado, claro | “É Dois ou Um! Todo mundo escolhe um ou dois dedos, e só leva o prêmio quem ficar sozinho no número diferente.” |
| `mg_two_or_one-02` | Regra do minigame 2 ou 1 | sarcástico leve | “Dois ou Um valendo! Escolham um ou dois no celular — se empatar com a manada, já era.” |
| `mg_rps-01` | Regra do minigame Pedra, Papel e Tesoura | grandioso, direto | “Pedra, Papel e Tesoura melhor de três! Quem vencer duas mãos primeiro leva a Carta Lendária pra casa.” |
| `mg_rps-02` | Regra do minigame Pedra, Papel e Tesoura | animado na medida | “Clássico no palco! Escolham pedra, papel ou tesoura e ganhem duas rodadas pra abocanhar a Lendária.” |
| `mg_range_ball-01` | Regra do minigame Bola na Faixa | misterioso leve | “Bola na Faixa! Chutem um número de um a cem — quem chegar mais perto do alvo secreto fatura a Lendária.” |
| `mg_range_ball-02` | Regra do minigame Bola na Faixa | provocador | “Mirem no escuro! Escolham de um a cem no celular e torçam pra colar no número secreto do estúdio.” |
| `mg_blind_clock-01` | Regra do minigame Relógio Cego | tom baixo, tenso | “Relógio Cego! O cronômetro some da tela, contem o tempo na cabeça e apertem o botão no segundo exato.” |
| `mg_blind_clock-02` | Regra do minigame Relógio Cego | baixo, firme | “Silêncio total! Sem relógio na tela, contem mentalmente e travem o botão o mais perto possível do alvo.” |
| `mg_lowest_unique-01` | Regra do minigame Menor Número Único | claro, malicioso | “Menor Número Único! Escolham de um a dez — ganha quem acertar o menor número que ninguém mais repetiu.” |
| `mg_lowest_unique-02` | Regra do minigame Menor Número Único | irônico | “Pensem diferente ou percam juntos! Escolham de um a dez; o menor número sem cópia leva a Lendária.” |
| `mg_bomb_vaults-01` | Regra do minigame Cofres da Bomba | dramático, sorriso cínico | “Cofres da Bomba! Escolham um cofre pra abrir — um esconde a Carta Lendária e o resto é só fumaça.” |
| `mg_bomb_vaults-02` | Regra do minigame Cofres da Bomba | provocador leve | “Hora de testar a sorte nos Cofres da Bomba! Cliquem no cofre certo e rezem pra não explodir na cara.” |

### Resultado do minigame

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `duel_winner-01` | Vencedor do duelo confirmado | irônico | “{{jogador}} amassou no duelo. O outro pode ir descansar.” |
| `duel_winner-02` | Vencedor do duelo confirmado | animado | “Vitória de {{jogador}}! Que surra bonita.” |
| `duel_winner-03` | Vencedor do duelo confirmado | seco | “Acabou. {{jogador}} levou a melhor no duelo.” |
| `duel_draw-01` | Empate do duelo confirmado | decepção cômica | “Empatou? Sério que não serviram nem pra se derrotar direito?” |
| `duel_draw-02` | Empate do duelo confirmado | sarcasmo seco | “Deu empate no duelo. Que desperdício de disputa.” |
| `duel_draw-03` | Empate do duelo confirmado | irônico | “Empataram. Podem dividir o constrangimento pela metade.” |
| `minigame_result-01` | Desfecho coletivo confirmado | irônico, satisfeito | “Resultado no telão. Que bagunça bonita de assistir.” |
| `minigame_result-02` | Desfecho coletivo confirmado | animado | “Fechou o minigame. Olhem no telão quem se deu bem e quem se estrepou.” |
| `minigame_result-03` | Desfecho coletivo confirmado | rápido | “Acabou a prova. Confiram o estrago no placar.” |

### Pódio

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `winner_intro-01` | Entrada do pódio | animado na medida | “Solta esse confete, produção! O Quiz do Caos tem campeão.” |
| `winner_intro-02` | Entrada do pódio | drama leve | “Depois de tanta traição e chute torto, alguém sobreviveu pro troféu.” |
| `winner_intro-03` | Entrada do pódio | vaidoso | “Chegamos ao pódio. Pena que o show principal ainda seja eu.” |
| `winner_intro-04` | Entrada do pódio | suspense suave | “Chegamos ao fim. Vamos revelar logo quem levou.” |
| `winner_intro-05` | Entrada do pódio | direto pro estúdio | “Acende o pódio, produção. Hora do nome.” |
| `winner_intro-06` | Entrada do pódio | sarcasmo leve | “Acabaram as cartas, acabou a desculpa. Vamos entregar o troféu.” |
| `winner_name-01` | Campeão com nome e placar finais | celebração clara | “{{jogador}} venceu o Quiz do Caos com {{pontos}} pontos! Palmas pra essa fera.” |
| `winner_name-02` | Campeão com nome e placar finais | grandioso | “O título do Quiz do Caos é de {{jogador}}, com {{pontos}} pontos!” |
| `winner_name-03` | Campeão com nome e placar finais | claro, vibrante | “Com {{pontos}} pontos, {{jogador}} leva o troféu pra casa!” |
| `podium-01` | Encerramento no pódio | beijo irônico, leve | “Sobreviveram ao palco de hoje. Agora podem ir até a próxima.” |
| `podium-02` | Encerramento no pódio | encerramento animado | “Obrigado pela audiência e pelas humilhações. Até o próximo Quiz do Caos.” |
| `podium-03` | Encerramento no pódio | riso curto final | “Palmas pro campeão! Os derrotados ganham um abraço e a porta da rua. Tchauzinho.” |
| `final_upset-01` | Virada do vice-líder no Tudo ou Nada | espanto grandioso | “VIRADA HISTÓRICA NO TUDO OU NADA! O vice-líder roubou o troféu no último suspiro!” |
| `final_upset-02` | Virada do vice-líder no Tudo ou Nada | teatral, elétrico | “Inacreditável! O líder dormiu no ponto e perdeu o título na pergunta decisiva!” |
| `final_hold-01` | Líder manteve o título no Tudo ou Nada | firme, solene | “Sobreviveu ao Tudo ou Nada! O líder segurou a coroa na marra até o último segundo.” |
| `final_hold-02` | Líder manteve o título no Tudo ou Nada | irônico, grandioso | “Ninguém tirou o troféu da mão do líder! Final dramática e título confirmado no telão.” |
| `teams_win-01` | Vitória de equipe confirmada no pódio | celebração animada | “Vitória de equipe no Quiz do Caos! Trabalho em grupo e traição sincronizada deram resultado!” |
| `teams_win-02` | Vitória de equipe confirmada no pódio | sarcasmo festivo | “O time campeão fechou o placar! Podem comemorar juntos, que o outro lado já tá se culpando.” |
| `recap_open-01` | Abertura dos Melhores Momentos de doze segundos | apresentador de TV, animado | “Solta o replay, produção! Hora de rever os maiores absurdos dessa partida.” |
| `recap_open-02` | Abertura dos Melhores Momentos de doze segundos | malicioso, teatral | “Luzes nos melhores momentos! Vamos passar a limpo cada humilhação da noite.” |

## Chefões

Em cada ficha, as entradas tocam em `PREPARATION`, e as reações e a despedida vêm em `REVEAL`. As lembranças se referem ao último encontro com aquele chefão na partida. A despedida é uma alternativa de transição quando houver espaço no áudio.

### Dragão da Inflação

**Voz Gemini** `Fenrir` · `inflation_dragon`

Grave e cerimonioso. Fale como um banqueiro que considera juros um gesto de carinho. Faça a piada sair com naturalidade, sem gargalhar em todas as frases.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | grave, satisfeito | “Assinem aqui, é só uma perguntinha. O resto tá nas letras miúdas, que ninguém lê mesmo.” |
| `first_entry-02` | Primeira aparição | grave, satisfeito | “A agência abriu! Uma resposta, por gentileza, e leiam as condições antes de sorrir.” |
| `first_entry-03` | Primeira aparição | grave, satisfeito | “Dragão da Inflação, muito prazer. Entrem na fila, que a perguntinha já começou a render.” |
| `second_entry-01` | Segunda aparição | falsa cordialidade | “Voltei, e a saudade de vocês rendeu juros.” |
| `second_entry-02` | Segunda aparição | falsa cordialidade | “A primeira visita era cortesia de abertura, hein? Essa aqui eu cobro.” |
| `second_entry-03` | Segunda aparição | falsa cordialidade | “Que bom rever os clientes! A conta ficou esperando vocês no balcão esse tempo todo.” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | riso pelo nariz | “Na outra visita até o gabarito saiu devedor.” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | riso pelo nariz | “Zero acertos da última vez, e o meu relatório chamou isso de economia.” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | riso pelo nariz | “Já voltei. Da outra vez vocês deixaram o campo dos acertos em branco, lembram?” |
| `third_plus_entry-01` | Terceira aparição em diante | intimidade cínica | “A essa altura eu já posso cobrar taxa de manutenção do palco.” |
| `third_plus_entry-02` | Terceira aparição em diante | intimidade cínica | “Com tanta frequência, a agência já pode oferecer um pacote de visitas.” |
| `third_plus_entry-03` | Terceira aparição em diante | intimidade cínica | “Tantas visitas e ninguém me pediu cartão de cliente ainda?” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | curioso, ameaçador | “Da última vez só um acertou, então pode abrir a agência que hoje rende.” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | curioso, ameaçador | “Um acerto no último atendimento? Anotei como movimentação atípica.” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | curioso, ameaçador | “Só um cliente acertou da última vez, e o meu contador pediu segunda via pra acreditar.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | vaidade ferida | “Da última vez todo mundo acertou, e o meu gerente ainda quer explicações.” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | vaidade ferida | “Todos acertaram da última vez? O banco abre investigação interna por bem menos.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | vaidade ferida | “A última visita fechou com acerto geral. Dia difícil pra diretoria, viu.” |
| `late_entry-01` | Retorno em reta final, como alternativa à entrada | grave, em suspense | “Reta final, e até o troféu já pediu empréstimo.” |
| `late_entry-02` | Retorno em reta final, como alternativa à entrada | grave, em suspense | “Na reta final eu acompanho esse saldo bem de pertinho.” |
| `late_entry-03` | Retorno em reta final, como alternativa à entrada | grave, em suspense | “Tão vendo o troféu? Meu banco já separou um gerente só pra ele.” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | satisfeito, perverso | “O gabarito venceu hoje, e vocês pagam no mês que vem.” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | satisfeito, perverso | “Conferi os palpites um por um e nenhum passou na análise de crédito.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | satisfeito, perverso | “A agência recebeu as respostas e o saldo de acertos ficou zerado.” |
| `no_answers-01` | Ninguém respondeu até o fim | ofendido, contido | “Nem uma resposta? Então eu cobro pela consulta.” |
| `no_answers-02` | Ninguém respondeu até o fim | ofendido, contido | “Nenhum cliente atendeu, e eu registro como visita improdutiva com muito prazer.” |
| `no_answers-03` | Ninguém respondeu até o fim | ofendido, contido | “Nem um palpite entrou no sistema. E o meu expediente, quem paga?” |
| `one_correct-01` | Só um acertou | admiração a contragosto | “Um acerto. Eu tinha calculado um pouquinho menos.” |
| `one_correct-02` | Só um acertou | admiração a contragosto | “Um acerto aprovado, pode guardar o comprovante.” |
| `one_correct-03` | Só um acertou | admiração a contragosto | “Uma resposta certa? Coisa rara até no meu extrato.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | indignado, seco | “Todo mundo acertou? Vou demitir a calculadora.” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | indignado, seco | “Acerto geral, e essa planilha volta direto pro financeiro.” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | indignado, seco | “A agência aprovou todo mundo? Tragam o contador antes que ele fuja.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | calculista | “Teve lucro e teve prejuízo, agora eu quero ver o extrato.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | calculista | “Alguns fecharam no azul. Os outros já conhecem o caminho do caixa.” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | calculista | “Uns acertaram, e os outros ficaram na fila esperando senha.” |
| `special-01` | Penalidade alta do Dragão efetivamente aplicada a pelo menos um jogador. | prazer contido | “Ouviu esse barulho? Foi o boleto caindo.” |
| `special-02` | Penalidade alta do Dragão efetivamente aplicada a pelo menos um jogador. | prazer contido | “Aviso do banco: a penalidade pesou no saldo de alguém.” |
| `special-03` | Penalidade alta do Dragão efetivamente aplicada a pelo menos um jogador. | prazer contido | “O desconto foi gordo. Confiram o extrato com calma, que eu espero.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | falsa gentileza | “A agência fecha, mas os juros ficam de plantão.” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | falsa gentileza | “Fechou o atendimento, e os encargos fazem hora extra.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | falsa gentileza | “Vou recolher o balcão. Bom descanso pra quem ainda consegue dormir.” |

### Polvo dos Prazos Finais

**Voz Gemini** `Kore` · `deadline_octopus`

Gestora agitada, precisa e impaciente. Ataque as primeiras palavras e faça pausas rápidas como quem já está na próxima reunião.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | acelerada, imperativa | “Olho no relógio! Trouxe oito braços e nenhum minuto de prazo extra.” |
| `first_entry-02` | Primeira aparição | acelerada, imperativa | “Oito braços e um cronômetro, adivinhem qual eu vou vigiar.” |
| `first_entry-03` | Primeira aparição | acelerada, imperativa | “Primeira pauta: quero resposta dentro do prazo, e o prazo é agora!” |
| `second_entry-01` | Segunda aparição | apressada, ofendida | “Ainda aqui? A próxima entrega já tá atrasada.” |
| `second_entry-02` | Segunda aparição | apressada, ofendida | “Tô de volta, então tirem da agenda aquele tempo que vocês achavam que tinham.” |
| `second_entry-03` | Segunda aparição | apressada, ofendida | “Segunda chamada! O cronômetro já tá em cima da mesa.” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | desconfiada, seca | “Da outra vez ninguém entregou direito, então agora eu fico olhando.” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | desconfiada, seca | “Zero acertos na última entrega. Reunião curta, por favor, que eu tô sem paciência.” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | desconfiada, seca | “Voltei pra cobrar a revisão, porque da outra vez nenhuma resposta passou.” |
| `third_plus_entry-01` | Terceira aparição em diante | impaciente, sem respirar | “Outra reunião sobre prazo? Eu devia ter mandado um bilhete.” |
| `third_plus_entry-02` | Terceira aparição em diante | impaciente, sem respirar | “Vocês de novo! Já marquei esse encontro como recorrente na agenda.” |
| `third_plus_entry-03` | Terceira aparição em diante | impaciente, sem respirar | “Outra reunião, que ótimo, eu tava quase conseguindo respirar.” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | impaciente, esperança contida | “Da última vez um entregou certo. Alguém anotou como foi?” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | impaciente, esperança contida | “Só uma entrega passou da última vez, e quem fez vai passar o modelo pro grupo.” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | impaciente, esperança contida | “Um acerto na última visita... vamos ver se alguém leu a ata.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | falsa suspeita | “Todo mundo entregou certo da última vez? Quem mexeu no meu relógio?” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | falsa suspeita | “A turma toda acertou da última vez e eu ainda tô procurando a prorrogação escondida.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | falsa suspeita | “Acerto geral na última entrega, então hoje eu mesma confiro o relógio.” |
| `late_entry-01` | Retorno em reta final, como alternativa à entrada | curta, incisiva | “Último trecho e o meu calendário piscando em vermelho!” |
| `late_entry-02` | Retorno em reta final, como alternativa à entrada | curta, incisiva | “Último trecho! Quero o foco de quem acabou de ouvir ‘é pra hoje’.” |
| `late_entry-03` | Retorno em reta final, como alternativa à entrada | curta, incisiva | “Reta final, para de olhar pra minha agenda e anda!” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | perplexa, acelerada | “Recebi as respostas. Cadê a versão que funciona?” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | perplexa, acelerada | “Respostas recebidas, zero aprovadas. Quem revisou essa porcaria?” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | perplexa, acelerada | “Li os palpites inteiros e não achei um acerto sequer.” |
| `no_answers-01` | Ninguém respondeu até o fim | incrédula, rápida | “Meu relógio trabalhou sozinho nessa?” |
| `no_answers-02` | Ninguém respondeu até o fim | incrédula, rápida | “Nem uma resposta? Podiam pelo menos ter cancelado a reunião.” |
| `no_answers-03` | Ninguém respondeu até o fim | incrédula, rápida | “Cronômetro encerrado e a caixa de entrada nem abriu.” |
| `one_correct-01` | Só um acertou | surpresa, voz cortada | “Uma entrega certa! Quem foi que achou tempo?” |
| `one_correct-02` | Só um acertou | surpresa, voz cortada | “Passou uma! Alguém aqui revisou o trabalho, que milagre.” |
| `one_correct-03` | Só um acertou | surpresa, voz cortada | “Um acerto, olha só, o prazo serviu pra alguém.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | contrariada, sem fôlego | “Todo mundo entregou? Pronto, agora a atrasada sou eu.” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | contrariada, sem fôlego | “A equipe toda acertou, e eu vou dar bronca em quem agora?” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | contrariada, sem fôlego | “Entrega certa de todo mundo? Lá se vai a minha reunião de revisão.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | apressada, satisfeita | “Parte da equipe passou, o resto ganhou outra reunião.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | apressada, satisfeita | “Algumas entregas passaram. Quem errou, gabarito na tela, agora!” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | apressada, satisfeita | “Já sei quem vai ficar pra reunião de revisão, e não foi quem acertou.” |
| `special-01` | Bônus de velocidade efetivamente concedido nesta rodada. | aprovação relutante | “Essa entrega chegou quente, nem deu tempo de cobrar.” |
| `special-02` | Bônus de velocidade efetivamente concedido nesta rodada. | aprovação relutante | “Certa e rápida? Tem bônus nessa entrega, vai.” |
| `special-03` | Bônus de velocidade efetivamente concedido nesta rodada. | aprovação relutante | “Saiu bônus de velocidade! Até eu respeitei esse prazo.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | abrupta, acelerada | “Fecha a planilha, próximo assunto!” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | abrupta, acelerada | “Encerrado. Quem tiver outra pauta manda por e-mail.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | abrupta, acelerada | “Fecha o cronômetro, que eu tenho mais sete braços pra ocupar.” |

### Hidra do Wi-Fi Caído

**Voz Gemini** `Puck` · `wifi_hydra`

Sarcasmo seco de suporte técnico. Termine a frase como se fosse encerrar um chamado sem resolver o problema.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | sarcasmo de atendente | “Olá, suporte falando. Sua tela funcionava antes de eu chegar, né?” |
| `first_entry-02` | Primeira aparição | sarcasmo de atendente | “Suporte na linha. O erro começou antes ou depois de mim?” |
| `first_entry-03` | Primeira aparição | sarcasmo de atendente | “Aqui é a Hidra, e se aparecer uma mancha na tela a gente já tem protocolo pra isso.” |
| `second_entry-01` | Segunda aparição | casual, zombeteira | “Oi de novo! Seu chamado voltou sozinho pra minha fila.” |
| `second_entry-02` | Segunda aparição | casual, zombeteira | “Seu chamado reabriu e o sistema jogou pra mim, que sorte a sua.” |
| `second_entry-03` | Segunda aparição | casual, zombeteira | “Sou eu de novo, pode pular a parte de descrever o problema.” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | falsa solidariedade | “Vi o histórico, e da última vez a conexão com o gabarito caiu geral.” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | falsa solidariedade | “Na última visita todos os palpites falharam na autenticação.” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | falsa solidariedade | “Histórico aberto aqui. Da outra vez, conexão com a resposta certa: zero.” |
| `third_plus_entry-01` | Terceira aparição em diante | cansada, irônica | “Vou marcar vocês como problema recorrente.” |
| `third_plus_entry-02` | Terceira aparição em diante | cansada, irônica | “Já decorei o número do chamado de vocês.” |
| `third_plus_entry-03` | Terceira aparição em diante | cansada, irônica | “Vou fixar esse auditório na minha lista, dá menos trabalho.” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | impressionada, seca | “Só um conectou no gabarito na rodada passada, um milagre técnico.” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | impressionada, seca | “Só um acertou da outra vez e eu quase dei parabéns pro roteador.” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | impressionada, seca | “O registro anterior tem um acerto. Tô esperando o segundo log até agora.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | incomodada, irônica | “Da última vez todo mundo passou, claramente defeito de fabricação.” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | incomodada, irônica | “Todo mundo acertou da última vez? Abri um chamado só por isso.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | incomodada, irônica | “O relatório anterior diz acerto geral, e a chefia achou improvável.” |
| `defense_warning-01` | Entrada alternativa quando o poder pode ser evitado com proteção | irônica, reservada | “Sem proteção? Se a tela der pane, foi manutenção programada.” |
| `defense_warning-02` | Entrada alternativa quando o poder pode ser evitado com proteção | irônica, reservada | “Tem proteção? Ótimo. O resto talvez precise limpar a tela.” |
| `defense_warning-03` | Entrada alternativa quando o poder pode ser evitado com proteção | irônica, reservada | “Se a tinta aparecer na tela, olha bem antes de clicar.” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | falsa formalidade | “Recebi os palpites e a parte do acerto deu erro.” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | falsa formalidade | “O gabarito respondeu aos palpites com erro de correspondência.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | falsa formalidade | “Vocês mandaram respostas, e nenhuma passou no teste do suporte.” |
| `no_answers-01` | Ninguém respondeu até o fim | satisfeita, quase sussurrando | “Nenhuma resposta? A conexão com vocês tá ótima, hein.” |
| `no_answers-02` | Ninguém respondeu até o fim | satisfeita, quase sussurrando | “Ainda tô esperando o primeiro pacote. Alguém aí clicou?” |
| `no_answers-03` | Ninguém respondeu até o fim | satisfeita, quase sussurrando | “Zero respostas entregues, nem o meu modem faz tanto silêncio.” |
| `one_correct-01` | Só um acertou | espanto fingido | “Um de vocês conectou? Vou abrir chamado pra investigar.” |
| `one_correct-02` | Só um acertou | espanto fingido | “Um acerto no sistema, vou fingir que foi manutenção bem-sucedida.” |
| `one_correct-03` | Só um acertou | espanto fingido | “Uma resposta passou. Talvez eu feche um chamado hoje, quem sabe.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | ofendida, confusa | “Acertaram todos? Quem deixou o técnico entrar?” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | ofendida, confusa | “Tudo certo em todas as telas? Alguém mexeu no meu painel.” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | ofendida, confusa | “Acerto geral, vou encaminhar pro setor de anomalias.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | profissional, maliciosa | “Uns atualizaram, o resto ainda tá carregando.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | profissional, maliciosa | “Uma parte conectou no gabarito e a outra ficou na musiquinha de espera.” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | profissional, maliciosa | “Teve acerto em algumas telas. Nas outras, confiram o resultado e reiniciem a esperança.” |
| `special-01` | Pelo menos um jogador limpou a tinta dentro do tempo. | irritada, seca | “Limpou a tinta? Isso não tava no manual do suporte.” |
| `special-02` | Pelo menos um jogador limpou a tinta dentro do tempo. | irritada, seca | “Já tiraram a tinta da tela? Eu mal abri o chamado!” |
| `special-03` | Pelo menos um jogador limpou a tinta dentro do tempo. | irritada, seca | “Limpeza dentro do prazo detectada, vou ter que atualizar o manual.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | falsa cortesia | “Chamado encerrado, e se voltar a funcionar me avisa.” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | falsa cortesia | “Vou desligar por aqui, o chamado já tem carimbo.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | falsa cortesia | “Fim do atendimento. ‘Volte sempre’, diz o protocolo.” |

### Yeti da Fatura Congelada

**Voz Gemini** `Algenib` · `yeti_freeze`

Grave, lento, de humor seco. Use poucas palavras e uma única pausa curta. O Yeti se diverte sem erguer a voz.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | lento, grave | “Cheguei. Quem tá sem proteção pode dar adeus aos dedinhos quentes.” |
| `first_entry-02` | Primeira aparição | lento, grave | “Oi. Quem tá sem proteção vai sentir o frio, e eu avisei.” |
| `first_entry-03` | Primeira aparição | lento, grave | “Cheguei com o frio, mas quem se protegeu pode respirar.” |
| `second_entry-01` | Segunda aparição | grave, satisfeito | “Voltei, e deixei a porta da geladeira aberta.” |
| `second_entry-02` | Segunda aparição | grave, satisfeito | “A cadeira de vocês ainda tá gelada, né?” |
| `second_entry-03` | Segunda aparição | grave, satisfeito | “De novo eu. Trouxe o mesmo frio.” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | poucas palavras, debochado | “Ninguém acertou da outra vez... bem fresquinho.” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | poucas palavras, debochado | “Da outra vez, zero acertos. Que inverno tranquilo.” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | poucas palavras, debochado | “Zero acertos na outra visita, eu lembro pelo silêncio.” |
| `third_plus_entry-01` | Terceira aparição em diante | lento, íntimo | “Ué. Já posso deixar meu casaco aqui, né?” |
| `third_plus_entry-02` | Terceira aparição em diante | lento, íntimo | “De novo? Já guardei um canto pra minha neve.” |
| `third_plus_entry-03` | Terceira aparição em diante | lento, íntimo | “Bati na porta por hábito, já conheço a casa.” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | grave, curioso | “Um dedo esquentou da última vez... quero ver hoje.” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | grave, curioso | “Só um acertou da última vez, e eu achei quente demais.” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | grave, curioso | “Teve um acerto na outra visita. Deixou marca na neve.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | lento, malicioso | “Todo mundo acertou da última vez, então trouxe um inverno novo.” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | lento, malicioso | “Acertaram todos da última vez e o meu gelo ficou fino.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | lento, malicioso | “Da outra vez todo mundo acertou. Hoje eu vim de casaco mais grosso.” |
| `defense_warning-01` | Entrada alternativa quando o poder pode ser evitado com proteção | grave, aviso direto | “Se o gelo pegar, quebrem antes de responder.” |
| `defense_warning-02` | Entrada alternativa quando o poder pode ser evitado com proteção | grave, aviso direto | “Congelou? Quebra o gelo e aí responde.” |
| `defense_warning-03` | Entrada alternativa quando o poder pode ser evitado com proteção | grave, aviso direto | “Olho nos botões, que se o gelo pegar tem que quebrar antes de marcar.” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | lento, satisfeito | “Os palpites chegaram e o gabarito ficou lá no fundo.” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | lento, satisfeito | “Palpites frios... acerto mesmo, nenhum.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | lento, satisfeito | “Olhei no gabarito. Nenhuma pegada.” |
| `no_answers-01` | Ninguém respondeu até o fim | grave, quieto | “Nenhuma resposta? Até o vento fez mais barulho.” |
| `no_answers-02` | Ninguém respondeu até o fim | grave, quieto | “O tempo acabou sem ninguém fazer barulho.” |
| `no_answers-03` | Ninguém respondeu até o fim | grave, quieto | “Nem uma resposta, deu pra ouvir a neve cair.” |
| `one_correct-01` | Só um acertou | surpresa seca | “Um acertou. De onde veio esse calor?” |
| `one_correct-02` | Só um acertou | surpresa seca | “Um acerto... alguém veio de luva.” |
| `one_correct-03` | Só um acertou | surpresa seca | “Uma resposta certa passou pelo frio.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | incrédulo, grave | “Todo mundo acertou? Tem sol dentro do estúdio?” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | incrédulo, grave | “Todo mundo acertou e alguma coisa derreteu aqui.” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | incrédulo, grave | “Acerto geral. Vou abrir uma janela.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | bem-humorado, baixo | “Uns descongelaram. Outros viraram enfeite de inverno.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | bem-humorado, baixo | “Uma parte chegou quente, a outra ficou na neve.” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | bem-humorado, baixo | “Teve gente que achou o gabarito, e o resto fez trilha no frio.” |
| `special-01` | Pelo menos um jogador quebrou o gelo e acertou. | orgulho relutante | “Quebrou o gelo e acertou? Tá contratado pra abrir minha geladeira.” |
| `special-02` | Pelo menos um jogador quebrou o gelo e acertou. | orgulho relutante | “Quebrou o gelo e ainda acertou. Tem braço.” |
| `special-03` | Pelo menos um jogador quebrou o gelo e acertou. | orgulho relutante | “Saiu certo depois do gelo, boa mão.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | lento, seco | “Tô indo, o frio conhece o caminho.” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | lento, seco | “Fechem a porta quando eu sair, por causa do vento.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | lento, seco | “Vou buscar mais neve lá fora. Até.” |

### Leão do Imposto de Renda

**Voz Gemini** `Charon` · `tax_lion`

Dicção formal, fria e burocrática. Trate absurdos do auditório como despachos administrativos de rotina.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | solene, implacável | “Boa noite, sou da fiscalização. A liderança de vocês está em análise.” |
| `first_entry-02` | Primeira aparição | solene, implacável | “Fiscalização em curso, e o primeiro lugar será examinado com prioridade.” |
| `first_entry-03` | Primeira aparição | solene, implacável | “Abram o placar, por gentileza. Vim conferir a primeira linha.” |
| `second_entry-01` | Segunda aparição | cortês, gelado | “Retornei para uma visita de rotina, com a mesma falta de aviso da anterior.” |
| `second_entry-02` | Segunda aparição | cortês, gelado | “Nova vistoria, senhores. Podem usar a mesma fila.” |
| `second_entry-03` | Segunda aparição | cortês, gelado | “Segunda visita. Registrem a hora da minha chegada, por favor.” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | frio, satisfeito | “A última vistoria registrou zero acertos e seguimos monitorando.” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | frio, satisfeito | “Zero acertos na inspeção anterior. O relatório foi breve.” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | frio, satisfeito | “Na última vistoria nenhum palpite conferiu, de modo que reabro o processo.” |
| `third_plus_entry-01` | Terceira aparição em diante | formal, familiar | “O contribuinte já conhece o caminho até o balcão.” |
| `third_plus_entry-02` | Terceira aparição em diante | formal, familiar | “Já conhecem o guichê, então mantenham o protocolo à mão.” |
| `third_plus_entry-03` | Terceira aparição em diante | formal, familiar | “Nova fiscalização. O arquivo de vocês nem chegou a sair da minha mesa.” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | frio, curioso | “Uma resposta passou na última vistoria, amostra ainda pequena.” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | frio, curioso | “Um acerto foi deferido na visita anterior, e eu guardei o comprovante.” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | frio, curioso | “Só uma resposta conferiu da última vez? Solicitei cópia autenticada.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | desconfiado, formal | “Da última vez todo mundo passou, procedimento bastante incomum.” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | desconfiado, formal | “A última inspeção terminou com acerto geral. Solicitei contraprova.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | desconfiado, formal | “Todos passaram na vistoria anterior e eu precisei consultar o regulamento duas vezes.” |
| `late_entry-01` | Retorno em reta final, como alternativa à entrada | autoridade baixa | “Reta final. Solicito que o líder permaneça à disposição.” |
| `late_entry-02` | Retorno em reta final, como alternativa à entrada | autoridade baixa | “Na reta final, o primeiro lugar permanece sob análise.” |
| `late_entry-03` | Retorno em reta final, como alternativa à entrada | autoridade baixa | “Últimas rodadas, e o contribuinte na liderança pode aguardar no balcão.” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | burocrático, seco | “Palpites protocolados e acertos indeferidos integralmente.” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | burocrático, seco | “Nenhuma das respostas recebidas satisfez os critérios do gabarito.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | burocrático, seco | “Palpites examinados. Total de acertos: zero.” |
| `no_answers-01` | Ninguém respondeu até o fim | reprovação sem ênfase | “Registro ausência de declaração, já que ninguém entregou resposta.” |
| `no_answers-02` | Ninguém respondeu até o fim | reprovação sem ênfase | “Nenhuma declaração recebida dentro do prazo.” |
| `no_answers-03` | Ninguém respondeu até o fim | reprovação sem ênfase | “O guichê ficou aberto e ninguém protocolou resposta.” |
| `one_correct-01` | Só um acertou | sério, surpreso | “Um único acerto deferido. O setor está em choque.” |
| `one_correct-02` | Só um acertou | sério, surpreso | “Consta nos autos um acerto. Providenciem o carimbo.” |
| `one_correct-03` | Só um acertou | sério, surpreso | “Uma resposta regular, e o restante exige revisão.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | espanto frio | “Todos em conformidade? Terei de preencher outro formulário.” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | espanto frio | “Todas as respostas conferem. Arquivem como ocorrência rara.” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | espanto frio | “Acerto integral, dispenso a retificação nesta rodada.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | fiscal, impassível | “Parte das respostas passou e as demais seguem arquivadas.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | fiscal, impassível | “Há respostas regulares e pendentes, e o extrato aponta quais.” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | fiscal, impassível | “Uma parte passou na vistoria. O resto ficou retido no gabarito.” |
| `special-01` | Restituição do Leão efetivamente distribuída aos outros acertadores. | solene, curto | “Restituição creditada, quem recebeu pode conferir o extrato.” |
| `special-02` | Restituição do Leão efetivamente distribuída aos outros acertadores. | solene, curto | “A restituição foi distribuída e os beneficiários já podem checar o saldo.” |
| `special-03` | Restituição do Leão efetivamente distribuída aos outros acertadores. | solene, curto | “Crédito efetuado aos acertadores contemplados. Confiram o lançamento.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | formal, conclusivo | “Encerro a diligência. Guardem o protocolo.” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | formal, conclusivo | “Vistoria concluída, a via de vocês fica no balcão.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | formal, conclusivo | “A fiscalização se retira. Preservem os comprovantes por cinco anos.” |

### Coringa do Baralho

**Voz Gemini** `Puck` · `chaos_joker`

Palhaço teatral, ágil e imprevisível. Faça uma inflexão brusca na punchline. Use risada curta só onde acrescentar algo.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | teatral, jubiloso | “Acertou? Ganha mimo! Embrulhei com carta demais, mas quem liga?” |
| `first_entry-02` | Primeira aparição | teatral, jubiloso | “Abram espaço na mão, que o presente veio com o baralho inteiro!” |
| `first_entry-03` | Primeira aparição | teatral, jubiloso | “Olha o embrulho! Quem acertar vai sair com carta pingando da manga.” |
| `second_entry-01` | Segunda aparição | malandro, salto de voz | “Surpresa! Quem achou que era despedida merece um prêmio.” |
| `second_entry-02` | Segunda aparição | malandro, salto de voz | “Achei que tinha esquecido alguma coisa aqui... era eu!” |
| `second_entry-03` | Segunda aparição | malandro, salto de voz | “Olha quem voltou! Ensaiem de novo aquela cara de surpresa.” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | riso agudo, corte seco | “Zero acertos da última vez, uma distribuição impecável de nada!” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | riso agudo, corte seco | “Da última vez deu zero, e eu até fiz um lacinho pro zero!” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | riso agudo, corte seco | “Ninguém acertou na outra visita, então guardei todos os embrulhos pra hoje.” |
| `third_plus_entry-01` | Terceira aparição em diante | cumplicidade, riso curto | “Já conhece a minha cara? Ótimo. Meus truques, ainda não.” |
| `third_plus_entry-02` | Terceira aparição em diante | cumplicidade, riso curto | “Vim de novo! Uma hora vocês aprendem a desconfiar do laço.” |
| `third_plus_entry-03` | Terceira aparição em diante | cumplicidade, riso curto | “Já posso entrar pela porta do camarim? Minhas cartas têm lugar reservado.” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | teatral, ciúme fingido | “Um acertou da última vez e nem me chamou pra festa!” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | teatral, ciúme fingido | “Só um acertou na última festa. Guardou o segredo dentro do bolo, foi?” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | teatral, ciúme fingido | “Da outra vez uma pessoa só levou o acerto e mandou o confete embora cedo.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | sorriso travado | “Todo mundo acertou da última vez, então vim buscar meu confete de volta.” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | sorriso travado | “Acerto geral da última vez, e eu ainda tô achando papel picado no bolso.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | sorriso travado | “Todo mundo acertou na última visita! Tive que inventar outro truque no corredor.” |
| `late_entry-01` | Retorno em reta final, como alternativa à entrada | brincalhão, urgência | “Reta final! Guardem esse nervoso, que eu coleciono.” |
| `late_entry-02` | Retorno em reta final, como alternativa à entrada | brincalhão, urgência | “Reta final, e quem guardou a melhor carta pode começar a suar!” |
| `late_entry-03` | Retorno em reta final, como alternativa à entrada | brincalhão, urgência | “Olha o troféu brilhando! Até meu baralho parou pra espiar.” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | cômico, vitorioso | “Chegou palpite pra caramba e o presente ficou fechado!” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | cômico, vitorioso | “Vocês mandaram os palpites, mas o gabarito ficou fora da festa.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | cômico, vitorioso | “Quantos palpites e zero acertos! Belo truque de desaparecimento.” |
| `no_answers-01` | Ninguém respondeu até o fim | sussurro teatral | “Puxa, que silêncio! Até minha carta em branco falou mais.” |
| `no_answers-02` | Ninguém respondeu até o fim | sussurro teatral | “Nenhum palpite? Deu pra ouvir o confete cair.” |
| `no_answers-03` | Ninguém respondeu até o fim | sussurro teatral | “O relógio parou e ninguém respondeu. A surpresa era essa?” |
| `one_correct-01` | Só um acertou | ofendido, brincalhão | “Um acerto! Quem deixou ler o verso da piada?” |
| `one_correct-02` | Só um acertou | ofendido, brincalhão | “Um acerto? Quem foi que espiou por baixo do chapéu?” |
| `one_correct-03` | Só um acertou | ofendido, brincalhão | “Achei um acerto no meio do baralho, já tava quase dobrando a ponta.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | falsa indignação | “Todo mundo acertou? Assim vocês esgotam meus brindes!” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | falsa indignação | “Acerto geral? Quem convidou a turma dos espertinhos?” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | falsa indignação | “Todo mundo acertou! Alguém me ajuda a pegar mais confete no depósito?” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | travesso, sincopado | “Uns ganharam brinde, outros ganharam papel de embrulho. Adoro festa!” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | travesso, sincopado | “Uma parte acerta, a outra confere o papel... agora sim parece festa!” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | travesso, sincopado | “Teve quem acertou e quem quase pediu pra ver o truque de novo.” |
| `special-01` | Pelo menos um acertador recebeu a compensação por mão cheia. | teatral, explosão curta | “Mão cheia? Então vai de pontos, rá! Brinde sem embalagem.” |
| `special-02` | Pelo menos um acertador recebeu a compensação por mão cheia. | teatral, explosão curta | “A mão tava cheia? Os pontos entraram sem precisar empurrar carta.” |
| `special-03` | Pelo menos um acertador recebeu a compensação por mão cheia. | teatral, explosão curta | “Essa mão já tava lotada, então deixei o brinde cair direto no placar.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | sorriso largo, curto | “Vou ali e volto quando vocês menos esperarem!” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | sorriso largo, curto | “Hora de recolher o baralho, e o confete fica de lembrança.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | sorriso largo, curto | “Saio pela esquerda! Se cair uma carta, finjam surpresa.” |

### Juiz do Cronômetro

**Voz Gemini** `Orus` · `sudden_judge`

Autoritário e seco. Articule como quem dita uma sentença. Faça pausas limpas e deixe o martelo para o efeito sonoro.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | solene, seco | “Ordem no estúdio! Se mais de um acertar, o relógio decide a maior fatia.” |
| `first_entry-02` | Primeira aparição | solene, seco | “Sessão aberta. Havendo mais de um acerto, a resposta certa mais rápida leva a maior parte.” |
| `first_entry-03` | Primeira aparição | solene, seco | “Com vários acertos, quem pesa na divisão é o tempo. Ordem!” |
| `second_entry-01` | Segunda aparição | curto, severo | “Reabro a sessão, e o relógio continua prestando depoimento.” |
| `second_entry-02` | Segunda aparição | curto, severo | “A sessão prossegue. Cronômetro à vista, por favor.” |
| `second_entry-03` | Segunda aparição | curto, severo | “Segunda sessão. Chamo o relógio de volta aos autos.” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | seco, irônico | “Zero acertos na sessão anterior. A ata foi bem curta.” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | seco, irônico | “Na sessão anterior nenhuma resposta coincidiu com o gabarito, e isso consta em ata.” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | seco, irônico | “O último registro aponta zero acertos, e a audiência de hoje começa agora.” |
| `third_plus_entry-01` | Terceira aparição em diante | gravidade contida | “Os presentes já conhecem o rito. Está aberta a sessão.” |
| `third_plus_entry-02` | Terceira aparição em diante | gravidade contida | “Retomem seus lugares, o procedimento é o de sempre.” |
| `third_plus_entry-03` | Terceira aparição em diante | gravidade contida | “Sessão reinstalada, e a ordem dos trabalhos todos já conhecem.” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | solene, desconfiado | “Só um apresentou resposta válida na sessão anterior. Prossigam.” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | solene, desconfiado | “A ata da última sessão identificou um acerto, apenas um.” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | solene, desconfiado | “Uma resposta certa no encontro anterior, registro conferido.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | surpresa contida | “Da última vez houve unanimidade, e o meu martelo ainda está indignado.” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | surpresa contida | “Acerto geral na última sessão. A unanimidade consta nos autos.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | surpresa contida | “Todos acertaram na sessão anterior, então examinarei a rodada de hoje com rigor.” |
| `late_entry-01` | Retorno em reta final, como alternativa à entrada | grave, tenso | “Reta final, mãos à vista e olho no relógio.” |
| `late_entry-02` | Retorno em reta final, como alternativa à entrada | grave, tenso | “No último trecho, o relógio fica em evidência.” |
| `late_entry-03` | Retorno em reta final, como alternativa à entrada | grave, tenso | “Reta final! Daqui em diante, atenção total ao cronômetro.” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | sentença seca | “Palpites em plenário, e nenhum resistiu ao gabarito.” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | sentença seca | “Respostas examinadas. O gabarito rejeitou todas.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | sentença seca | “Houve manifestações, mas nenhuma chegou à resposta correta.” |
| `no_answers-01` | Ninguém respondeu até o fim | impaciente, sem elevar a voz | “O prazo correu sem uma resposta protocolada.” |
| `no_answers-02` | Ninguém respondeu até o fim | impaciente, sem elevar a voz | “O prazo venceu com os autos vazios.” |
| `no_answers-03` | Ninguém respondeu até o fim | impaciente, sem elevar a voz | “Não houve resposta dentro do prazo. Lavre-se a ata.” |
| `one_correct-01` | Só um acertou | seco, respeito contido | “Um acerto, registre-se, sem necessidade de recurso.” |
| `one_correct-02` | Só um acertou | seco, respeito contido | “O gabarito confirma um acerto. Registre-se.” |
| `one_correct-03` | Só um acertou | seco, respeito contido | “Reconheço um acerto, podem anotar.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | contrariado, seco | “Todos acertaram? Agora eu quero ouvir o relógio.” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | contrariado, seco | “Todos acertaram, resta examinar os tempos.” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | contrariado, seco | “Acerto unânime. Chamem o cronômetro.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | magistral, curto | “Houve acertos e erros, e o cronômetro resolve a divisão.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | magistral, curto | “Há acertos e há erros. Anotem os tempos de quem acertou.” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | magistral, curto | “O gabarito separou as respostas, e agora o relógio decide a fatia de cada acerto.” |
| `special-01` | O pote foi dividido por velocidade entre dois ou mais acertadores. | autoridade, golpe seco | “A maior fatia vai à resposta certa mais rápida.” |
| `special-02` | O pote foi dividido por velocidade entre dois ou mais acertadores. | autoridade, golpe seco | “Divisão por tempo confirmada, com a maior parte para o acerto mais rápido.” |
| `special-03` | O pote foi dividido por velocidade entre dois ou mais acertadores. | autoridade, golpe seco | “O cronômetro decidiu: quem acertou primeiro recebeu a maior fatia.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | solene, definitivo | “Sessão encerrada, podem baixar os ombros.” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | solene, definitivo | “Encerro a sessão. Está lavrado.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | solene, definitivo | “A audiência acabou e vocês podem voltar ao jogo.” |

### Magnata do Cassino

**Voz Gemini** `Umbriel` · `casino_tycoon`

Cortês, malandro, confiante. Alongue ligeiramente o começo e solte o deboche no fim. Tudo se refere a pontos e cartas do jogo.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | aveludado, altivo | “Minha mesa abriu, meus caros. Quem acerta ganha extra, e quem erra é bom conferir a mão.” |
| `first_entry-02` | Primeira aparição | aveludado, altivo | “Sentem-se. A mesa paga pontos extras a quem acerta, e quem errar confere as cartas.” |
| `first_entry-03` | Primeira aparição | aveludado, altivo | “Façam-se em casa! Acerto traz bônus, e erro pode deixar a mão mais levinha.” |
| `second_entry-01` | Segunda aparição | cordial, debochado | “Que bom ver vocês, a mesa guardou seus lugares.” |
| `second_entry-02` | Segunda aparição | cordial, debochado | “De volta à minha mesa? Já conhecem o assento.” |
| `second_entry-03` | Segunda aparição | cordial, debochado | “A casa reabriu só pra vocês. Cheguem mais perto.” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | sorriso discreto | “Na última visita o gabarito limpou a mesa.” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | sorriso discreto | “Ninguém acertou na última visita, e o saldo da casa virou assunto no balcão.” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | sorriso discreto | “Zero acertos no primeiro encontro, nem precisei chamar o contador.” |
| `third_plus_entry-01` | Terceira aparição em diante | baixo, confiante | “Já pegou seu lugar de sempre? A pergunta mudou.” |
| `third_plus_entry-02` | Terceira aparição em diante | baixo, confiante | “Bem-vindos outra vez, a mesa continua no mesmo lugar.” |
| `third_plus_entry-03` | Terceira aparição em diante | baixo, confiante | “Se já sabem onde sentar, podemos pular as apresentações.” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | admirado, malandro | “Uma pessoa acertou da última vez, e a casa anotou.” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | admirado, malandro | “Só um acertou da última vez. A casa tem boa memória.” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | admirado, malandro | “Um acerto na última mão, e o garçom até anotou no guardanapo.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | contido, vaidade ferida | “A turma toda acertou da última vez e o contador reclama até hoje.” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | contido, vaidade ferida | “A mesa inteira acertou na última visita. Fizemos hora extra no caixa.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | contido, vaidade ferida | “Vocês acertaram todos da outra vez, e o contador pediu folga.” |
| `late_entry-01` | Retorno em reta final, como alternativa à entrada | elegante, tenso | “Reta final, meus caros, e o placar tá de olho.” |
| `late_entry-02` | Retorno em reta final, como alternativa à entrada | elegante, tenso | “Na reta final todo mundo conhece o peso de um ponto.” |
| `late_entry-03` | Retorno em reta final, como alternativa à entrada | elegante, tenso | “Último trecho, meus caros. O troféu já tá no salão.” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | gentil, vitorioso | “A mesa ouviu muitos palpites e nenhum deu sorte.” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | gentil, vitorioso | “Conferi os palpites. Acertos, nenhum.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | gentil, vitorioso | “Teve palpite de sobra e o gabarito saiu com o bolso cheio.” |
| `no_answers-01` | Ninguém respondeu até o fim | confuso, disfarçando | “Ninguém respondeu? Assim a mesa fica sem assunto.” |
| `no_answers-02` | Ninguém respondeu até o fim | confuso, disfarçando | “O tempo passou e ninguém respondeu, até o salão ficou quieto.” |
| `no_answers-03` | Ninguém respondeu até o fim | confuso, disfarçando | “A mesa ficou aberta esse tempo todo e ninguém deu um palpite.” |
| `one_correct-01` | Só um acertou | elogio econômico | “Uma pessoa acertou, e a casa até aplaude, discretamente.” |
| `one_correct-02` | Só um acertou | elogio econômico | “Só um acertou. Discreto, como a casa prefere.” |
| `one_correct-03` | Só um acertou | elogio econômico | “Houve um acerto, e a mesa reconhece quando alguém manda bem.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | incrédulo, elegante | “Todo mundo acertou? Tragam minha calculadora mais cara.” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | incrédulo, elegante | “A mesa toda acertou, e hoje o contador janta tarde.” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | incrédulo, elegante | “Todo mundo achou a resposta? Pelo visto a casa brinda junto.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | debochado, cortês | “Alguns brindam, e os outros preferem conferir as cartas.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | debochado, cortês | “Parte da mesa acertou. O restante já tá olhando a própria mão.” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | debochado, cortês | “Uns acertaram, e aos demais fica a gentileza da casa.” |
| `special-01` | Pelo menos uma carta normal foi realmente descartada pelo poder do Magnata. | malandro, em voz baixa | “Uma carta a menos na mão... a mesa agradece a lembrança.” |
| `special-02` | Pelo menos uma carta normal foi realmente descartada pelo poder do Magnata. | malandro, em voz baixa | “Saiu carta da mão, e a mesa já recolheu.” |
| `special-03` | Pelo menos uma carta normal foi realmente descartada pelo poder do Magnata. | malandro, em voz baixa | “Uma carta ficou com a casa, podem conferir a mão.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | amável, definitivo | “Fechamos a mesa, levem o placar com vocês.” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | amável, definitivo | “Mesa encerrada. Obrigado pela companhia, meus caros.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | amável, definitivo | “A casa fecha por agora, mas o placar vai com vocês.” |

### Coruja Roxa

**Voz Gemini** `Aoede` · `purple_owl`

Professora doce e passivo-agressiva. Sorriso suave na cobrança e falsa surpresa quando a turma vai bem.

**Entrada e retorno**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `first_entry-01` | Primeira aparição | doce, ameaçadora | “Oi, turma! Guardem a conversa, que a próxima lição pode mudar de idioma.” |
| `first_entry-02` | Primeira aparição | doce, ameaçadora | “Oi, turma. Olhinhos abertos, porque hoje a lição pode vir em outra língua.” |
| `first_entry-03` | Primeira aparição | doce, ameaçadora | “Vamos à pergunta? Se a tela trocar de idioma, quero ver quem presta atenção.” |
| `second_entry-01` | Segunda aparição | meiga, cobradora | “Olha só, voltaram! Eu ainda tenho a lista de chamada.” |
| `second_entry-02` | Segunda aparição | meiga, cobradora | “Voltei com a chamada, e espero que lembrem onde sentaram.” |
| `second_entry-03` | Segunda aparição | meiga, cobradora | “Segunda aula, pessoal! Trouxeram o caderno dessa vez?” |
| `second_after_zero-01` | Segunda aparição após zero acertos na visita anterior | doce, falsa pena | “Ninguém acertou da última vez, então marquei revisão pra hoje.” |
| `second_after_zero-02` | Segunda aparição após zero acertos na visita anterior | doce, falsa pena | “Na outra aula ninguém acertou. Preparei uma revisãozinha.” |
| `second_after_zero-03` | Segunda aparição após zero acertos na visita anterior | doce, falsa pena | “Zero acertos na última visita, e eu guardei os exercícios de reforço.” |
| `third_plus_entry-01` | Terceira aparição em diante | doce, familiar | “Já sabem onde sentar. Agora eu quero ver fazer a lição.” |
| `third_plus_entry-02` | Terceira aparição em diante | doce, familiar | “Já sabem o caminho da sala, então abram o caderno na próxima página.” |
| `third_plus_entry-03` | Terceira aparição em diante | doce, familiar | “Olha só, a turma de sempre! Eu já decorei a chamada.” |
| `third_plus_after_solo-01` | Terceira ou posterior após um único acerto na visita anterior | doce, curiosa | “Da última vez só um acertou. Compartilhou o caderno ou guardou só pra si?” |
| `third_plus_after_solo-02` | Terceira ou posterior após um único acerto na visita anterior | doce, curiosa | “Só um acertou na última aula. Posso pedir que mostre como resolveu?” |
| `third_plus_after_solo-03` | Terceira ou posterior após um único acerto na visita anterior | doce, curiosa | “Um único acerto da outra vez, e eu achando que os colegas iam pedir a anotação.” |
| `third_plus_after_all-01` | Terceira ou posterior após todos acertarem na visita anterior | doce, rancor discreto | “Vi aquela nota perfeita na última aula e guardei uma lição novinha.” |
| `third_plus_after_all-02` | Terceira ou posterior após todos acertarem na visita anterior | doce, rancor discreto | “A turma toda acertou da última vez, então caprichei na lição de hoje.” |
| `third_plus_after_all-03` | Terceira ou posterior após todos acertarem na visita anterior | doce, rancor discreto | “Todo mundo passou na última aula. Foi até difícil escolher quem elogiar.” |
| `defense_warning-01` | Entrada alternativa quando o poder pode ser evitado com proteção | meiga, alerta | “Se a lição mudar de idioma, confiram a tela de vocês.” |
| `defense_warning-02` | Entrada alternativa quando o poder pode ser evitado com proteção | meiga, alerta | “Mudou o idioma no telão? Olhem também o enunciado no celular de vocês.” |
| `defense_warning-03` | Entrada alternativa quando o poder pode ser evitado com proteção | meiga, alerta | “Quem se protegeu confere o celular, que o idioma da lição pode variar.” |

**Resultado e saída**

| ID do take | Disparo | Humor e atuação | Fala para gravar |
| --- | --- | --- | --- |
| `zero_correct-01` | Houve respostas, mas ninguém acertou | falsa alegria | “Recebi as atividades. Sabem onde fica a recuperação, né?” |
| `zero_correct-02` | Houve respostas, mas ninguém acertou | falsa alegria | “Corrigi os palpites e nenhum passou, então vamos rever essa matéria.” |
| `zero_correct-03` | Houve respostas, mas ninguém acertou | falsa alegria | “As atividades chegaram e o gabarito ficou esperando um acerto.” |
| `no_answers-01` | Ninguém respondeu até o fim | doce, desapontada | “Ninguém entregou a lição? Faço a chamada de novo?” |
| `no_answers-02` | Ninguém respondeu até o fim | doce, desapontada | “Ninguém entregou? Eu deixei espaço pra resposta, turma.” |
| `no_answers-03` | Ninguém respondeu até o fim | doce, desapontada | “Nenhuma resposta no prazo, vou recolher a atividade em branco.” |
| `one_correct-01` | Só um acertou | elogio doce, surpresa | “Um acerto! Vou colar uma estrelinha nesse boletim.” |
| `one_correct-02` | Só um acertou | elogio doce, surpresa | “Só uma resposta certa, pode pôr a estrelinha no caderno.” |
| `one_correct-03` | Só um acertou | elogio doce, surpresa | “Um acerto, turma, e esse boletim vai ter um brilho a mais.” |
| `all_correct-01` | Todos acertaram, com dois ou mais participantes | doce, incredulidade | “Acertaram todos? Espera que eu vou conferir as anotações.” |
| `all_correct-02` | Todos acertaram, com dois ou mais participantes | doce, incredulidade | “Todo mundo acertou e hoje o carimbo vai trabalhar.” |
| `all_correct-03` | Todos acertaram, com dois ou mais participantes | doce, incredulidade | “Nota cheia pra sala inteira! Deixem eu buscar mais estrelinhas.” |
| `mixed-01` | Dois ou mais acertaram, mas nem todos | professora, doce | “Alguns passaram, e alguém vai precisar dividir o caderno.” |
| `mixed-02` | Dois ou mais acertaram, mas nem todos | professora, doce | “Uma parte passou. A outra pode anotar o gabarito pra próxima.” |
| `mixed-03` | Dois ou mais acertaram, mas nem todos | professora, doce | “Teve resposta certa e teve margem pra revisão. Sigam comigo.” |
| `special-01` | O telão exibiu a pergunta em língua estrangeira e houve acerto. A fala não presume qual idioma cada celular exibiu. | doce e surpresa | “A lição mudou de idioma e mesmo assim saiu acerto. Tô até orgulhosa.” |
| `special-02` | O telão exibiu a pergunta em língua estrangeira e houve acerto. A fala não presume qual idioma cada celular exibiu. | doce e surpresa | “A pergunta veio em outra língua e ainda acertaram? Gostei de ver.” |
| `special-03` | O telão exibiu a pergunta em língua estrangeira e houve acerto. A fala não presume qual idioma cada celular exibiu. | doce e surpresa | “O telão mudou de idioma e apareceu acerto, vou anotar esse progresso.” |
| `exit-01` | Despedida em pausa, quando sobrar tempo | cortesia ameaçadora | “Até a próxima lição. Eu lembro direitinho de quem faltar.” |
| `exit-02` | Despedida em pausa, quando sobrar tempo | cortesia ameaçadora | “Aula encerrada, guardem o caderno e levem a lição pra casa.” |
| `exit-03` | Despedida em pausa, quando sobrar tempo | cortesia ameaçadora | “Até a próxima, turma. A folha de chamada já tá separada.” |

## Referências do projeto

- [Narrador, plateia e idiomas](03-narrador-plateia-idiomas.md)
- [Casting Gemini dos chefões](gerar-chefoes-gemini.mjs)
- [Amostras Gemini do narrador](gerar-vozes-gemini.mjs)
- [Mecânicas dos nove chefões](../server/data/bosses.json)

