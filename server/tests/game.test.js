process.env.TELEMETRY = 'off';
import assert from 'assert';
import { GameRoom } from '../game/GameRoom.js';
import { RoomManager } from '../game/RoomManager.js';

console.log('🧪 Executando testes de integração completos (incluindo os 8 pontos do Grill-Me do Claude)...');

// 1. Criação de sala, Host Rejoin (F5) e clamp de configurações
const manager = new RoomManager(null);
const room = manager.createRoom('host_sock_1');
const originalToken = room.hostToken;

// Settings clamp: valores absurdos ou NaN não quebram o servidor
room.updateSettings({ targetScore: 999999, questionTime: 0, prepTime: 'abc' });
assert.strictEqual(room.settings.targetScore, 5000, 'targetScore deve ser limitado em 5000');
assert.strictEqual(room.settings.questionTime, 10, 'questionTime mínimo deve ser 10s');
assert.strictEqual(room.settings.prepTime, 15, 'prepTime NaN mantém valor anterior');
room.updateSettings({ preset: 'standard', deckMode: 'chaos_total_63', focusFireCap: 0 }); // Volta para 2000 PTS e modo completo legado

const p1Res = room.addPlayer({ socketId: 's1', name: 'Kaique', avatar: 'samurai', emoji: '🥷' });
const p2Res = room.addPlayer({ socketId: 's2', name: 'Vick', avatar: 'wizard', emoji: '🧙‍♂️' });
assert.ok(p1Res.player && p2Res.player, 'Jogadores devem entrar na sala');

// Host F5 Rejoin com token válido e rejeição com token falso
const badRejoin = manager.rejoinHost(room.code, 'token_falso', 'host_sock_2');
assert.ok(badRejoin.error, 'Token de Host falso deve ser rejeitado');
const goodRejoin = manager.rejoinHost(room.code, originalToken, 'host_sock_2');
assert.strictEqual(goodRejoin.ok, true, 'Host deve reconectar na mesma sala após F5');
assert.strictEqual(room.hostSocketId, 'host_sock_2');

// Reconexão de jogador por token
const reconnectRes = room.addPlayer({ socketId: 's1_new', token: p1Res.player.token });
assert.strictEqual(reconnectRes.reconnected, true);
assert.strictEqual(reconnectRes.player.id, p1Res.player.id);

// 2. Adição de Bot Meme Brasileiro
const bot = room.addBot();
assert.ok(bot && bot.isBot);
assert.strictEqual(room.players.size, 3);

// 3. Início do Veto & bloqueio de startGame fora do LOBBY
assert.strictEqual(room.startVetoPhase().ok, true);
assert.strictEqual(room.phase, 'VETO');
assert.ok(room.startVetoPhase().error, 'startVetoPhase não pode reiniciar partida fora do LOBBY');
assert.strictEqual(p1Res.player.hand.length, 5);

// 4. Invariante de Veto: IDs inexistentes são ignorados!
room.submitVetoVote('fake_id_1', ['Geografia', 'Ciência & Tecnologia']);
room.submitVetoVote('fake_id_2', ['Geografia', 'Ciência & Tecnologia']);
assert.strictEqual(room.vetoVotes.size, 0, 'Votos de IDs inexistentes devem ser ignorados');

room.submitVetoVote(p1Res.player.id, ['Esportes', 'História']);
room.submitVetoVote(p2Res.player.id, ['Esportes', 'Música']);
room.submitVetoVote(bot.id, ['Esportes', 'História']);
assert.strictEqual(room.phase, 'PREPARATION');
assert.ok(room.bannedThemes.includes('Esportes') && room.bannedThemes.includes('História'));

// 5. Espelho Mágico refletindo Ladrão de Pontos -> dono do espelho vira o ladrão!
p1Res.player.hand = [
  room.deck.createInstance(room.deck.catalog.find(c => c.id === 'point_thief'))
];
p2Res.player.hand = [
  room.deck.createInstance(room.deck.catalog.find(c => c.id === 'magic_mirror')),
  room.deck.createInstance(room.deck.catalog.find(c => c.id === 'double_points'))
];

room.playCard(p2Res.player.id, p2Res.player.hand[0].instanceId); // Vick ativa Espelho
room.playCard(p2Res.player.id, p2Res.player.hand[0].instanceId); // Vick ativa 2x
room.playCard(p1Res.player.id, p1Res.player.hand[0].instanceId, p2Res.player.id); // Kaique joga Ladrão em Vick

// Espelho refletiu! Agora Kaique é a vítima e VICK é a ladra!
assert.ok(
  room.getPlayerEffects(p1Res.player.id).pointThieves.includes(p2Res.player.id),
  'Espelho Mágico deve colocar a dona do espelho como ladra dos pontos do atacante!'
);

// 6. Pergunta & Revelação
room.startQuestionReadingPhase();
assert.strictEqual(room.getPublicState().question.options, null, 'Opções ocultas durante QUESTION_READING');
room.startQuestionPhase();
const correctIdx = room.currentQuestion.correctIndex;
room.submitAnswer(p2Res.player.id, correctIdx);
room.answers.get(p2Res.player.id).elapsedMs = 100;
room.submitAnswer(p1Res.player.id, correctIdx); // Kaique acerta, mas Vick rouba 50% dele pelo Espelho!
room.answers.get(p1Res.player.id).elapsedMs = 400;
room.submitAnswer(bot.id, (correctIdx + 1) % 4);
assert.strictEqual(room.phase, 'REVEAL');
assert.ok(p2Res.player.score > p1Res.player.score, 'Vick deve ter lucrado com 2x + roubo refletido');

// 7. Mercador: Compra concorrente + Cheque Especial Anti-Griefing
room.startMerchantPhase();
const firstItem = room.merchantStock[0];
const secondItem = room.merchantStock[1];
p1Res.player.score = 10;
p1Res.player.inDebt = false;
p1Res.player.hand = [];

assert.strictEqual(room.buyMerchantCard(p1Res.player.id, firstItem.stockId).ok, true);
assert.strictEqual(p1Res.player.inDebt, true);
assert.ok(room.buyMerchantCard(p2Res.player.id, firstItem.stockId).error, 'Concorrência bloqueada');
assert.ok(room.buyMerchantCard(p1Res.player.id, secondItem.stockId).error.includes('NOME SUJO'), 'Anti-griefing bloqueia 2º empréstimo');

// 8. Boss Round proporcional (35% de 2000 = 700) + Rate-Limit de 110ms no Gelo + Desconectado imune
room.settings.bossInterval = 1;
room.startPreparationPhase();
// Fixa chefe determinístico (sem debuff global de gelo/tinta em Vick) para o teste nunca ser flaky!
room.currentBoss = { id: 'chaos_joker', name: 'O CORINGA DO BARALHO', emoji: '🃏' };
assert.strictEqual(room.getPublicState().question, null, 'Pergunta não vaza em PREPARATION');
assert.strictEqual(room.getBossPoolPoints(), 700, 'Pote do Chefe padrão deve ser 35% da meta (700 PTS)');

const kaiqueFx = room.getPlayerEffects(p1Res.player.id);
kaiqueFx.ice = true;
kaiqueFx.iceCleared = false;
room.startQuestionReadingPhase();
assert.ok(room.hitIce(p1Res.player.id).error, 'Não pode quebrar gelo durante leitura');

room.startQuestionPhase();
assert.strictEqual(room.getPublicState().question.correctIndex, null);
assert.ok(room.submitAnswer(p1Res.player.id, 0).error, 'Bloqueado enquanto congelado');

// Testa rate-limit do gelo (2 hits no mesmo milissegundo -> 2º rejeitado!)
assert.strictEqual(room.hitIce(p1Res.player.id).ok, true);
assert.ok(room.hitIce(p1Res.player.id).error, 'Rate-limit de 110ms deve rejeitar loop instantâneo de gelo');

// Simula 4 hits restantes respeitando intervalo
for (let i = 0; i < 4; i++) {
  kaiqueFx.lastIceHitAt = Date.now() - 200;
  assert.strictEqual(room.hitIce(p1Res.player.id).ok, true);
}
assert.strictEqual(kaiqueFx.iceCleared, true);

// Desconecta Kaique -> ele NÃO toma -150 do Chefe por estar desconectado!
const scoreBeforeDisconnect = p1Res.player.score;
p1Res.player.connected = false;

const bossCorrect = room.currentQuestion.correctIndex;
room.submitAnswer(p2Res.player.id, bossCorrect);
room.answers.get(p2Res.player.id).elapsedMs = 100;
room.submitAnswer(bot.id, (bossCorrect + 1) % 4);

assert.strictEqual(room.phase, 'REVEAL', 'Sala encerra sem travar esperando desconectado');
assert.strictEqual(p1Res.player.score, scoreBeforeDisconnect, 'Desconectado fica imune à penalidade passiva do Chefe');
assert.strictEqual(p2Res.player.winStreak, 2, 'Vick manteve streak de 1ª mais rápida x2');

// resetToLobby limpa fantasmas desconectados e zera streaks
room.resetToLobby();
assert.strictEqual(room.players.has(p1Res.player.id), false, 'Fantasma desconectado removido no reset');
assert.strictEqual(p2Res.player.winStreak, 0, 'Streaks zeradas no reset');

// ==================== 9. NOVOS TESTES: TIGRINHO + DUELOS + 2 OU 1 ====================
const p3Res = room.addPlayer({ socketId: 's3', name: 'Carlos', avatar: 'ninja', emoji: '🥷' });
const p4Res = room.addPlayer({ socketId: 's4', name: 'Ana', avatar: 'cat', emoji: '🐱' });
assert.strictEqual(room.startVetoPhase().ok, true);
room.finishVetoPhase(); // vai para PREPARATION

// 9A. Tigrinho no Mercador: faixas, zero fiado, 1 giro/visita, teto aposta 10%, Match Point sem GAME_OVER
room.startMerchantPhase();
const pubTig = room.getPublicState().tigrinho;
assert.ok(pubTig && pubTig.tiers.length === 3, 'Tigrinho deve gerar 3 faixas no Mercador');
assert.ok(pubTig.tiers[0].winChance >= 35 && pubTig.tiers[0].winChance <= 45);
assert.ok(pubTig.tiers[1].winChance >= 20 && pubTig.tiers[1].winChance <= 28);
assert.ok(pubTig.tiers[2].winChance >= 12 && pubTig.tiers[2].winChance <= 18);
assert.ok(pubTig.tiers.every(t => t.multiplier <= 8.0), 'Multiplicador máximo do Tigrinho é 8.0x');

p3Res.player.score = 1950;
p3Res.player.inDebt = true;
assert.ok(room.spinTigrinho(p3Res.player.id, 1, 100).error.includes('NOME SUJO'), 'Bloqueia Tigrinho no fiado');

p3Res.player.inDebt = false;
assert.ok(room.spinTigrinho(p3Res.player.id, 1, 250).error, 'Bloqueia aposta acima de 10% do targetScore (200)');
const spinRes = room.spinTigrinho(p3Res.player.id, 1, 200);
assert.strictEqual(spinRes.ok, true, 'Giro válido no Tigrinho');
assert.strictEqual(room.phase, 'MERCHANT', 'Tigrinho NUNCA dispara GAME_OVER direto (Match Point)');
assert.ok(room.spinTigrinho(p3Res.player.id, 0, 50).error, 'Bloqueia 2º giro na mesma visita');

// 9B. Momento de Duelo fora do baralho: 0 cartas de duelo no deck, seleção anti-snowball e cadência
assert.strictEqual(
  room.deck.catalog.some(c => ['duel_evenodd', 'duel_tictactoe', 'casino_2or1'].includes(c.id)),
  false,
  'Cartas de duelo não existem mais no baralho normal'
);

room.settings.bossInterval = 5;
room.settings.merchantInterval = 4;
room.round = 3;
room.isBossRound = false;
assert.strictEqual(room.shouldTriggerDuelMoment(), true, 'Preset standard dispara Momento de Duelo na R3');

p2Res.player.score = 400; // Vick
p3Res.player.score = 280; // Carlos
p4Res.player.score = 250; // Ana (menor placar entre os mais próximos!)
bot.score = 900;
for (const p of room.players.values()) p.duelCount = 0;

room.startDuelMoment('odd_or_even');
assert.strictEqual(room.phase, 'MINIGAME_BET');
assert.strictEqual(room.getPublicState().miniGame.isDuelMoment, true, 'publicState.miniGame expõe isDuelMoment: true');
assert.strictEqual(room.nextDuelMomentRound, 7, 'Próximo Momento de Duelo agendado para R3 + 4 = R7');
room.round = 2;

// 9C. Jogo da Velha Relâmpago no Momento de Duelo (Deu Velha + Arquibancada 2.5x)
room.miniGame.startMiniGame({
  type: 'tic_tac_toe',
  challengerId: p3Res.player.id,
  defenderId: p4Res.player.id,
  nextPhase: 'PREPARATION',
  triggeredBy: 'DUEL_MOMENT'
});
p3Res.player.score = 300;
p4Res.player.score = 300;
p2Res.player.score = 200;
p2Res.player.inDebt = false;

assert.strictEqual(room.phase, 'MINIGAME_BET');
assert.strictEqual(room.placeMiniGameBet(p3Res.player.id, { amount: 150 }).ok, true);
assert.strictEqual(room.placeMiniGameBet(p2Res.player.id, { pick: 'draw' }).ok, true); // Vick aposta em Deu Velha!
room.miniGame.startPlaySubphase();
assert.strictEqual(room.phase, 'MINIGAME_PLAY');

// Sequência de jogadas que dá Velha: X(0), O(1), X(2), O(4), X(3), O(5), X(7), O(6), X(8)
const drawMoves = [
  [p3Res.player.id, 0], [p4Res.player.id, 1], [p3Res.player.id, 2],
  [p4Res.player.id, 4], [p3Res.player.id, 3], [p4Res.player.id, 5],
  [p3Res.player.id, 7], [p4Res.player.id, 6], [p3Res.player.id, 8]
];
for (const [pid, cell] of drawMoves) {
  assert.strictEqual(room.submitTttMove(pid, cell).ok, true);
}
assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
assert.strictEqual(room.miniGame.active.result.isDraw, true, 'Deve detectar Deu Velha');
assert.strictEqual(p3Res.player.score, 300, 'Aposta devolvida no Deu Velha');
assert.strictEqual(p4Res.player.score, 300, 'Aposta devolvida no Deu Velha');
assert.strictEqual(p2Res.player.score, 275, 'Arquibancada que apostou em Deu Velha ganha +75 PTS (2.5x)!');

// 9D. Dois ou Um (3 participantes -> 1 sozinho leva o pote)
p2Res.player.score = 200;
p3Res.player.score = 200;
p4Res.player.score = 200;
room.miniGame.startMiniGame({ type: 'two_or_one', nextPhase: 'PREPARATION', triggeredBy: 'AUTO_EVENT' });
assert.strictEqual(room.phase, 'MINIGAME_BET');
room.placeMiniGameBet(p2Res.player.id, { amount: 100 });
room.placeMiniGameBet(p3Res.player.id, { amount: 100 });
room.placeMiniGameBet(p4Res.player.id, { amount: 100 });
room.placeMiniGameBet(bot.id, { amount: 0 });
assert.strictEqual(room.phase, 'MINIGAME_PLAY');
room.submitTwoOrOne(p2Res.player.id, 1); // Vick sozinha no 1!
room.submitTwoOrOne(p3Res.player.id, 2);
room.submitTwoOrOne(p4Res.player.id, 2);
assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
assert.strictEqual(room.miniGame.active.result.winnerId, p2Res.player.id, 'Vick ficou sozinha no 1 e venceu');
assert.strictEqual(p2Res.player.score, 450, 'Vick levou 200 PTS dos dois perdedores + 50 PTS bônus da Casa');
assert.strictEqual(p3Res.player.score, 100);
assert.strictEqual(p4Res.player.score, 100);

// ==================== 10. EVENTOS LENDÁRIOS (PAR/ÍMPAR) & CARTAS LENDÁRIAS ====================
// 10A. Slot bônus 6/5 + conversão da 2ª Lendária em +100 PTS + Soulbound no hand_swap
p2Res.player.hand = room.deck.draw(5);
const scoreBeforeLeg = p2Res.player.score;
const aw1 = room.awardLegendaryCard(p2Res.player.id);
assert.ok(aw1.card.isLegendary, 'Deve sortear Carta Lendária');
assert.strictEqual(p2Res.player.hand.length, 6, 'Slot bônus 6/5 sem forçar descarte');
assert.strictEqual(aw1.convertedOld, false);

const aw2 = room.awardLegendaryCard(p2Res.player.id);
assert.strictEqual(aw2.convertedOld, true, '2ª Lendária converte a antiga em +100 PTS');
assert.strictEqual(p2Res.player.hand.length, 6, 'Mantém máximo 1 Lendária (6/5)');
assert.strictEqual(p2Res.player.score, scoreBeforeLeg + 100, 'Conversão da Lendária antiga dá +100 PTS');

// Soulbound no hand_swap: a Carta Lendária de Vick NUNCA sai da mão dela!
const legIdBeforeSwap = p2Res.player.hand.find(c => c.isLegendary).instanceId;
room.startPreparationPhase();
p3Res.player.hand = [room.deck.createInstance(room.deck.catalog.find(c => c.id === 'hand_swap'))];
p4Res.player.hand = room.deck.draw(2);
room.playCard(p3Res.player.id, p3Res.player.hand[0].instanceId);
assert.ok(
  p2Res.player.hand.some(c => c.instanceId === legIdBeforeSwap),
  'Carta Lendária é Soulbound e nunca é trocada no Troca-Troca!'
);

// 10B. Oráculo Supremo bloqueia Dobro ou Nada + Assalto ao Banco respeita teto 15% (300 no standard)
room.startPreparationPhase();
const supOracleDef = room.deck.legendaryCatalog.find(c => c.id === 'legend_supreme_oracle');
const heistDef = room.deck.legendaryCatalog.find(c => c.id === 'legend_bank_heist');
const doubleDef = room.deck.catalog.find(c => c.id === 'double_points');

p3Res.player.hand = [
  room.deck.createInstance(supOracleDef),
  room.deck.createInstance(doubleDef),
  room.deck.createInstance(heistDef)
];
assert.strictEqual(room.playCard(p3Res.player.id, p3Res.player.hand[0].instanceId).ok, true);
assert.ok(room.playCard(p3Res.player.id, p3Res.player.hand[0].instanceId).error, 'Oráculo Supremo bloqueia Dobro ou Nada');

p4Res.player.score = 3000;
const p3BeforeHeist = p3Res.player.score;
assert.strictEqual(room.playCard(p3Res.player.id, p3Res.player.hand[1].instanceId, p4Res.player.id).ok, true);
assert.strictEqual(p3Res.player.score - p3BeforeHeist, 300, 'Assalto ao Banco respeita teto de 15% do targetScore (300)');

// 10C. Bolinha 0–100 (bloqueia gap > 30 e entrega Carta Lendária)
room.miniGame.startMiniGame({ type: 'range_ball', nextPhase: 'PREPARATION', triggeredBy: 'LEGENDARY_EVENT' });
assert.strictEqual(room.phase, 'MINIGAME_PLAY', 'Evento Lendário pula direto para MINIGAME_PLAY');
assert.ok(room.submitRangeBall(p2Res.player.id, 0, 50).error, 'Gap > 30 deve ser rejeitado');
assert.strictEqual(room.submitRangeBall(p2Res.player.id, 10, 20).ok, true);
assert.strictEqual(room.submitRangeBall(p3Res.player.id, 30, 55).ok, true);
assert.strictEqual(room.submitRangeBall(p4Res.player.id, 60, 80).ok, true);
assert.strictEqual(room.submitRangeBall(bot.id, 80, 100).ok, true);
assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
assert.ok(room.miniGame.active.result.winnerId, 'Bolinha 0–100 sempre define um vencedor da Lendária');

// 10D. PPT MD3 em sala PAR (4 jogadores -> 2 mesas simultâneas)
room.miniGame.startMiniGame({ type: 'rps_md3', nextPhase: 'PREPARATION', triggeredBy: 'LEGENDARY_EVENT' });
assert.strictEqual(room.miniGame.active.matches.length, 2, '4 jogadores formam 2 mesas simultâneas de PPT MD3');
const [m0, m1] = room.miniGame.active.matches;
// Mão 1 e Mão 2: p1 vence 2x com rock vs scissors
for (let r = 0; r < 2; r++) {
  room.submitRps(m0.p1, 'rock');
  room.submitRps(m0.p2, 'scissors');
  room.submitRps(m1.p1, 'paper');
  room.submitRps(m1.p2, 'rock');
}
assert.strictEqual(room.phase, 'MINIGAME_REVEAL', 'PPT MD3 encerra ao atingir 2 vitórias nas mesas');

// 10E. Relógio Cego, Menor Número Único e Cofres Explosivos
room.miniGame.startMiniGame({ type: 'blind_clock', nextPhase: 'PREPARATION', triggeredBy: 'LEGENDARY_EVENT' });
room.miniGame.active.startedAt = Date.now() - 5000;
room.submitBlindClock(p2Res.player.id);
room.miniGame.resolveBlindClock();
assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
assert.strictEqual(room.miniGame.active.result.winnerId, p2Res.player.id, 'Quem cravou 5.00s vence Relógio Cego');

room.miniGame.startMiniGame({ type: 'lowest_unique', nextPhase: 'PREPARATION', triggeredBy: 'LEGENDARY_EVENT' });
room.submitLowestUnique(p2Res.player.id, 1);
room.submitLowestUnique(p3Res.player.id, 1); // Anulam o 1!
room.submitLowestUnique(p4Res.player.id, 2); // 2 é o menor único!
room.submitLowestUnique(bot.id, 5);
assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
assert.strictEqual(room.miniGame.active.result.winnerId, p4Res.player.id, 'Menor Número Único deve escolher o 2');

room.miniGame.startMiniGame({ type: 'bomb_vaults', nextPhase: 'PREPARATION', triggeredBy: 'LEGENDARY_EVENT' });
const treasureIdx = room.miniGame.active.vaults.indexOf('treasure');
const bombIdx = room.miniGame.active.vaults.indexOf('bomb');
p3Res.player.score = 200;
p3Res.player.inDebt = false;
room.submitBombVault(p2Res.player.id, treasureIdx);
room.submitBombVault(p3Res.player.id, bombIdx);
room.miniGame.resolveBombVaults();
assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
assert.strictEqual(room.miniGame.active.result.winnerId, p2Res.player.id, 'Quem achou o Baú leva Lendária');
assert.strictEqual(p3Res.player.score, 150, 'Quem abriu Bomba perde -50 PTS');

// ==================== 11. 9 CHEFES COM PODERES ESPECIAIS & ANTI-REPETIÇÃO ====================
room.usedBossIds = [];
const seenBosses = new Set();
for (let i = 0; i < 9; i++) {
  seenBosses.add(room.pickNextBoss().id);
}
assert.strictEqual(seenBosses.size, 9, 'pickNextBoss deve percorrer os 9 chefes (incluindo Coruja Roxa) sem repetir');

// 11A. Dragão da Inflação (40% pote = 800 no standard, erro -200)
room.settings.bossInterval = 1;
room.startPreparationPhase();
room.isBossRound = true;
room.currentBoss = { id: 'inflation_dragon', name: 'Dragão', emoji: '🐉' };
assert.strictEqual(room.getBossPoolPoints(), 800, 'Dragão da Inflação tem pote de 40% (800 PTS)');

// 11B. Polvo dos Prazos (tempo -35%, piso mínimo 7s mesmo com half_time)
room.currentBoss = { id: 'deadline_octopus', name: 'Polvo', emoji: '🐙' };
assert.strictEqual(room.getEffectiveQuestionTime(null), 13, 'Polvo corta 20s em 35% -> 13s');
assert.strictEqual(room.getEffectiveQuestionTime({ halfTime: true }), 7, 'Polvo + half_time respeita piso de 7s');

// 11C. Yeti (congela sem imunidade; diplomaticImmunity protege!)
room.startPreparationPhase();
room.isBossRound = true;
room.currentBoss = { id: 'yeti_freeze', name: 'Yeti', emoji: '🥶' };
room.getPlayerEffects(p2Res.player.id).diplomaticImmunity = true;
room.startQuestionReadingPhase();
room.startQuestionPhase();
assert.strictEqual(room.getPlayerEffects(p2Res.player.id).ice, false, 'Imunidade Diplomática protege contra Yeti');
assert.strictEqual(room.getPlayerEffects(p3Res.player.id).ice, true, 'Yeti congela jogador sem imunidade');

// 11D. Magnata do Cassino: errar perde -150 PTS + 1 carta normal (NUNCA Lendária!)
room.startPreparationPhase();
room.isBossRound = true;
room.currentBoss = { id: 'casino_tycoon', name: 'Magnata', emoji: '🎰' };
p3Res.player.score = 500;
p3Res.player.hand = [room.deck.drawLegendary(), ...room.deck.draw(1)]; // 1 Lendária + 1 Normal
room.startQuestionReadingPhase();
room.startQuestionPhase();
const wrongAns = (room.currentQuestion.correctIndex + 1) % 4;
room.submitAnswer(p3Res.player.id, wrongAns);
room.finishQuestionPhase();
assert.strictEqual(p3Res.player.score, 350, 'Magnata tira -150 PTS no erro');
assert.strictEqual(p3Res.player.hand.length, 1, 'Magnata descarta 1 carta normal');
assert.strictEqual(p3Res.player.hand[0].isLegendary, true, 'Magnata NUNCA descarta Carta Lendária (Soulbound)');

// ==================== 12. TORRE DE BABEL & CHEFE CORUJA ROXA (I18N O(1)) ====================
const availLangs = room.questionBank.getAvailableForeignLanguages();
assert.ok(availLangs.length >= 2, `Deve carregar idiomas estrangeiros dinamicamente (carregados: ${availLangs.join(', ')})`);

// 12A. Carta Torre de Babel (traduz pergunta da vítima + embaralha opções)
room.settings.bossInterval = 99;
room.startPreparationPhase();
const translatableQuestion = room.questionBank.allQuestions[1];
room.currentQuestion = translatableQuestion;
const babelDef = room.deck.catalog.find(c => c.id === 'babel_curse');
assert.ok(babelDef && babelDef.cost === 130 && babelDef.copies === 3, 'Torre de Babel calibrada (130 PTS, 3 cópias)');
p2Res.player.hand = [room.deck.createInstance(babelDef)];
assert.strictEqual(room.playCard(p2Res.player.id, p2Res.player.hand[0].instanceId, p3Res.player.id).ok, true);
room.startQuestionReadingPhase();
room.startQuestionPhase();
const p3Priv = room.getPrivateState(p3Res.player.id);
assert.ok(p3Priv.questionOverride && p3Priv.questionOverride.reason === 'babel', 'Vítima da Torre de Babel recebe questionOverride traduzido');
assert.notStrictEqual(p3Priv.questionOverride.langMeta.code, 'pt', 'Idioma da Torre de Babel deve ser estrangeiro');
assert.ok(Array.isArray(p3Priv.effects.shakyOrder), 'Torre de Babel embaralha botões no celular para evitar cola do telão');

// 12B. Chefe Coruja Roxa (Telão em outro idioma, Imunidade vê PT-BR, acerto no idioma estrangeiro dá +50 Ofensiva Mantida)
room.startPreparationPhase();
room.isBossRound = true;
room.currentBoss = { id: 'purple_owl', name: 'A CORUJA ROXA DO DUOLINGO', emoji: '🦉' };
room.currentQuestion = translatableQuestion;
room.getPlayerEffects(p2Res.player.id).diplomaticImmunity = true; // Vick vê em PT-BR
room.startQuestionReadingPhase();
room.startQuestionPhase();
const owlPub = room.getPublicState();
assert.strictEqual(owlPub.question.isBossTranslated, true, 'Telão da Coruja Roxa sai em idioma estrangeiro');
assert.notStrictEqual(owlPub.question.langMeta.code, 'pt');
const vickPrivOwl = room.getPrivateState(p2Res.player.id);
assert.strictEqual(vickPrivOwl.questionOverride?.reason, 'immunity', 'Imunidade Diplomática vê Coruja Roxa em PT-BR');
assert.strictEqual(vickPrivOwl.questionOverride?.langMeta?.code, 'pt');

const owlCorrect = room.currentQuestion.correctIndex;
room.submitAnswer(p2Res.player.id, owlCorrect);
room.submitAnswer(p3Res.player.id, owlCorrect);
room.finishQuestionPhase();
const p3Reveal = room.lastReveal.breakdown.find(b => b.playerId === p3Res.player.id);
const p2Reveal = room.lastReveal.breakdown.find(b => b.playerId === p2Res.player.id);
assert.ok(p3Reveal.notes.some(n => n.includes('Ofensiva Mantida')), 'Quem acertou no idioma estrangeiro ganha +50 Ofensiva Mantida');
assert.ok(!p2Reveal.notes.some(n => n.includes('Ofensiva Mantida')), 'Quem usou imunidade (PT-BR) não ganha bônus extra de idioma');

manager.destroyRoom(room.code);
console.log('✅ TODOS OS TESTES (INCLUINDO TORRE DE BABEL E CHEFE CORUJA ROXA I18N) PASSARAM COM SUCESSO!');
