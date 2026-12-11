export const LANG_STORAGE_KEY = 'quiz_caos_lang_v1';

export const DEFAULT_LANGUAGES = [
  {
    "code": "pt",
    "name": "Português",
    "nativeName": "Português (BR)",
    "flag": "🇧🇷",
    "speechLang": "pt-BR",
    "dir": "ltr"
  },
  {
    "code": "en",
    "name": "English",
    "nativeName": "English",
    "flag": "🇺🇸",
    "speechLang": "en-US",
    "dir": "ltr"
  },
  {
    "code": "es",
    "name": "Spanish",
    "nativeName": "Español",
    "flag": "🇪🇸",
    "speechLang": "es-ES",
    "dir": "ltr"
  },
  {
    "code": "ru",
    "name": "Russian",
    "nativeName": "Русский",
    "flag": "🇷🇺",
    "speechLang": "ru-RU",
    "dir": "ltr"
  },
  {
    "code": "ja",
    "name": "Japanese",
    "nativeName": "日本語",
    "flag": "🇯🇵",
    "speechLang": "ja-JP",
    "dir": "ltr"
  },
  {
    "code": "ko",
    "name": "Korean",
    "nativeName": "한국어",
    "flag": "🇰🇷",
    "speechLang": "ko-KR",
    "dir": "ltr"
  },
  {
    "code": "zh",
    "name": "Chinese (Mandarin)",
    "nativeName": "中文 (普通话)",
    "flag": "🇨🇳",
    "speechLang": "zh-CN",
    "dir": "ltr"
  },
  {
    "code": "fr",
    "name": "French",
    "nativeName": "Français",
    "flag": "🇫🇷",
    "speechLang": "fr-FR",
    "dir": "ltr"
  },
  {
    "code": "de",
    "name": "German",
    "nativeName": "Deutsch",
    "flag": "🇩🇪",
    "speechLang": "de-DE",
    "dir": "ltr"
  },
  {
    "code": "tr",
    "name": "Turkish",
    "nativeName": "Türkçe",
    "flag": "🇹🇷",
    "speechLang": "tr-TR",
    "dir": "ltr"
  },
  {
    "code": "ar",
    "name": "Arabic",
    "nativeName": "العربية",
    "flag": "🇸🇦",
    "speechLang": "ar-SA",
    "dir": "rtl"
  }
];

export const PT_UI_FALLBACK = {
  "account": {
    "signIn": "Entrar",
    "title": "Entrar no Quiz do Caos",
    "signedInTitle": "Sua conta Google",
    "saveError": "Não foi possível salvar o apelido.",
    "edit": "Editar",
    "connected": "Conta Google conectada · Partidas valem para o ranking",
    "totalScore": "Pontos totais",
    "nightCups": "Copas da Noite",
    "signOut": "Sair e continuar como convidado",
    "intro": "Entre com Google para salvar vitórias, precisão e aparecer no ranking. Você também pode jogar como convidado sem cadastro.",
    "or": "Ou",
    "continueGuest": "Continuar como convidado",
    "guest": "Convidado",
    "playingSignedIn": "Conta Google: {name} · com ranking",
    "playingGuest": "Jogando como convidado · sem ranking",
    "manage": "Gerenciar",
    "signInGoogle": "Entrar com Google",
    "googleContinue": "Continuar com Google",
    "googleValidating": "Validando conta Google…",
    "googleUnavailable": "O login com Google está indisponível. Você pode jogar como convidado.",
    "googleError": "Não foi possível entrar com Google. Tente novamente."
  },
  "ranking": {
    "label": "Ranking",
    "title": "Ranking do estúdio",
    "wins": "Vitórias",
    "score": "Pontos",
    "accuracy": "Precisão",
    "cups": "Copas",
    "loadError": "Não foi possível carregar o ranking. Feche e abra novamente para tentar de novo.",
    "empty": "O pódio ainda está vazio",
    "emptyHelp": "Entre com Google e jogue uma partida com pelo menos dois jogadores humanos para entrar no ranking.",
    "you": "(Você)",
    "games": "Partidas: {count}"
  },
  "appTitle": "Quiz Show do Caos",
  "appSubtitle": "A mistura explosiva de Show do Milhão, Game Show Japonês e Sabotagem de Munchkin!",
  "hostScreenButton": "TELÃO DO HOST (TV/PC)",
  "hostScreenDesc": "Crie a sala, configure presets, adicione bots de memes ou IA e transmita na tela grande!",
  "playButton": "JOGAR (PC OU CELULAR)",
  "playDesc": "Entre pelo computador ou celular com o código de 4 letras, veja suas 5 cartas e sabote os rivais!",
  "language": "Idioma",
  "selectLanguage": "Selecionar Idioma",
  "back": "Voltar",
  "close": "Fechar",
  "confirm": "Confirmar",
  "cancel": "Cancelar",
  "save": "Salvar",
  "loading": "Carregando...",
  "error": "Erro",
  "success": "Sucesso",
  "points": "pontos",
  "coins": "moedas",
  "round": "Rodada",
  "of": "de",
  "timeRemaining": "Tempo restante",
  "secondsAbbr": "s",
  "difficulty": {
    "1": "Muito Fácil",
    "2": "Fácil",
    "3": "Médio",
    "4": "Difícil",
    "5": "Muito Difícil"
  },
  "lobby": {
    "title": "Lobby da Sala",
    "roomCode": "Código da Sala",
    "createRoom": "Criar Sala (TV / Host)",
    "joinRoom": "Entrar na Sala",
    "roomNotFound": "Sala não encontrada",
    "roomFull": "Sala cheia",
    "connecting": "Conectando ao servidor...",
    "connected": "Conectado!",
    "disconnected": "Desconectado do servidor",
    "reconnecting": "Reconectando...",
    "enterName": "Digite seu nome",
    "enterCode": "Código da sala (4 letras)",
    "joinButton": "Entrar no Jogo",
    "waitingForHost": "Aguardando o Host iniciar a partida...",
    "playersCount": "Jogadores Conectados",
    "startGame": "Iniciar Partida",
    "minPlayersRequired": "Mínimo de 2 jogadores para iniciar",
    "scanQrCode": "Escaneie para entrar no celular",
    "copyLink": "Copiar Link",
    "linkCopied": "Link copiado!",
    "bots": "Bots",
    "addMemeBot": "+ Bot Meme",
    "addAiBot": "+ Bot IA",
    "removeBot": "Remover Bot",
    "gameMode": "Modo de Jogo",
    "roundsCount": "Número de Rodadas",
    "hostControls": "Painel do Host",
    "waitingTitle": "Sala de espera",
    "waitingSubtitle": "Convide a galera e escolha o ritmo da partida.",
    "roomOpen": "Sala aberta",
    "roomInvite": "Convite da sala",
    "copyCode": "Copiar código",
    "codeCopied": "Código copiado",
    "roomCodeAria": "Código da sala {code}",
    "qrAlt": "QR Code para entrar na sala",
    "generatingQr": "Gerando QR Code",
    "matchConfig": "Configuração da partida",
    "roomLanguage": "Idioma da sala",
    "roomLanguageHint": "Define o idioma da interface e das cartas para a sala.",
    "presets": {
      "fastTitle": "Partida rápida",
      "fastDetail": "1.000 pts · 15 s",
      "standardTitle": "Padrão de luxo",
      "standardDetail": "2.000 pts · 20 s",
      "marathonTitle": "Maratona caótica",
      "marathonDetail": "3.500 pts · 25 s"
    },
    "adjustRules": "Ajustar regras",
    "targetScoreLabel": "Meta de pontos",
    "questionTimeLabel": "Tempo por pergunta",
    "prepTimeLabel": "Tempo de sabotagem",
    "merchantIntervalLabel": "Mercador a cada",
    "bossIntervalLabel": "Chefão a cada",
    "unitPts": "pts",
    "unitSec": "s",
    "unitRounds": "rodadas",
    "questionBank": "Banco de perguntas",
    "aiActive": "IA ativa",
    "geminiKeyLabel": "Chave Gemini (opcional)",
    "geminiKeyPlaceholder": "Sua chave da API",
    "importQuestionsJson": "Importar perguntas (.json)",
    "geminiKeySaved": "Chave Gemini vinculada.",
    "geminiKeyCleared": "Usando o banco de perguntas local.",
    "questionsImported": "{count} perguntas importadas!",
    "importNoValid": "Nenhuma pergunta válida no JSON.",
    "importInvalidJson": "Arquivo JSON inválido.",
    "participantsTitle": "Participantes",
    "addBotBtn": "Adicionar bot",
    "emptyParticipants": "Compartilhe o código da sala ou adicione bots de memes brasileiros.",
    "botMemeBadge": "Bot meme",
    "inRoomBadge": "Na sala",
    "offlineBadge": "Desconectado",
    "removePlayerAria": "Remover {name}",
    "hostPlayingAs": "Você está jogando como {name}.",
    "playOnThisScreen": "Jogar neste telão",
    "yourNickname": "Seu apelido",
    "hostNicknamePlaceholder": "Host",
    "chooseCharacter": "Escolha seu personagem",
    "joinAsHostBtn": "Me colocar na partida",
    "hostJoinedNotice": "Você ({name}) entrou na partida nesta mesma tela!",
    "readyToStart": "Tudo pronto para começar",
    "waitingParticipants": "Aguardando participantes",
    "readyHint": "A partida começa com a votação de temas.",
    "minPlayersHint": "São necessários pelo menos 2 participantes para começar.",
    "fillCodeAndName": "Preencha o código da sala e seu apelido!",
    "sessionExpired": "A sessão expirou. Entre na sala novamente.",
    "connectionLost": "A conexão com o servidor caiu. Aguarde e tente novamente."
  },
  "veto": {
    "title": "Veto de Temas",
    "subtitle": "Vote no tema que você NÃO quer jogar nesta rodada!",
    "timeToVote": "Tempo para vetar",
    "voted": "Voto computado!",
    "vetoCount": "votos de veto",
    "vetoedTopic": "Tema Vetado",
    "selectedTopic": "Tema Escolhido",
    "preMatchBadge": "VOTAÇÃO DE VETO PRÉ-PARTIDA",
    "hostHeadline": "VETEM ATÉ 2 TEMAS NO CELULAR!",
    "hostSubheadline": "Os 2 temas mais votados serão BANIDOS da partida inteira!",
    "playerHeadline": "VETE ATÉ 2 TEMAS!",
    "playerSubheadline": "Escolha os temas que você NÃO quer enfrentar nesta partida",
    "voteSingular": "voto",
    "votePlural": "votos",
    "confirmMyVeto": "CONFIRMAR MEU VETO ({count}/2)",
    "confirmVeto": "CONFIRMAR VETO ({count}/2)",
    "myVetoSent": "SEU VETO FOI ENVIADO!",
    "vetoSentWaiting": "VETO ENVIADO! AGUARDANDO...",
    "votedTag": "✓ VOTOU"
  },
  "preparation": {
    "title": "Preparação & Sabotagem",
    "subtitle": "Use suas cartas de sabotagem ou prepare sua estratégia!",
    "yourHand": "Suas Cartas",
    "noCards": "Você não tem cartas na mão.",
    "playCard": "Jogar Carta",
    "selectTarget": "Selecione o alvo",
    "targetPlayer": "Alvo",
    "sabotageApplied": "Sabotagem aplicada com sucesso!",
    "shieldActive": "Escudo Ativo",
    "trapActive": "Armadilha Armada",
    "skipPreparation": "Pronto / Pular",
    "nextThemeHeader": "PRÓXIMA PERGUNTA SERÁ DE:",
    "nextThemeInline": "Próximo tema:",
    "hostSabotageHint": "FASE DE SABOTAGEM! Joguem quantas cartas quiserem pelo celular!",
    "playerSabotageHeader": "FASE DE SABOTAGEM — JOGUE SUAS CARTAS!",
    "battleFeedHeader": "ACONTECENDO NO PALCO AGORA:",
    "emptyFeed": "Nenhuma carta disparada ainda... Quem vai dar a primeira facada nas costas?",
    "hostHandHeader": "SUAS CARTAS ({count}/5) — CLIQUE PARA JOGAR!",
    "playerHandHeader": "SUAS CARTAS NA MÃO ({count}/5)",
    "bonusSlotWarning": "Slot bônus ({count}/5) — descarte até 5 cartas antes da próxima compra!",
    "clickToSelect": "Clique em qualquer carta para selecionar e jogar!",
    "visibleToPlan": "Visível para planejar — jogável na Fase de Sabotagem ({seconds}s)",
    "targetSelectorTitle": "ALVO DAS SUAS CARTAS DE TRAPAÇA:",
    "targetLabel": "ALVO:",
    "defaultTarget": "ALVO",
    "playCardOnTarget": "JOGAR {card} EM {target}!",
    "playCardNow": "JOGAR {card} AGORA!",
    "fireCardOnTarget": "DISPARAR {card} EM {target}!",
    "fireCardNow": "DISPARAR {card} AGORA!",
    "allCardsPlayed": "Você já disparou todas as suas cartas! Aguarde o Mercador para repor sua mão.",
    "noCardsWaitMerchant": "Sem cartas na mão! Compre novas quando o Mercador aparecer.",
    "yourStatuses": "SEUS STATUS:",
    "noActiveBuffs": "Nenhum buff ativo nesta rodada",
    "vipBunkerLockHint": "Bunker VIP ativo: ataques diretos travados nesta rodada."
  },
  "question": {
    "readingTitle": "Atenção à Pergunta!",
    "theme": "Tema",
    "category": "Categoria",
    "questionNumber": "Pergunta",
    "timeToAnswer": "Tempo para responder",
    "submitAnswer": "Confirmar Resposta",
    "answerLocked": "Resposta travada!",
    "waitingOthers": "Aguardando outros jogadores responderem...",
    "bossQuestion": "PERGUNTA DO CHEFÃO!",
    "bossWarning": "Valendo pontuação em dobro e penalidade severa!",
    "listenPrompt": "OUÇA A PERGUNTA!",
    "readPrompt": "LEIA A PERGUNTA!",
    "optionsLockedHost": "ALTERNATIVAS E SABOTAGENS SERÃO LIBERADAS ASSIM QUE A LEITURA TERMINAR! PREPARE O DEDO!",
    "optionsLockedPlayer": "Aguarde a leitura terminar para as alternativas abrirem...",
    "sabotagedPreAlert": "CUIDADO! VOCÊ FOI SABOTADO — PREPARE-SE PRA LIMPAR/QUEBRAR QUANDO ABRIR!",
    "suddenDeathBanner": "MORTE SÚBITA ATIVA! QUEM ERRAR PERDE 150 PONTOS!",
    "babelBanner": "TORRE DE BABEL! Pergunta traduzida para {lang} + botões embaralhados!",
    "immunityTranslatedTag": "Traduzido p/ {lang}!",
    "immunityOwlBanner": "IMUNIDADE ATIVA! Você está vendo a pergunta da Coruja Roxa no seu idioma!",
    "originalTranslationLabel": "Tradução {lang}:",
    "halfTimeBanner": "PRESSÃO EXTREMA! SEU TEMPO FOI CORTADO PELA METADE!",
    "timeBombBanner": "BOMBA-RELÓGIO ATIVA! Metade do tempo, rodada valendo 2x pontos!",
    "answerSentWaiting": "RESPOSTA ENVIADA! AGUARDANDO RESULTADO..."
  },
  "reveal": {
    "title": "Gabarito & Resultado",
    "correctAnswer": "Resposta Correta",
    "yourAnswer": "Sua Resposta",
    "correct": "Você Acertou! Parabéns!",
    "wrong": "Você Errou!",
    "pointsEarned": "Pontos Ganhos",
    "streak": "Sequência",
    "streakBonus": "Bônus de Sequência",
    "explanation": "Explicação",
    "youGotIt": "VOCÊ ACERTOU!",
    "youMissed": "VOCÊ ERROU!",
    "riggedJudgeTitle": "JUIZ COMPRADO!",
    "riggedJudgeDesc": "Multa anulada e erro convertido em meio-acerto (50% base)!",
    "correctAnswerPrefix": "Resposta correta:",
    "musicalChairsNote": "Cadeira Musical deslizou os placares!"
  },
  "merchant": {
    "creditFeeLabel": "Taxa do fiado",
    "balanceAfter": "Saldo após a compra",
    "title": "Mercador Clandestino",
    "subtitle": "Compre cartas, buffs ou arrisque a sorte no Tigrinho!",
    "buy": "Comprar",
    "price": "Preço",
    "notEnoughCoins": "Moedas insuficientes!",
    "loanTitle": "Fiado com Agiota",
    "takeLoan": "Pegar Empréstimo",
    "repayLoan": "Quitar Fiado",
    "loanWarning": "Juros de 50% na próxima rodada! Não pague e enfrente as consequências!",
    "tigrinhoTitle": "Cassino do Tigrinho",
    "spin": "Girar a Roleta",
    "spinning": "Girando...",
    "betAmount": "Valor da Aposta",
    "winChance": "Chance de Vitória",
    "jackpot": "JACKPOT! O TIGRE SOLTOU A CARTA!",
    "lose": "Deu ruim! A banca sempre vence.",
    "mysteriousTitle": "O MERCADOR MISTERIOSO",
    "tabCards": "MERCADOR (CARTAS)",
    "tabCardsShort": "CARTAS",
    "tabTigrinho": "TIGRINHO (ROLETA)",
    "tabTigrinhoShort": "TIGRINHO",
    "openedTitle": "O MERCADOR ABRIU!",
    "openedHostDesc": "Quem clicar primeiro no celular leva! Compradores são 100% SECRETOS!",
    "openedPlayerDesc": "Quem clicar primeiro leva! Comprador é SECRETO!",
    "tigrinhoHeaderDesc": "Aposte seus pontos na roleta! Menor chance = maior multiplicador!",
    "soldBadge": "VENDIDO!",
    "secretBuyer": "Comprador: ❓ SECRETO",
    "creditBadge": "FIADO (+25)",
    "creditWithCost": "FIADO ({cost}+{fee})",
    "freeBadge": "GRÁTIS (0 PTS)",
    "couponBadge": "VALE -50%",
    "inflationBanner": "INFLAÇÃO 2X ATIVA! Preços dobrados nesta loja!",
    "handFullTitle": "MÃO CHEIA (5/5)!",
    "handFullDesc": "Escolha 1 carta normal da sua mão para descartar e abrir espaço:",
    "discardBtn": "DESCARTAR",
    "cancelBuy": "Cancelar compra",
    "playCouponHere": "Usar Vale-Desconto (-50%)",
    "playMidasHere": "Usar Mão de Midas (1 Grátis)"
  },
  "minigame": {
    "title": "Duelo na Arena!",
    "duelBetween": "Duelo entre Titãs",
    "challenger": "Desafiante",
    "defender": "Defensor",
    "betTitle": "Apostas da Torcida",
    "betOnWinner": "Aposte em quem vai vencer",
    "rockPaperScissors": "Pedra, Papel e Tesoura",
    "oddEven": "Par ou Ímpar",
    "blindClock": "Relógio Cego",
    "stopClock": "Parar o Relógio!",
    "duelWinner": "Vencedor do Duelo",
    "duelMomentBanner": "MOMENTO DE DUELO!",
    "duelMomentAnnouncement": "MOMENTO DE DUELO AUTOMÁTICO! Dois participantes foram convocados para a arena!",
    "duelMomentGroupAnnouncement": "MOMENTO DE DUELO EM GRUPO! Todos na Mesa do 2 ou 1!",
    "legendaryEventBadge": "VALENDO CARTA LENDÁRIA!",
    "legendaryPrizeSub": "PRÊMIO: CARTA LENDÁRIA EXCLUSIVA (não dá pontos — garante poder supremo!)",
    "titles": {
      "two_or_one": "RODADA DE BOTECO: DOIS OU UM!",
      "odd_or_even": "DUELO: ÍMPAR OU PAR!",
      "tic_tac_toe": "DESAFIO DA VELHA RELÂMPAGO!",
      "range_ball": "EVENTO LENDÁRIO: BOLINHA 0–100!",
      "rps_md3": "EVENTO LENDÁRIO: PEDRA, PAPEL E TESOURA (MD3)!",
      "blind_clock": "EVENTO LENDÁRIO: RELÓGIO CEGO (5.00s)!",
      "lowest_unique": "EVENTO LENDÁRIO: MENOR NÚMERO ÚNICO!",
      "bomb_vaults": "EVENTO LENDÁRIO: COFRES EXPLOSIVOS!",
      "default": "MINIGAME DE APOSTA"
    },
    "betPhaseSub": "Fase de Apostas! Escolha seus pontos antes de começar!",
    "revealSubDuel": "Resultado oficial da rodada de aposta!",
    "revealSubLegendary": "Resultado oficial do Evento Lendário!",
    "honorPotBadge": "POTE DE HONRA: +50 PTS (CASA)",
    "housePotBadge": "POTE DA CASA: +100 PTS",
    "betBadge": "APOSTA: {amount} PTS",
    "honorPotWinNote": "Pote de Honra da Casa",
    "honorPotProtectedNote": "Protegido pelo Pote de Honra",
    "twoOrOne": {
      "playSub": "Tentativa {attempt}/{max} — Quem ficar SOZINHO leva o pote!",
      "betPrompt": "Escolha quanto apostar para entrar no pote do 2 ou 1 (quem tem < 50 PTS entra de fora):",
      "skipZero": "PULAR (0)",
      "skipped": "Pulou",
      "waitingBets": "Aguardando jogadores definirem suas apostas no celular...",
      "tieBanner": "EMPATOU! Re-rodada relâmpago {attempt}/{max}!",
      "watching": "Assistindo a mesa do 2 ou 1... ({count}/{total} escolheram)",
      "tripleDraw": "Empate triplo no 2 ou 1! Todas as apostas foram devolvidas!"
    },
    "duel": {
      "challengerRole": "Desafiante",
      "defenderRole": "Desafiado",
      "playsX": "Joga com X",
      "playsO": "Joga com O",
      "challengerSetBet": "VOCÊ É O DESAFIANTE! DEFINA A APOSTA (50 a {max} PTS):",
      "betAdjustmentHint": "Aposta atual: {amount} PTS (ajustada ao menor saldo ou Pote de Honra de 50 PTS)",
      "challengedAlert": "VOCÊ FOI DESAFIADO! Prepare-se para o duelo!",
      "grandstandTitle": "ARQUIBANCADA — APOSTE 50 PTS EM QUEM VAI VENCER!",
      "grandstandNeedScore": "Precisa de 50 PTS (sem dívida) para apostar na arquibancada.",
      "grandstandCount": "{count} jogador(es) já apostaram na arquibancada!",
      "grandstandWatching": "Torcendo na arquibancada! Os duelistas estão escolhendo em segredo...",
      "grandstandWinNote": "Acertou na Arquibancada!",
      "grandstandLoseNote": "Arquibancada errou",
      "grandstandHouseBonus": "Bônus da Casa (+25)",
      "deuVelha": "DEU VELHA",
      "deuVelhaBet": "DEU VELHA (2.5x)",
      "deuVelhaSummary": "DEU VELHA! Apostas dos duelistas devolvidas (quem apostou no empate faturou 2.5x)!",
      "deuVelhaHitNote": "Acertou DEU VELHA (2.5x)!"
    },
    "oddEvenPlay": {
      "sub": "Escolha secreta simultânea! Valendo a aposta!",
      "ready": "Pronto",
      "choosing": "Escolhendo",
      "sentWaiting": "Escolha enviada! Aguardando o adversário...",
      "even": "PAR",
      "odd": "ÍMPAR",
      "pickFingers": "Escolha quantos dedos jogar (0 a 5):",
      "confirmMove": "CONFIRMAR JOGADA ({num})!"
    },
    "ttt": {
      "sub": "5 segundos por jogada! Quem bobeia marca casa aleatória!",
      "turnOf": "VEZ DE:"
    },
    "rangeBall": {
      "instructions": "Escolha um intervalo de 0 a 100 (gap máx. 30). Quanto MENOR o gap, maior a chance de vencer se a bolinha cair dentro!",
      "locked": "Range travado: [{min} – {max}] (gap {gap})! Aguardando a bolinha...",
      "start": "Início: {val}",
      "interval": "Intervalo: [{min} – {max}]",
      "gap": "Gap: {val}",
      "startSlider": "Posição inicial (0 a 100): {val}",
      "gapSlider": "Tamanho do Gap (0 = cravado, máx. 30): {val}",
      "lockBtn": "TRAVAR RANGE [{min} – {max}] (GAP {gap})!",
      "watching": "Jogadores escolhendo seus ranges no celular ({count}/{total})...",
      "ballResult": "BOLINHA PAROU NO: {ball}"
    },
    "rps": {
      "handHeader": "Mão #{round} — Melhor de 3 (quem fizer 2 pontos vence a mesa!)",
      "lastHand": "Última mão:",
      "winner": "Vencedor: {name}!",
      "sentWaiting": "Jogada enviada ({move})! Aguardando o oponente...",
      "moves": {
        "rock": "Pedra",
        "paper": "Papel",
        "scissors": "Tesoura"
      }
    },
    "clock": {
      "exactTarget": "ALVO EXATO: 5.00s",
      "hiddenHint": "RELÓGIO OCULTO! Conte na cabeça e aperte PARAR nos 5.00s!",
      "stoppedAt": "Você parou em {time}s! Aguardando o resto da sala...",
      "stopNowBtn": "PARAR AGORA!"
    },
    "lowestUnique": {
      "instructions": "Tentativa {attempt}/{max} — Números repetidos se ANULAM! Vence o MENOR número único!",
      "watching": "Jogadores escolhendo em segredo ({count}/{total})..."
    },
    "bombVaults": {
      "instructions": "1 🏆 Baú Lendário • 3 💣 Bombas (-50 PTS) • 5 📦 Vazios — Escolha 1 cofre!"
    }
  },
  "gameOver": {
    "title": "Fim de Jogo!",
    "podiumTitle": "Pódio dos Campeões",
    "firstPlace": "1º Lugar - O Grande Campeão!",
    "secondPlace": "2º Lugar - Quase Lá!",
    "thirdPlace": "3º Lugar - Bronze Honroso",
    "finalScore": "Pontuação Final",
    "playAgain": "Jogar Novamente",
    "backToHome": "Voltar ao Menu Principal",
    "mvp": "MVP da Partida",
    "grandFinale": "GRANDE FINAL DO AUDITÓRIO!",
    "youAreChampion": "VOCÊ É O CAMPEÃO DO CAOS!",
    "championBanner": "CAMPEÃO: {name}!",
    "chaosChampionTitle": "CAMPEÃO DO CAOS: {name}!",
    "yourFinalScore": "Sua pontuação final: {score} PTS",
    "waitHostRestart": "Aguarde o Host clicar em \"Jogar Novamente\" no telão!",
    "shameCorner": "CANTO DA HUMILHAÇÃO (NOME SUJO):"
  },
  "effects": {
    "ink": "Tinta na Tela!",
    "ice": "Tela Congelada! Quebre o gelo!",
    "inverted": "Controles Invertidos!",
    "drunk": "Efeito Bêbado!",
    "blind": "Luzes Apagadas!",
    "shield": "Protegido por Escudo!",
    "iceTitle": "TELA CONGELADA!",
    "iceInstruction": "CLIQUE / MARTELA 5X RÁPIDO PRA QUEBRAR!",
    "iceProgress": "{hits} / 5 TOQUES!",
    "icePrompt0": "Gelo intacto! Bate forte!",
    "icePromptMid": "Rachando! Continua!",
    "icePromptAlmost": "QUASE QUEBRANDO!!",
    "inkTitle": "SABOTAGEM: TINTA DE LULA!",
    "inkInstruction": "ESFREGUE O DEDO NA TELA PARA LIMPAR!",
    "inkProgress": "Limpeza: {pct}%",
    "stagePigeonTitle": "POMBO NO TELÃO!",
    "stagePigeonInstruction": "Dê 3 tapinhas para espantar o pombo!",
    "stagePigeonProgress": "{hits} / 3 tapinhas!",
    "fakePopupsTitle": "ALERTA DE VÍRUS!",
    "fakePopupsInstruction": "Feche todas as janelas no X para responder!",
    "fakePopupsRemaining": "{count} janela(s) restante(s)",
    "fakePopupCloseAria": "Fechar janela",
    "runawayButtonBanner": "BOTÃO FUJÃO! As opções estão fugindo — clique rápido!",
    "butterFingersSlip": "MÃO DE MANTEIGA! O 1º toque escorregou — clique de novo para confirmar!",
    "flashlightTitle": "MODO NOTURNO TOTAL!",
    "flashlightInstruction": "Arraste o dedo para guiar a lanterna e ler!",
    "studioBlackoutBanner": "APAGÃO NO ESTÚDIO! Use a lanterna para enxergar!",
    "slowMotionHint": "CÂMERA LENTA! Confirmação leva 1,5s carregando!",
    "slowMotionCharging": "Carregando resposta... {pct}%",
    "fakeHintTag": "PALPITE?",
    "crackedScreenTag": "TELA RACHADA!",
    "tinyTextTag": "LUPA INVERTIDA!",
    "tvStaticTag": "SINAL DE TV RUIM!",
    "chaosSirenTag": "ALARME FALSO!",
    "mirrorRoomBanner": "MODO ESPELHO! O painel foi espelhado por até 7s!",
    "nerdPeekTitle": "COLA DO NERD — VOTOS DA SALA:",
    "nerdPeekVotes": "{count} voto(s)",
    "secondChanceOps": "Ops! Essa estava errada — Segunda Chance deu mais 1 tentativa!",
    "hostWhisperTitle": "SOPRO DO APRESENTADOR:",
    "cleanWipeBtn": "Limpar tela agora (Pano de Microfibra)",
    "cleanWipeArmed": "Pano de Microfibra armado",
    "cleanWipeUsed": "Tela limpa na hora!",
    "statusShield": "Escudo x{count}",
    "statusMirror": "Espelho x{count}",
    "statusDivineArmor": "Armadura Divina",
    "statusImmunity": "Imunidade",
    "statusLightningRod": "Para-Raios x{count}",
    "statusShadyLawyer": "Advogado",
    "statusVipBunker": "Bunker VIP",
    "statusDecoy": "Isca armada",
    "statusHandLock": "Mão trancada",
    "statusDouble": "2x Pontos",
    "statusTriple": "3x ou Nada",
    "statusHotStreak": "Combo 1,5x",
    "statusInsurance": "Seguro",
    "statusOracle": "50/50",
    "statusSupremeOracle": "Oráculo Supremo",
    "statusXray": "Raio-X",
    "statusQuickBonus": "+75 Fixo",
    "statusHighRoller": "Aposta Alta (+150)",
    "statusExtraTime": "+8s Tempo",
    "statusTimeFreeze": "Tempo Congelado",
    "statusSecondChance": "2ª Chance",
    "statusRiggedJudge": "Juiz Comprado",
    "statusPrivateShow": "Show Privado",
    "statusCoupon": "Vale -50%",
    "statusMidasFree": "Midas ({count} grátis)"
  },
  "common": {
    "brandName": "QUIZ DO CAOS",
    "brandTitle": "Quiz do Caos!",
    "menuInitial": "Menu inicial",
    "backToMainMenu": "Voltar ao menu inicial",
    "openingScreen": "Abrindo o telão",
    "preparingRoom": "Preparando a sala",
    "connectingServer": "Conectando ao servidor",
    "reconnectingRoom": "Reconectando à sala",
    "waitingConnection": "Aguardando conexão",
    "disabled": "Desativado",
    "skipPhase": "Avançar fase agora",
    "soundEffects": "Efeitos sonoros",
    "hostVoice": "Voz do apresentador",
    "ptsAbbr": "PTS",
    "difficultyTooltip": "Dificuldade: {label} ({level}/5 estrelas)"
  },
  "menu": {
    "homeMenu": "Menu",
    "studioTrack": "Fanfarras e trilhas do estúdio",
    "mute": "Silenciar som",
    "unmute": "Ativar som",
    "catalog": {
      "cards": "Cartas",
      "bosses": "Chefões",
      "cardsTitle": "Coleção de cartas ({count})",
      "bossesTitle": "Os {count} chefões do Caos",
      "close": "Fechar",
      "loadError": "Não foi possível carregar o catálogo.",
      "filters": "Filtrar cartas",
      "all": "Todas",
      "sabotage": "Sabotagem",
      "buff": "Conhecimento",
      "defense": "Defesa",
      "global": "Caos global",
      "legendary": "Lendária",
      "voice": "Ouvir voz do chefão"
    },
    "howToPlay": "Como jogar",
    "closeInstructions": "Fechar instruções",
    "gotIt": "Entendi",
    "kicker": "Quiz multiplayer",
    "heroTitlePrefix": "Quiz do",
    "heroTitleStrong": "Caos!",
    "heroTitleFull": "Quiz do Caos!",
    "heroTagline": "Acerte as perguntas. Sabote os rivais. Sobreviva aos chefões.",
    "createRoomBtn": "Criar sala",
    "joinWithCodeBtn": "Entrar com código",
    "rules": {
      "setupTitle": "Monte sua sala",
      "setupDesc": "Abra o telão na TV ou no PC. Convide de 2 a 8 participantes pelo código da sala ou adicione bots para completar a partida.",
      "playTitle": "Responda e sabote",
      "playDesc": "Vote nos temas que quer vetar, acerte as perguntas para pontuar e use suas cartas para atrapalhar os rivais.",
      "bossesTitle": "Encare os chefões",
      "bossesDesc": "Dispute rodadas especiais e minigames. Quem bater a meta de pontos primeiro vence."
    },
    "highlights": {
      "playersTitle": "2 a 8 participantes",
      "playersDesc": "Amigos e bots de memes brasileiros",
      "tvTitle": "Telão na TV ou no PC",
      "tvDesc": "O host também pode jogar na mesma tela",
      "mobileTitle": "Controle no celular ou no PC",
      "mobileDesc": "Entre pelo código ou pelo QR Code"
    },
    "playerEntry": {
      "characterTaken": "{character} já está no palco. Escolha outro personagem.",
      "gameStarted": "A partida já começou.",
      "codeFormat": "Use 4 caracteres, entre letras e números.",
      "title": "Entrar na sala",
      "subtitle": "Use o código que aparece no telão do anfitrião.",
      "codeLabel": "Código da sala",
      "nicknameLabel": "Seu apelido",
      "nicknamePlaceholder": "Como vão te chamar?",
      "chooseCharacter": "Escolha seu personagem",
      "submitBtn": "Entrar na partida"
    },
    "playerLobby": {
      "roomTag": "Sala {code}",
      "inRoomStatus": "Você está na sala",
      "waitingTitle": "Aguardando o anfitrião",
      "waitingDesc": "Quando a partida começar, as perguntas aparecem nesta tela.",
      "participantsRatio": "{count}/8 participantes",
      "targetGoal": "Meta de {score} pts",
      "leaveRoom": "Sair da sala"
    }
  },
  "moods": {
    "neutro": "Neutro",
    "feliz": "Feliz",
    "triste": "Triste",
    "maldoso": "Maldoso",
    "implacavel": "Implacável"
  },
  "badges": {
    "inDebt": "NOME SUJO!",
    "inDebtShort": "NOME SUJO",
    "matchPoint": "MATCH POINT!",
    "matchPointCloseQuiz": "MATCH POINT! Feche no Quiz!",
    "fireStreak": "1º x{count}",
    "coldZicado": "ZICADO",
    "villain": "VILÃO",
    "ok": "OK ✓",
    "aiTag": "IA",
    "roomGoal": "SALA {code} • META {score} PTS",
    "roundGoal": "RODADA {round} • META: {score} PTS",
    "liveScoreboard": "PLACAR AO VIVO (META: {score})",
    "roomLabel": "SALA:",
    "targetSingle": "1 Rival",
    "targetGlobal": "Sala Toda",
    "targetSelf": "Próprio"
  },
  "tigrinho": {
    "headerTitle": "TIGRINHO DO CAOS — ROLETA DE APOSTAS",
    "headerSubtitle": "Menor chance = Maior multiplicador! (1 giro por visita • Sem fiado • Teto lucro: +{cap} PTS)",
    "balance": "Saldo: {score} PTS",
    "winChance": "GANHAR: {pct}%",
    "loseChance": "PERDER: {pct}%",
    "chanceShort": "{pct}% chance",
    "wonBanner": "CARTA LIBERADA! +{delta} PTS ({mult}x)!",
    "lostBanner": "O TIGRINHO COMEU! {delta} PTS",
    "betLabel": "VALOR DA APOSTA:",
    "maxPreset": "MAX ({amount})",
    "spinBtn": "GIRAR ({bet} PTS → até +{maxProfit} PTS)",
    "spinningBtn": "GIRANDO A ROLETA...",
    "recentSpinsTitle": "ÚLTIMOS GIROS DA SALA",
    "alreadySpun": "Você já girou o Tigrinho nesta visita!",
    "inDebtBlocked": "NOME SUJO! Quite o fiado antes de girar o Tigrinho!",
    "minScoreBlocked": "Precisa de pelo menos 50 PTS para apostar!",
    "tiers": {
      "conservative": "Tigrinho Manso",
      "classic": "Clássico Tigrinho",
      "golden": "Tigre Dourado"
    }
  },
  "cardModals": {
    "directorRemoteTitle": "CONTROLE REMOTO DO DIRETOR",
    "directorRemoteDesc": "Escolha o novo tema para a pergunta desta rodada:",
    "directorRemoteConfirm": "Trocar tema",
    "cloneCardTitle": "CLONAGEM DE CARTA",
    "cloneCardDesc": "Escolha 1 carta normal da sua mão para duplicar:",
    "cloneCardConfirm": "Clonar carta",
    "cloneNoNormalCards": "Nenhuma carta normal na mão para clonar — comprando cartas do baralho!",
    "midasTouchNotice": "Mão de Midas ativada! +{pts} PTS e 1 carta GRÁTIS no Mercador!",
    "blackHoleNotice": "Buraco Negro sugou cartas dos rivais! Excedente virou +{pts} PTS.",
    "chaosButtonNotice": "Botão Vermelho acionado! 2 cartas de Caos Global disparadas!"
  },
  "bosses": {
    "poolBadge": "POTE {pts} PTS",
    "inflation_dragon": {
      "name": "O DRAGÃO DA INFLAÇÃO",
      "tagline": "Cobrando os boletos com juros compostos!",
      "powerName": "Juros Compostos",
      "powerDesc": "Pote sobe para 40% da meta, mas errar custa -200 PTS!"
    },
    "deadline_octopus": {
      "name": "O POLVO DOS PRAZOS FINAIS",
      "tagline": "Oito tentáculos de puro desespero!",
      "powerName": "Prazo Estourado",
      "powerDesc": "Tempo reduzido em 35% (mín. 7s), mas bônus de velocidade DOBRA (+160 PTS)!"
    },
    "wifi_hydra": {
      "name": "A HIDRA DO WI-FI CAÍDO",
      "tagline": "Conexão instável! Sua tela está bugando!",
      "powerName": "Lag Brutal",
      "powerDesc": "Cada jogador sem imunidade recebe Tinta de Lula OU Dedo Nervoso (50/50)!"
    },
    "yeti_freeze": {
      "name": "O YETI DA FATURA CONGELADA",
      "tagline": "Mãos congeladas antes de responder!",
      "powerName": "Nevasca Geral",
      "powerDesc": "Todos sem imunidade começam a pergunta CONGELADOS (5 toques)!"
    },
    "tax_lion": {
      "name": "O LEÃO DO IMPOSTO DE RENDA",
      "tagline": "Declarou seus pontos? Passa pra cá!",
      "powerName": "Mordida do Leão",
      "powerDesc": "Se o líder acertar, 30% do ganho vai pros outros acertadores (ou 15% pro Tesouro se acertar solo)!"
    },
    "chaos_joker": {
      "name": "O CORINGA DO BARALHO",
      "tagline": "Cartas voando pela sala inteira!",
      "powerName": "Troca do Coringa",
      "powerDesc": "Embaralha e troca 1 carta entre todos os jogadores! Quem estiver sem carta recebe 1 do baralho pra entrar na roda!"
    },
    "sudden_judge": {
      "name": "O JUIZ DO CRONÔMETRO",
      "tagline": "Apenas o mais rápido leva a maior fatia!",
      "powerName": "Fatia do Mais Rápido",
      "powerDesc": "Com 2+ acertos, o 1º mais rápido leva 65% do Pote e os demais dividem 35%!"
    },
    "casino_tycoon": {
      "name": "O MAGNATA DO CASSINO",
      "tagline": "Aposta alta na mesa do Chefe!",
      "powerName": "Aposta Alta",
      "powerDesc": "Acertar dá +50 PTS extras; errar tira -150 PTS e descarta 1 carta normal aleatória!"
    },
    "purple_owl": {
      "name": "A CORUJA ROXA DO DUOLINGO",
      "tagline": "Você esqueceu sua lição diária... agora pague o preço!",
      "powerName": "Lição Diária Obrigatória",
      "powerDesc": "Coloca a pergunta inteira em OUTRO IDIOMA! Acertar no idioma estrangeiro dá +50 PTS de Ofensiva Mantida!"
    }
  }
};

export function resolveNested(obj, key) {
  if (!obj || typeof key !== 'string') return undefined;
  const parts = key.split('.');
  let cur = obj;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && Object.hasOwn(cur, part)) {
      cur = cur[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

export function interpolate(template, vars) {
  if (typeof template !== 'string' || !vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => {
    return Object.hasOwn(vars, name) && vars[name] !== undefined && vars[name] !== null
      ? String(vars[name])
      : match;
  });
}

export function translateUi(uiDict, ptDict, key, vars, fallbackText) {
  const raw =
    resolveNested(uiDict, key) ??
    resolveNested(ptDict, key) ??
    resolveNested(PT_UI_FALLBACK, key) ??
    fallbackText ??
    key;
  return interpolate(raw, vars);
}

export function translateTheme(themesDict, themeKey) {
  if (!themeKey) return '';
  return themesDict?.[themeKey] || themeKey;
}

export function translateCard(cardsDict, card) {
  if (!card) return card;
  const localized = card.id ? cardsDict?.[card.id] : null;
  if (!localized) return card;
  return {
    ...card,
    name: localized.name || card.name,
    attributeLabel: localized.attributeLabel || card.attributeLabel,
    description: localized.description || card.description
  };
}
