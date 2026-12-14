// Catálogo de falas fixas do Narrador (PT-BR) sincronizado com identidade-auditiva-projeto/06-roteiro-falas-quiz-do-caos.md
// Usado com voiceHost.playCue({ lang: 'pt', speaker: 'narrador', lineId, fallbackText })
export const NARRATOR_CUE_GROUPS = Object.freeze({
  welcome: [
    { id: 'welcome-01', text: 'Bem-vindos ao Quiz do Caos, queridos. Escolham um lugar e tentem não passar tanta vergonha hoje.' },
    { id: 'welcome-02', text: 'Peguem seus personagens. Eu ensaiei essa abertura no espelho e tô ótimo demais pra esperar.' },
    { id: 'welcome-03', text: 'A luz vermelha acendeu, então o palco já é meu. Quer dizer, bem-vindos ao Quiz do Caos.' },
    { id: 'welcome-04', text: 'Sentem nos seus banquinhos, meus anjos. Prometo que a humilhação vai ser bem rapidinha.' },
    { id: 'welcome-05', text: 'Escolham qualquer boneco aí, faz diferença nenhuma quando todo mundo aqui vai errar igual.' },
    { id: 'welcome-06', text: 'Hora de escolher quem vai sofrer no telão hoje. Já pegou o seu? Que pena.' }
  ],
  rematch: [
    { id: 'rematch-01', text: 'Voltaram, é? Adoro quando vocês pedem bis da própria derrota.' },
    { id: 'rematch-02', text: 'Mais uma partida? Pelo visto a surra anterior não foi suficiente.' },
    { id: 'rematch-03', text: 'Cortina aberta de novo. Escolham logo os personagens pra gente recomeçar.' }
  ],
  veto_open: [
    { id: 'veto_open-01', text: 'Vetem até dois temas. Vou fingir que a opinião de vocês vale alguma coisa, olha como eu sou bonzinho.' },
    { id: 'veto_open-02', text: 'Escolham dois assuntos pra jogar fora, já que estudar ninguém estudou mesmo.' },
    { id: 'veto_open-03', text: 'Dois vetos pra cada um. Cortem o que dá medo e não enrolem.' },
    { id: 'veto_open-04', text: 'Olha eu sendo generoso deixando vocês riscarem dois temas da minha pauta.' },
    { id: 'veto_open-05', text: 'Mandem dois temas pro lixo de uma vez que eu quero ver é gente errando.' },
    { id: 'veto_open-06', text: 'Qual matéria faz vocês suarem frio? Risca logo duas.' }
  ],
  first_round: [
    { id: 'first_round-01', text: 'Estamos no ar. Primeira rodada, peguem as cartas e tentem não me entediar.' },
    { id: 'first_round-02', text: 'Primeira rodada! Façam cara de quem sabe alguma coisa, a câmera gosta de teatro.' },
    { id: 'first_round-03', text: 'Abriu o jogo. Vamos ver quem joga sujo antes mesmo da primeira pergunta.' }
  ],
  round_early: [
    { id: 'round_early-01', text: 'Comecinho tranquilo ainda, né? Aproveitem enquanto vocês ainda são amigos.' },
    { id: 'round_early-02', text: 'Tá calmo demais aqui. Alguém taca uma carta no coleguinha pra dar graça.' },
    { id: 'round_early-03', text: 'Aquecendo ainda. Depois não vem reclamar que a sabotagem foi pesada.' },
    { id: 'round_early-04', text: 'Já tem gente olhando mais pras cartas do que pra mim. Que falta de consideração.' },
    { id: 'round_early-05', text: 'Começo de partida é bonito assim mesmo, todo mundo sorrindo antes da primeira facada.' },
    { id: 'round_early-06', text: 'Vão jogar certinho mesmo ou já tem alguém escondendo trapaça na mão?' }
  ],
  round_mid: [
    { id: 'round_mid-01', text: 'Metade do programa e o clima já azedou. Dá pra sentir o ranço daqui.' },
    { id: 'round_mid-02', text: 'Próximo tema na tela. Essa carta parada aí tá criando mofo pra quê?' },
    { id: 'round_mid-03', text: 'Meio do jogo! O líder já tá insuportável e o lanterna tá desesperado, ótimo.' },
    { id: 'round_mid-04', text: 'O placar tá ficando sério, pena que a cara de vocês continua uma piada.' },
    { id: 'round_mid-05', text: 'Vai esperar perder de vez pra usar essa carta, meu bem? Joga logo.' },
    { id: 'round_mid-06', text: 'Segue o jogo. Quero ver traição barata quando a pergunta apertar.' }
  ],
  round_late: [
    { id: 'round_late-01', text: 'Reta final, meus amores, agora cada ponto dói. Produção, cuida bem do troféu.' },
    { id: 'round_late-02', text: 'Chegamos na parte boa. Quem errar agora vai dormir pensando nisso.' },
    { id: 'round_late-03', text: 'O troféu tá logo ali. Basta uma cagada do líder pra virar tudo.' },
    { id: 'round_late-04', text: 'Reta final. Parem de olhar pro lado, confiram as cartas e boa sorte.' },
    { id: 'round_late-05', text: 'Guardou carta pro grande momento? Pois bem, é agora.' },
    { id: 'round_late-06', text: 'Últimas rodadas. Se for pra fazer merda, pelo menos façam rápido.' }
  ],
  match_point_many: [
    { id: 'match_point_many-01', text: 'Tem mais de um na meta! Agora sim vai ter dedo voando.' },
    { id: 'match_point_many-02', text: 'Vários na cara do troféu. Adoro quando a amizade acaba na última rodada.' },
    { id: 'match_point_many-03', text: 'Metade da sala empatada na meta! Segura o troféu aí, produção.' }
  ],
  zero_correct: [
    { id: 'zero_correct-01', text: 'Ninguém acertou porra nenhuma. Parabéns pela consistência, seus animais.' },
    { id: 'zero_correct-02', text: 'Zero acertos? Os senhores estão fazendo o seu apresentador muito feliz, muito obrigado.' },
    { id: 'zero_correct-03', text: 'Chutaram tudo errado com uma convicção linda.' },
    { id: 'zero_correct-04', text: 'A pergunta tava dada e mesmo assim erraram em grupo.' },
    { id: 'zero_correct-05', text: 'Nem um acerto. Abaixa a nota dessa turma, produção.' },
    { id: 'zero_correct-06', text: 'Quatro opções na tela e conseguiram errar todas as certas.' }
  ],
  no_answers: [
    { id: 'no_answers-01', text: 'Ninguém respondeu? Dormiram ou ficaram sem ar com o meu charme?' },
    { id: 'no_answers-02', text: 'Zero cliques. Travou o cérebro de todo mundo ao mesmo tempo?' },
    { id: 'no_answers-03', text: 'Acabou o tempo e ninguém apertou nada. Excelente participação.' }
  ],
  one_correct: [
    { id: 'one_correct-01', text: 'Um único acerto. Joga um confete solitário aí, produção.' },
    { id: 'one_correct-02', text: 'Aleluia, um cérebro funcionando nessa sala.' },
    { id: 'one_correct-03', text: 'Um acertou e o resto ficou com cara de tacho.' },
    { id: 'one_correct-04', text: 'Uma pessoa salvou a pátria no meio desse bando de anta.' },
    { id: 'one_correct-05', text: 'Por um triz não dava zero de novo. Pelo menos alguém leu.' },
    { id: 'one_correct-06', text: 'Um único sobrevivente no gabarito. Que vergonha pros outros.' }
  ],
  all_correct: [
    { id: 'all_correct-01', text: 'Todo mundo acertou? Que merda é essa, quem vazou a cola?' },
    { id: 'all_correct-02', text: 'Acerto geral. Parem de ir bem que estraga a minha graça.' },
    { id: 'all_correct-03', text: 'Todo mundo acertou junto? Tão colando no grupo, né?' },
    { id: 'all_correct-04', text: 'Acertaram todos. Calma que a próxima aperta.' },
    { id: 'all_correct-05', text: 'Gabarito completo? Sobe o nível dessas perguntas, produção.' },
    { id: 'all_correct-06', text: 'Parabéns pra sala inteira. Aproveitem enquanto tá fácil.' }
  ],
  mixed: [
    { id: 'mixed-01', text: 'Metade riu, metade se fodeu. Equilíbrio perfeito.' },
    { id: 'mixed-02', text: 'Uns comemoram, outros já tão inventando desculpa.' },
    { id: 'mixed-03', text: 'O palco rachou no meio. Adoro quem erra olhando feio pro lado.' }
  ],
  minigame_result: [
    { id: 'minigame_result-01', text: 'Resultado no telão. Que bagunça bonita de assistir.' },
    { id: 'minigame_result-02', text: 'Fechou o minigame. Olhem no telão quem se deu bem e quem se estrepou.' },
    { id: 'minigame_result-03', text: 'Acabou a prova. Confiram o estrago no placar.' }
  ],
  duel_draw: [
    { id: 'duel_draw-01', text: 'Empatou? Sério que não serviram nem pra se derrotar direito?' },
    { id: 'duel_draw-02', text: 'Deu empate no duelo. Que desperdício de disputa.' },
    { id: 'duel_draw-03', text: 'Empataram. Podem dividir o constrangimento pela metade.' }
  ],
  winner_intro: [
    { id: 'winner_intro-01', text: 'Solta esse confete, produção! O Quiz do Caos tem campeão.' },
    { id: 'winner_intro-02', text: 'Depois de tanta traição e chute torto, alguém sobreviveu pro troféu.' },
    { id: 'winner_intro-03', text: 'Chegamos ao pódio. Pena que o show principal ainda seja eu.' },
    { id: 'winner_intro-04', text: 'Chegamos ao fim. Vamos revelar logo quem levou.' },
    { id: 'winner_intro-05', text: 'Acende o pódio, produção. Hora do nome.' },
    { id: 'winner_intro-06', text: 'Acabaram as cartas, acabou a desculpa. Vamos entregar o troféu.' }
  ],
  merchant_open: [
    { id: 'merchant_open-01', text: 'O Mercador abriu. Comprem logo, e se pegarem fiado a cobrança vem com juros.' },
    { id: 'merchant_open-02', text: 'Banca aberta! Gastem esses pontos antes que o vizinho leve a melhor.' },
    { id: 'merchant_open-03', text: 'O Mercador chegou com estoque novo. Vai resistir ou vai se endividar, docinho?' },
    { id: 'merchant_open-04', text: 'Balcão aberto. Aqui você troca ponto por maldade.' },
    { id: 'merchant_open-05', text: 'Escolham logo as cartas que o Mercador não tem o dia todo.' },
    { id: 'merchant_open-06', text: 'Promoção imperdível: tudo caro e tudo sujo, do jeito que vocês gostam.' }
  ],
  duel_bet: [
    { id: 'duel_bet-01', text: 'Tem duelo no palco. Apostem os pontos pra ver dois desesperados se enfrentando.' },
    { id: 'duel_bet-02', text: 'Duelo armado. Quem tiver coragem bota ponto na mesa.' },
    { id: 'duel_bet-03', text: 'Dois no palco e o resto apostando. Adoro quando lucram com a desgraça alheia.' }
  ],
  group_bet: [
    { id: 'group_bet-01', text: 'Apostas abertas pro minigame! Quem autorizou essa baixaria? Fui eu, claro.' },
    { id: 'group_bet-02', text: 'Minigame coletivo na tela. Apostem antes que a sorte mude.' },
    { id: 'group_bet-03', text: 'Vai todo mundo pro minigame agora. Podem apostar seus pontos.' }
  ],
  suspense_intro: [
    { id: 'suspense_intro-01', text: 'Silêncio e escutem até o fim.' },
    { id: 'suspense_intro-02', text: 'Presta atenção nessa aqui.' },
    { id: 'suspense_intro-03', text: 'Ouçam tudo antes de sair clicando igual doido.' }
  ],
  robozao_intro: [
    { id: 'robozao_intro-01', text: 'Eu jamais gastaria meus tokens... cof, cof, minha voz lendo perguntas idiotas pra vocês. Vai, Robozão.' },
    { id: 'robozao_intro-02', text: 'EU ler as perguntas? Hahahahaha! Não me faça piadas. Solta o Robozão aí.' },
    { id: 'robozao_intro-03', text: 'Produção, solta o Robozão pra ler as perguntas.' },
    { id: 'robozao_intro-04', text: 'Meu cachê é caro demais pra ler enunciado. Robozão, faz o trabalho braçal aí pra mim.' },
    { id: 'robozao_intro-05', text: 'Eu tenho cara de teleprompter agora? Lê essa tranqueira aí, lata-velha.' }
  ],
  mg_odd_or_even: [
    { id: 'mg_odd_or_even-01', text: 'Ímpar ou Par no palco! Escolham o lado, joguem um número de zero a cinco e rezem pra soma ficar do lado de vocês.' },
    { id: 'mg_odd_or_even-02', text: 'Duelo de Ímpar ou Par! Escolhe um número no celular e torce pra matemática não te humilhar hoje.' }
  ],
  mg_tic_tac_toe: [
    { id: 'mg_tic_tac_toe-01', text: 'Jogo da Velha Turbo! Cinco segundos por jogada, fechou três em linha levou o duelo. Piscou, perdeu.' },
    { id: 'mg_tic_tac_toe-02', text: 'Tabuleiro na tela! Montem uma fileira de três antes que o relógio de cinco segundos jogue por vocês.' }
  ],
  mg_two_or_one: [
    { id: 'mg_two_or_one-01', text: 'É Dois ou Um! Todo mundo escolhe um ou dois dedos, e só leva o prêmio quem ficar sozinho no número diferente.' },
    { id: 'mg_two_or_one-02', text: 'Dois ou Um valendo! Escolham um ou dois no celular — se empatar com a manada, já era.' }
  ],
  mg_rps_md3: [
    { id: 'mg_rps-01', text: 'Pedra, Papel e Tesoura melhor de três! Quem vencer duas mãos primeiro leva a Carta Lendária pra casa.' },
    { id: 'mg_rps-02', text: 'Clássico no palco! Escolham pedra, papel ou tesoura e ganhem duas rodadas pra abocanhar a Lendária.' }
  ],
  mg_range_ball: [
    { id: 'mg_range_ball-01', text: 'Bola na Faixa! Chutem um número de um a cem — quem chegar mais perto do alvo secreto fatura a Lendária.' },
    { id: 'mg_range_ball-02', text: 'Mirem no escuro! Escolham de um a cem no celular e torçam pra colar no número secreto do estúdio.' }
  ],
  mg_blind_clock: [
    { id: 'mg_blind_clock-01', text: 'Relógio Cego! O cronômetro some da tela, contem o tempo na cabeça e apertem o botão no segundo exato.' },
    { id: 'mg_blind_clock-02', text: 'Silêncio total! Sem relógio na tela, contem mentalmente e travem o botão o mais perto possível do alvo.' }
  ],
  mg_lowest_unique: [
    { id: 'mg_lowest_unique-01', text: 'Menor Número Único! Escolham de um a dez — ganha quem acertar o menor número que ninguém mais repetiu.' },
    { id: 'mg_lowest_unique-02', text: 'Pensem diferente ou percam juntos! Escolham de um a dez; o menor número sem cópia leva a Lendária.' }
  ],
  mg_bomb_vaults: [
    { id: 'mg_bomb_vaults-01', text: 'Cofres da Bomba! Escolham um cofre pra abrir — um esconde a Carta Lendária e o resto é só fumaça.' },
    { id: 'mg_bomb_vaults-02', text: 'Hora de testar a sorte nos Cofres da Bomba! Cliquem no cofre certo e rezem pra não explodir na cara.' }
  ],
  teams_start: [
    { id: 'teams_start-01', text: 'Batalha de equipes no palco! Time A contra Time B — e lembrem que cada um tem um escudo de aliado pra salvar o colega.' },
    { id: 'teams_start-02', text: 'Hoje o caos é em dupla e trio! Escolham bem quem proteger, porque se um afundar, leva o time inteiro junto.' }
  ],
  ally_shield: [
    { id: 'ally_shield-01', text: 'Olha que bonito, jogou escudo pro colega de time! Quero ver se a amizade dura até o fim da rodada.' },
    { id: 'ally_shield-02', text: 'Escudo de aliado na mesa! Um salvando a pele do outro — fofo, quase me emocionei.' }
  ],
  final_open: [
    { id: 'final_open-01', text: 'Tudo ou Nada no palco! Dois finalistas, doze segundos, zero cartas. Quem acertar primeiro leva o troféu!' },
    { id: 'final_open-02', text: 'Empate na boca do gol! Apaguem as luzes, produção — doze segundos no relógio, sem carta e sem perdão!' }
  ],
  show_rivals: [
    { id: 'show_rivals-01', text: 'Isso aí já virou perseguição pessoal no palco! Produção, traz a pipoca que o clima azedou.' },
    { id: 'show_rivals-02', text: 'Que troca de carinho maravilhosa! Adoro quando a rivalidade sai do controle.' }
  ],
  show_comeback: [
    { id: 'show_comeback-01', text: 'Do último lugar direto pro topo! Que virada absurda, produção — o líder antigo tá em choque.' },
    { id: 'show_comeback-02', text: 'Saiu da lanterna pra liderança numa tacada só! Agora sim o palco pegou fogo.' }
  ],
  show_last_sec: [
    { id: 'show_last_sec-01', text: 'No apagar das luzes! Acertou no último segundo com o cronômetro gritando.' },
    { id: 'show_last_sec-02', text: 'Que sangue frio! Salvou a resposta faltando menos de um segundo no relógio.' }
  ],
  show_hot_streak: [
    { id: 'show_hot_streak-01', text: 'Cinco acertos seguidos! Alguém taca uma sabotagem nesse ser humano antes que ele ganhe sozinho.' },
    { id: 'show_hot_streak-02', text: 'Pegou fogo no estúdio! Cinco em sequência sem errar uma — a mesa tá assistindo de camarote?' }
  ],
  show_cold_streak: [
    { id: 'show_cold_streak-01', text: 'Três erros seguidos! Alguém verifica se esse celular ainda tá ligado.' },
    { id: 'show_cold_streak-02', text: 'A zica bateu forte! Três rodadas errando tudo — nem chutando de olho fechado dava tão ruim.' }
  ],
  final_upset: [
    { id: 'final_upset-01', text: 'VIRADA HISTÓRICA NO TUDO OU NADA! O vice-líder roubou o troféu no último suspiro!' },
    { id: 'final_upset-02', text: 'Inacreditável! O líder dormiu no ponto e perdeu o título na pergunta decisiva!' }
  ],
  final_hold: [
    { id: 'final_hold-01', text: 'Sobreviveu ao Tudo ou Nada! O líder segurou a coroa na marra até o último segundo.' },
    { id: 'final_hold-02', text: 'Ninguém tirou o troféu da mão do líder! Final dramática e título confirmado no telão.' }
  ],
  teams_win: [
    { id: 'teams_win-01', text: 'Vitória de equipe no Quiz do Caos! Trabalho em grupo e traição sincronizada deram resultado!' },
    { id: 'teams_win-02', text: 'O time campeão fechou o placar! Podem comemorar juntos, que o outro lado já tá se culpando.' }
  ],
  recap_open: [
    { id: 'recap_open-01', text: 'Solta o replay, produção! Hora de rever os maiores absurdos dessa partida.' },
    { id: 'recap_open-02', text: 'Luzes nos melhores momentos! Vamos passar a limpo cada humilhação da noite.' }
  ]
});

const lastPickedByGroup = new Map();

export function pickNarratorCue(groupKey, hasCueFn = null) {
  const list = NARRATOR_CUE_GROUPS[groupKey];
  if (!Array.isArray(list) || list.length === 0) return null;

  const recorded = typeof hasCueFn === 'function'
    ? list.filter((item) => hasCueFn(item.id))
    : [];
  const pool = recorded.length > 0 ? recorded : list;
  const lastId = lastPickedByGroup.get(groupKey);
  const candidates = pool.length > 1 ? pool.filter((item) => item.id !== lastId) : pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];

  if (chosen?.id) {
    lastPickedByGroup.set(groupKey, chosen.id);
  }
  return chosen;
}

export function resolvePreparationCueGroup(publicState) {
  if (!publicState) return 'round_early';
  if ((publicState.round || 1) <= 1) return 'first_round';
  const matchPointCount = (publicState.players || []).filter((p) => p.matchPoint).length;
  if (matchPointCount >= 2) return 'match_point_many';

  const target = Math.max(1, Number(publicState.settings?.targetScore) || 1000);
  const topScore = (publicState.players || []).reduce(
    (max, p) => Math.max(max, Number(p.score) || 0),
    0
  );
  const ratio = topScore / target;
  if (ratio >= 0.75) return 'round_late';
  if (ratio >= 0.35) return 'round_mid';
  return 'round_early';
}
