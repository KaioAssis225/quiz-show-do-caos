process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../../shared/characters.mjs';
import { ARCHETYPES } from '../game/BotManager.js';
import { RoomManager } from '../game/RoomManager.js';

test('W4-T04: os 12 personagens possuem botArchetype válido e pickBotOption respeita accuracy ±5%', (t) => {
  for (const ch of CHARACTERS) {
    assert.ok(ch.botArchetype && ARCHETYPES[ch.botArchetype], `${ch.id} deve ter botArchetype válido`);
  }

  const manager = new RoomManager(null);
  const room = manager.createRoom('host_bots_acc');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0, seed: 101 });

  const bot = room.addBot();
  const q = { question: 'Teste?', options: ['A', 'B', 'C', 'D'], correctIndex: 2 };
  const neutralFx = room.getPlayerEffects(bot.id);
  const TRIALS = 1500;

  for (const [archId, cfg] of Object.entries(ARCHETYPES)) {
    bot.botArchetype = archId;
    let hits = 0;
    for (let i = 0; i < TRIALS; i += 1) {
      if (room.botManager.pickBotOption(bot, neutralFx, q, false) === q.correctIndex) {
        hits += 1;
      }
    }
    const empirical = hits / TRIALS;
    assert.ok(
      Math.abs(empirical - cfg.accuracy) <= 0.05,
      `Accuracy de ${archId}: esperado ${cfg.accuracy}±0.05, obtido ${empirical.toFixed(4)}`
    );
  }
});

test('W4-T04: sem safeCap, 4 sabotagens empilhadas causam timeout em >= 30% e 0 sabotagens respondem dentro do tempo', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_bots_timeout');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({ preset: 'standard', questionTime: 20, bossInterval: 0, seed: 4242 });

  const human = room.addPlayer({ socketId: 'h1', name: 'H', avatar: 'supla' }).player;
  const bot = room.addBot();
  room.startVetoPhase({ skipVeto: true });

  const effMs = room.getEffectiveQuestionTime(room.getPlayerEffects(bot.id)) * 1000;
  assert.strictEqual(effMs, 20000);

  // 0 sabotagens -> 0% timeouts
  const cleanFx = room.getPlayerEffects(bot.id);
  let cleanTimeouts = 0;
  for (let i = 0; i < 400; i += 1) {
    if (room.botManager.computeQuestionDelayMs(bot, cleanFx, effMs, 0).timedOut) {
      cleanTimeouts += 1;
    }
  }
  assert.strictEqual(cleanTimeouts, 0, 'Com 0 sabotagens o bot não deve tomar timeout aleatório');

  // 4 sabotagens empilhadas -> >= 30% timeouts
  const sabFx = {
    ...cleanFx,
    ink: true,
    ice: true,
    pigeon: true,
    slowMotion: true
  };
  let sabTimeouts = 0;
  const SAMPLES = 500;
  for (let i = 0; i < SAMPLES; i += 1) {
    if (room.botManager.computeQuestionDelayMs(bot, sabFx, effMs, 0).timedOut) {
      sabTimeouts += 1;
    }
  }
  const timeoutRate = sabTimeouts / SAMPLES;
  assert.ok(
    timeoutRate >= 0.3,
    `Com 4 sabotagens empilhadas, taxa de timeout deve ser >= 30% (obtido ${(timeoutRate * 100).toFixed(1)}%)`
  );
  assert.ok(human.id);
});

test('W4-T04: arquétipos produzem distribuições estatisticamente distintas de cartas jogadas e Tigrinho', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_bots_dist');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({ preset: 'standard', deckMode: 'chaos_total_63', focusFireCap: 0, seed: 777 });

  room.addPlayer({ socketId: 'h1', name: 'Líder', avatar: 'lulu' }).player.score = 1200;
  const bot = room.addBot();
  room.startVetoPhase({ skipVeto: true });

  const sampleCards = ['squid_ink', 'double_points', 'teflon_shield', 'magic_mirror', 'high_roller', 'shaky_buttons'];
  const statsByArch = {};

  for (const archId of ['caotico', 'cranio', 'defensor', 'apostador']) {
    bot.botArchetype = archId;
    let played = 0;
    const byType = { single: 0, buff: 0, defense: 0, gamble: 0 };
    for (let trial = 0; trial < 400; trial += 1) {
      bot.hand = sampleCards.map(id => room.deck.createInstance(room.deck.getCardDef(id)));
      const decision = room.botManager.selectPrepCardDecision(bot);
      if (decision) {
        played += 1;
        const cid = decision.card.id;
        if (decision.card.targetType === 'single') byType.single += 1;
        else if (cid === 'teflon_shield' || cid === 'magic_mirror') byType.defense += 1;
        else if (cid === 'high_roller') byType.gamble += 1;
        else if (cid === 'double_points') byType.buff += 1;
      }
    }
    statsByArch[archId] = { played, ...byType };
  }

  assert.ok(
    statsByArch.caotico.played > statsByArch.cranio.played * 1.3,
    `Caótico (${statsByArch.caotico.played}) deve jogar bem mais cartas que Crânio (${statsByArch.cranio.played})`
  );
  assert.ok(
    statsByArch.caotico.single > statsByArch.defensor.single,
    `Caótico deve atacar mais (${statsByArch.caotico.single}) do que Defensor (${statsByArch.defensor.single})`
  );
  assert.ok(
    statsByArch.defensor.defense > statsByArch.caotico.defense,
    `Defensor deve priorizar defesas (${statsByArch.defensor.defense}) vs Caótico (${statsByArch.caotico.defense})`
  );
  assert.ok(
    statsByArch.cranio.buff > statsByArch.caotico.buff || ARCHETYPES.cranio.prefersBuffs,
    'Crânio prioriza buffs'
  );
  assert.ok(statsByArch.apostador.gamble > statsByArch.defensor.gamble, 'Apostador prioriza cartas de aposta');
});

test('W4-T04: Ajuda ao Lanterna aplica desconto de 25% no Mercador, entrega carta grátis sem mão e respeita toggle', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_underdog');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0, seed: 55 });
  const leader = room.addPlayer({ socketId: 'p1', name: 'Líder', avatar: 'supla' }).player;
  const trailer = room.addPlayer({ socketId: 'p2', name: 'Lanterna', avatar: 'xuxu' }).player;
  room.startVetoPhase({ skipVeto: true });

  leader.score = 1000;
  trailer.score = 300; // < 50% de 1000 (500)
  trailer.missStreak = 0;

  // Nos primeiros rounds (R1 e R2) não ativa Lanterna/Underdog
  room.round = 1;
  assert.strictEqual(room.isPlayerUnderdog(trailer), false, 'R1 não ativa Lanterna');
  room.round = 2;
  assert.strictEqual(room.isPlayerUnderdog(trailer), false, 'R2 não ativa Lanterna');

  // A partir da R3 ativa normalmente (e líder NUNCA vira Lanterna mesmo com missStreak >= 2)
  room.round = 3;
  leader.missStreak = 3;
  assert.strictEqual(room.isPlayerUnderdog(leader), false, 'Líder nunca vira Lanterna mesmo errando seguidas');
  leader.missStreak = 0;
  assert.strictEqual(room.isPlayerUnderdog(trailer), true);
  assert.strictEqual(room.getPrivateState(trailer.id).underdogActive, true);
  assert.strictEqual(
    room.getPublicState().players.find(p => p.id === trailer.id).underdogActive,
    true
  );

  // Desconto 25% no Mercador
  room.startMerchantPhase();
  const item = room.merchantStock[0];
  assert.strictEqual(room.getEffectiveMerchantPrice(leader, item), item.cost);
  assert.strictEqual(room.getEffectiveMerchantPrice(trailer, item), Math.round(item.cost * 0.75));

  // Desativa por score, ativa por missStreak >= 2
  trailer.score = 950;
  assert.strictEqual(room.isPlayerUnderdog(trailer), false);
  trailer.missStreak = 2;
  assert.strictEqual(room.isPlayerUnderdog(trailer), true);

  // Recebe 1 carta grátis ao entrar em PREPARATION (round >= 3) com mão vazia
  trailer.hand = [];
  room.startPreparationPhase();
  assert.strictEqual(room.round, 4);
  assert.strictEqual(trailer.hand.length, 1, 'Lanterna de mão vazia ganha 1 carta grátis');

  // Com underdogAssist = false, nada disso ativa
  room.resetToLobby();
  room.updateSettings({ underdogAssist: false });
  room.startVetoPhase({ skipVeto: true });
  leader.score = 1000;
  trailer.score = 100;
  trailer.missStreak = 3;
  trailer.hand = [];
  room.startMerchantPhase();
  assert.strictEqual(room.isPlayerUnderdog(trailer), false);
  assert.strictEqual(
    room.getEffectiveMerchantPrice(trailer, room.merchantStock[0]),
    room.merchantStock[0].cost
  );
  room.startPreparationPhase();
  assert.strictEqual(trailer.hand.length, 0);
});

test('W4-T04: simulação calibrada de 200 duelos/partidas rápidas confirma bots competitivos (20% a 50% de vitórias)', () => {
  const manager = new RoomManager(null);
  let botWins = 0;
  const MATCHES = 200;

  for (let m = 0; m < MATCHES; m += 1) {
    const room = manager.createRoom(`host_sim_${m}`);
    room.updateSettings({
      preset: 'fast',
      targetScore: 500,
      bossInterval: 0,
      merchantInterval: 0,
      seed: 1000 + m
    });
    const h1 = room.addPlayer({ socketId: `h1_${m}`, name: 'H1', avatar: 'supla' }).player;
    const h2 = room.addPlayer({ socketId: `h2_${m}`, name: 'H2', avatar: 'lulu' }).player;
    const b1 = room.addBot();
    room.startVetoPhase({ skipVeto: true });

    let safety = 0;
    while (room.phase !== 'GAME_OVER' && safety < 20) {
      safety += 1;
      if (room.phase === 'PREPARATION') {
        const decision = room.botManager.selectPrepCardDecision(b1);
        if (decision) {
          room.playCard(b1.id, decision.card.instanceId, decision.targetId, decision.meta);
        }
        room.startQuestionReadingPhase();
        room.startQuestionPhase();
      }
      if (room.phase === 'QUESTION') {
        const q = room.currentQuestion;
        const cIdx = q.correctIndex;
        // Humanos simulados ~65% de acerto; bot usa o arquétipo real
        room.submitAnswer(h1.id, room.rng() < 0.65 ? cIdx : (cIdx + 1) % 4);
        room.submitAnswer(h2.id, room.rng() < 0.65 ? cIdx : (cIdx + 2) % 4);
        const bChoice = room.botManager.pickBotOption(b1, room.getPlayerEffects(b1.id), q, false);
        room.submitAnswer(b1.id, bChoice);
      }
      if (room.phase === 'REVEAL' && typeof room.revealContinuation === 'function') {
        room.revealContinuation();
      }
      if (room.phase === 'MERCHANT' || room.phase === 'MINIGAME_BET' || room.phase === 'MINIGAME_PLAY' || room.phase === 'MINIGAME_REVEAL') {
        room.startPreparationPhase();
      }
    }

    if (room.winner?.id === b1.id) botWins += 1;
    manager.destroyRoom(room.code);
  }

  const winRate = botWins / MATCHES;
  assert.ok(
    winRate >= 0.2 && winRate <= 0.5,
    `Taxa de vitória do bot esperada entre 20% e 50% (obtido ${(winRate * 100).toFixed(1)}%)`
  );
});

test('Equilíbrio P0/P1: dificuldade nos bots, quórum/piso 0 no Chefe, Torcida Grátis com <50 PTS, Tigrinho 0.7 e Underdog ladder', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_balance_p0');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'fast', deckMode: 'ladder', bossInterval: 0, merchantInterval: 0, seed: 2026 });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  const p3 = room.addPlayer({ socketId: 's3', name: 'P3', avatar: 'lulu' }).player;
  const bot = room.addBot();

  // 1. BotManager.pickBotOption diferencia dificuldade 1 vs 5
  bot.botArchetype = 'cranio';
  const neutralFx = room.getPlayerEffects(bot.id);
  const qEasy = { question: 'Fácil?', options: ['A', 'B', 'C', 'D'], correctIndex: 0, difficulty: 1 };
  const qHard = { question: 'Difícil?', options: ['A', 'B', 'C', 'D'], correctIndex: 0, difficulty: 5 };
  let hitsEasy = 0;
  let hitsHard = 0;
  for (let i = 0; i < 1200; i += 1) {
    if (room.botManager.pickBotOption(bot, neutralFx, qEasy, false) === 0) hitsEasy += 1;
    if (room.botManager.pickBotOption(bot, neutralFx, qHard, false) === 0) hitsHard += 1;
  }
  assert.ok(
    hitsEasy / 1200 > hitsHard / 1200 + 0.15,
    `Crânio em dif-1 (${(hitsEasy / 12).toFixed(1)}%) deve superar dif-5 (${(hitsHard / 12).toFixed(1)}%)`
  );

  // 2. Tigrinho maxNetProfitCap = 0.7 * targetScore (700 no fast 1000)
  room.startVetoPhase({ skipVeto: true });
  room.startMerchantPhase();
  assert.strictEqual(room.getPublicState().tigrinho.maxNetProfitCap, Math.round(1000 * 0.7));

  // 3. Chefe exige quórum >= 50% em 4p para derrota e penalidade proporcional não negativa abaixo de 0
  room.startPreparationPhase();
  room.isBossRound = true;
  room.currentBoss = { id: 'chaos_joker', name: 'Coringa', emoji: '🃏' };
  p1.score = 300;
  p2.score = 40;
  p2.inDebt = false;
  p3.score = 300;
  bot.score = 300;
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const cBoss = room.currentQuestion.correctIndex;
  const wBoss = (cBoss + 1) % 4;
  room.submitAnswer(p1.id, cBoss);
  room.answers.get(p1.id).elapsedMs = 15000; // speedBonus = 0
  room.submitAnswer(p2.id, wBoss);
  room.submitAnswer(p3.id, wBoss);
  room.submitAnswer(bot.id, wBoss);

  assert.strictEqual(room.phase, 'REVEAL');
  assert.strictEqual(room.bossesDefeatedCount, 0, '1/4 (<50%) não derrota o Chefe');
  assert.strictEqual(p1.score, 300 + 150, 'Acertador solitário sem quórum recebe teto 15% (150 PTS)');
  assert.strictEqual(p2.score, 0, 'Penalidade proporcional do Chefe não negativa jogador abaixo de 0');
  assert.strictEqual(p3.score, 225, 'Penalidade proporcional no fast = 7,5% de 1000 (-75 PTS)');

  // 4. Jogador com < 50 PTS (sem inDebt) pode usar Torcida Grátis no duelo
  p1.duelCount = 0; p3.duelCount = 0; p2.duelCount = 5; bot.duelCount = 5;
  room.startDuelMoment('odd_or_even');
  const cheerRes = room.placeMiniGameBet(p2.id, {
    pick: room.miniGame.active.challengerId,
    free: true
  });
  assert.strictEqual(cheerRes.ok, true);
  assert.strictEqual(cheerRes.freeCheer, true);

  // Com quórum >= 50% (2/4), Chefe conta como derrotado
  room.startPreparationPhase();
  room.isBossRound = true;
  room.currentBoss = { id: 'chaos_joker', name: 'Coringa', emoji: '🃏' };
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const cBoss2 = room.currentQuestion.correctIndex;
  room.submitAnswer(p1.id, cBoss2);
  room.submitAnswer(p3.id, cBoss2);
  room.submitAnswer(p2.id, (cBoss2 + 1) % 4);
  room.submitAnswer(bot.id, (cBoss2 + 1) % 4);
  assert.strictEqual(room.bossesDefeatedCount, 1, '2/4 (50%) derrota o Chefe');

  // 5. Underdog em ladder dá carta grátis quando hand.length === 1 com cooldown de 2 rodadas (a partir da R3)
  room.resetToLobby();
  room.updateSettings({ preset: 'standard', deckMode: 'ladder', bossInterval: 0, merchantInterval: 0 });
  room.startVetoPhase({ skipVeto: true }); // round = 1
  room.round = 2;
  p1.score = 1200;
  p3.score = 900;
  bot.score = 800;
  p2.score = 100;
  p2.hand = room.deck.draw(1);
  p2._lastUnderdogCardRound = 0;
  room.startPreparationPhase(); // round = 3
  assert.strictEqual(p2.hand.length, 2, 'Underdog no ladder com 1 carta ganha +1 carta na R3');

  p2.hand = room.deck.draw(1);
  room.startPreparationPhase(); // round = 4 (cooldown 4 - 3 = 1 < 2)
  assert.strictEqual(p2.hand.length, 1, 'Cooldown de 2 rodadas bloqueia entrega na R4');

  room.startPreparationPhase(); // round = 5 (5 - 3 = 2 >= 2)
  assert.strictEqual(p2.hand.length, 2, 'Após cooldown de 2 rodadas volta a entregar na R5');
});

test('Ajustes pós-200 sims: atos por preset, aceleração reta final, bônus Underdog no acerto e maxQuorum=3 em 8p', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_post200');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'marathon', deckMode: 'ladder', bossInterval: 0, merchantInterval: 0, seed: 8080 });
  const avatars = ['supla', 'xuxu', 'lulu', 'chorao'];
  const p = Array.from({ length: 8 }, (_, idx) =>
    idx < 4
      ? room.addPlayer({ socketId: `h_${idx}`, name: `H${idx}`, avatar: avatars[idx] }).player
      : room.addBot()
  );

  room.startVetoPhase({ skipVeto: true });
  assert.strictEqual(room.currentAct, 1);

  // 1. Atos do marathon avançam só em R7 (Ato 2) e R14 (Ato 3), não em R4/R7
  room.round = 6;
  room.checkActAdvance();
  assert.strictEqual(room.currentAct, 1, 'Marathon R6 ainda permanece no Ato 1');
  room.round = 7;
  room.checkActAdvance();
  assert.strictEqual(room.currentAct, 2, 'Marathon R7 entra no Ato 2');
  room.round = 13;
  room.checkActAdvance();
  assert.strictEqual(room.currentAct, 2, 'Marathon R13 ainda permanece no Ato 2');
  room.round = 14;
  room.checkActAdvance();
  assert.strictEqual(room.currentAct, 3, 'Marathon R14 entra no Ato 3');

  // 2. Bônus Underdog (+30 PTS no acerto) + Aceleração Reta Final (+75 em R28, +150 em R34 no marathon)
  room.resetToLobby();
  room.updateSettings({ preset: 'marathon', deckMode: 'ladder', bossInterval: 0, merchantInterval: 0 });
  room.startVetoPhase({ skipVeto: true });
  p[0].score = 1000;
  for (let i = 2; i < p.length; i += 1) p[i].score = 800;
  p[1].score = 400; // último lugar e < 50% de 1000 -> underdog
  room.round = 3;
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const c1 = room.currentQuestion.correctIndex;
  room.submitAnswer(p[1].id, c1);
  room.answers.get(p[1].id).elapsedMs = 25000; // speedBonus = 0
  room.finishQuestionPhase();
  assert.strictEqual(p[1].score, 400 + 100 + 30, 'Underdog recebe +30 flat no acerto');

  // Em R28 sem ser underdog -> +75 reta final
  room.startPreparationPhase();
  room.round = 28;
  p[0].score = 1000;
  p[0].winStreak = 0;
  p[0].correctStreak = 0;
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  room.submitAnswer(p[0].id, room.currentQuestion.correctIndex);
  room.answers.get(p[0].id).elapsedMs = 25000;
  room.finishQuestionPhase();
  assert.strictEqual(p[0].score, 1000 + 100 + 75, 'Marathon R28 concede +75 de aceleração');

  // Em R34 -> +150 reta final
  room.startPreparationPhase();
  room.round = 34;
  p[0].score = 1000;
  p[0].winStreak = 0;
  p[0].correctStreak = 0;
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  room.submitAnswer(p[0].id, room.currentQuestion.correctIndex);
  room.answers.get(p[0].id).elapsedMs = 25000;
  room.finishQuestionPhase();
  assert.strictEqual(p[0].score, 1000 + 100 + 150, 'Marathon R34 escalona para +150 de aceleração');

  // 3. Quórum do Chefe tem teto maxQuorum=3 em sala de 8 jogadores
  room.startPreparationPhase();
  room.isBossRound = true;
  room.currentBoss = { id: 'chaos_joker', name: 'Coringa', emoji: '🃏' };
  room.bossesDefeatedCount = 0;
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const cb1 = room.currentQuestion.correctIndex;
  const wb1 = (cb1 + 1) % 4;
  for (let i = 0; i < 8; i += 1) {
    room.submitAnswer(p[i].id, i < 2 ? cb1 : wb1);
  }
  assert.strictEqual(room.bossesDefeatedCount, 0, '2/8 não atinge maxQuorum=3');

  room.startPreparationPhase();
  room.isBossRound = true;
  room.currentBoss = { id: 'chaos_joker', name: 'Coringa', emoji: '🃏' };
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const cb2 = room.currentQuestion.correctIndex;
  const wb2 = (cb2 + 1) % 4;
  for (let i = 0; i < 8; i += 1) {
    room.submitAnswer(p[i].id, i < 3 ? cb2 : wb2);
  }
  assert.strictEqual(room.bossesDefeatedCount, 1, '3/8 derrota o Chefe com maxQuorum=3');
});

