process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { nextSegments, PRESETS } from '../game/GameRoom.js';
import { RoomManager } from '../game/RoomManager.js';
import { attachSocketHandlers, roomManager as serverRoomManager } from '../server.js';

function createMockSocket(id) {
  const emitter = new EventEmitter();
  emitter.id = id;
  emitter.data = {};
  emitter.join = () => {};
  return emitter;
}

test('botão Pronto (player:ready) ignora bots e encerra PREPARATION e MERCHANT ao último humano ficar pronto', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', deckMode: 'chaos_total_63' });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  const bot = room.addBot();

  room.startVetoPhase();
  room.finishVetoPhase();
  assert.strictEqual(room.phase, 'PREPARATION');

  // Bot não pode marcar pronto
  assert.ok(room.markReady(bot.id).error);
  assert.strictEqual(room.getPublicState().readyTotal, 2);
  assert.strictEqual(room.getPublicState().readyCount, 0);

  assert.strictEqual(room.markReady(p1.id).ok, true);
  assert.strictEqual(room.phase, 'PREPARATION');
  assert.strictEqual(room.getPublicState().readyCount, 1);

  assert.strictEqual(room.markReady(p2.id).ok, true);
  assert.strictEqual(room.phase, 'QUESTION_READING', 'Último humano pronto encerra PREPARATION imediatamente');

  // Também funciona em MERCHANT
  room.startMerchantPhase();
  assert.strictEqual(room.phase, 'MERCHANT');
  assert.strictEqual(room.markReady(p1.id).ok, true);
  assert.strictEqual(room.phase, 'MERCHANT');
  assert.strictEqual(room.markReady(p2.id).ok, true);
  assert.strictEqual(room.phase, 'PREPARATION', 'Último humano pronto encerra MERCHANT imediatamente');
});

test('PREPARATION usa 3s quando nenhum humano conectado tem cartas jogáveis', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.after(() => t.mock.timers.reset());

  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', prepTime: 15, bossInterval: 0, merchantInterval: 0 });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  room.startVetoPhase();
  room.finishVetoPhase();

  // Esvazia mãos (e testa carta não-jogável hot_streak com streak=0)
  p1.hand = [];
  p2.hand = [room.deck.createInstance(room.deck.getCardDef('hot_streak'))];
  p2.correctStreak = 0;

  room.startPreparationPhase();
  assert.strictEqual(room.phase, 'PREPARATION');
  const remaining = room.phaseEndTime - Date.now();
  assert.strictEqual(remaining, 3000, 'prepTime efetivo cai para 3s sem cartas jogáveis');

  t.mock.timers.tick(3050);
  assert.strictEqual(room.phase, 'QUESTION_READING');
});

test('MERCHANT fecha em 2s após estoque vendido e respeita giro do Tigrinho pendente', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.after(() => t.mock.timers.reset());

  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', bossInterval: 0 });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  room.startVetoPhase();
  room.finishVetoPhase();

  // Caso 1: sem Tigrinho pendente -> fecha em 2s ao vender tudo
  room.startMerchantPhase();
  p1.score = 1000;
  p2.score = 1000;
  p1.hand = [];
  p2.hand = [];
  for (const item of room.merchantStock) {
    assert.strictEqual(room.buyMerchantCard(p1.id, item.stockId).ok, true);
  }
  assert.strictEqual(room.phase, 'MERCHANT');
  t.mock.timers.tick(2050);
  assert.strictEqual(room.phase, 'PREPARATION', 'Loja fechou 2s após esgotar estoque');

  // Caso 2: Tigrinho girando -> espera giro (3.2s) antes de fechar 2s depois
  room.startMerchantPhase();
  p1.score = 1000;
  p2.score = 1000;
  p1.hand = [];
  p2.hand = [];
  assert.strictEqual(room.spinTigrinho(p1.id, 1, 50).ok, true);
  for (const item of room.merchantStock) {
    assert.strictEqual(room.buyMerchantCard(p2.id, item.stockId).ok, true);
  }
  t.mock.timers.tick(2500);
  assert.strictEqual(room.phase, 'MERCHANT', 'Não fecha enquanto roleta do Tigrinho ainda gira');
  t.mock.timers.tick(1000); // 3500ms -> spin terminou -> agenda 2s
  assert.strictEqual(room.phase, 'MERCHANT');
  t.mock.timers.tick(2100);
  assert.strictEqual(room.phase, 'PREPARATION', 'Fecha 2s após fim do giro do Tigrinho');
});

test('MINIGAME_BET em duelos 1v1 encerra imediatamente ao duelBetLocked + todos espectadores elegíveis', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  const c = room.addPlayer({ socketId: 's1', name: 'C', avatar: 'supla' }).player;
  const d = room.addPlayer({ socketId: 's2', name: 'D', avatar: 'xuxu' }).player;
  const spec = room.addPlayer({ socketId: 's3', name: 'Spec', avatar: 'samurai' }).player;

  // Caso A: espectador com 0 PTS (Torcida Grátis) também é aguardado até votar
  c.score = 300;
  d.score = 300;
  spec.score = 0; // elegível para Torcida Grátis
  room.miniGame.startMiniGame({
    type: 'odd_or_even',
    challengerId: c.id,
    defenderId: d.id,
    nextPhase: 'PREPARATION',
    triggeredBy: 'DUEL_MOMENT'
  });
  assert.strictEqual(room.phase, 'MINIGAME_BET');
  assert.strictEqual(room.placeMiniGameBet(c.id, { amount: 100 }).ok, true);
  assert.strictEqual(room.phase, 'MINIGAME_BET', 'Aguarda espectador da Torcida Grátis');
  assert.strictEqual(room.placeMiniGameBet(spec.id, { pick: c.id, free: true }).ok, true);
  assert.strictEqual(room.phase, 'MINIGAME_PLAY', 'Encerra imediatamente assim que Torcida Grátis vota');

  // Caso B: 1 espectador elegível -> aguarda ele apostar
  spec.score = 200;
  room.miniGame.startMiniGame({
    type: 'tic_tac_toe',
    challengerId: c.id,
    defenderId: d.id,
    nextPhase: 'PREPARATION',
    triggeredBy: 'DUEL_MOMENT'
  });
  assert.strictEqual(room.placeMiniGameBet(c.id, { amount: 100 }).ok, true);
  assert.strictEqual(room.phase, 'MINIGAME_BET');
  assert.strictEqual(room.placeMiniGameBet(spec.id, { pick: 'draw' }).ok, true);
  assert.strictEqual(room.phase, 'MINIGAME_PLAY', 'Encerra imediatamente após último espectador elegível apostar');
});

test('pause/resume congela timer preservando tempo e readySet, bloqueia submitAnswer/playCard e skipPhase cobre REVEAL e tic_tac_toe', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.after(() => t.mock.timers.reset());

  const hostSock = createMockSocket('host_pace_1');
  const p1Sock = createMockSocket('p1_pace_1');
  const p2Sock = createMockSocket('p2_pace_1');
  attachSocketHandlers(hostSock);
  attachSocketHandlers(p1Sock);
  attachSocketHandlers(p2Sock);

  let created;
  hostSock.emit('host:createRoom', {}, (res) => { created = res; });
  const room = serverRoomManager.getRoom(created.code);
  t.after(() => serverRoomManager.destroyRoom(created.code, 'manual'));

  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0, deckMode: 'chaos_total_63' });

  let j1; let j2;
  p1Sock.emit('player:join', { code: created.code, name: 'P1', avatar: 'supla' }, (r) => { j1 = r; });
  p2Sock.emit('player:join', { code: created.code, name: 'P2', avatar: 'xuxu' }, (r) => { j2 = r; });
  const p1 = room.players.get(j1.playerId);
  const p2 = room.players.get(j2.playerId);

  // Não pode pausar no LOBBY
  assert.ok(room.pause().error);

  room.startVetoPhase();
  p1Sock.emit('player:veto', { themes: [] });
  hostSock.emit('host:pause');
  p2Sock.emit('player:veto', { themes: [] });
  assert.strictEqual(room.phase, 'VETO');
  assert.strictEqual(room.getPublicState().paused, true);
  assert.strictEqual(room.getPrivateState(p2.id).myVetoSubmitted, false);
  hostSock.emit('host:resume');
  p2Sock.emit('player:veto', { themes: [] });
  assert.strictEqual(room.phase, 'PREPARATION');

  // P1 marca pronto antes de pausar
  p1Sock.emit('player:ready');
  assert.strictEqual(room.getPublicState().readyCount, 1);

  t.mock.timers.tick(5000); // restam ~10000ms de 15s
  let pauseRes;
  hostSock.emit('host:pause', {}, (r) => { pauseRes = r; });
  assert.strictEqual(pauseRes.ok, true);
  assert.strictEqual(room.getPublicState().paused, true);
  assert.ok(Math.abs(room.getPublicState().pausedRemainingMs - 10000) <= 250);

  // Enquanto pausado, playCard e submitAnswer retornam { error: 'paused' }
  const card = p1.hand[0];
  assert.deepStrictEqual(room.playCard(p1.id, card.instanceId, p2.id), { error: 'paused' });

  // Mesmo avançando o relógio, fase não avança enquanto pausada
  t.mock.timers.tick(20000);
  assert.strictEqual(room.phase, 'PREPARATION');

  // Retoma: readySet preservado e tempo restante ~10000ms
  let resumeRes;
  hostSock.emit('host:resume', {}, (r) => { resumeRes = r; });
  assert.strictEqual(resumeRes.ok, true);
  assert.strictEqual(room.getPublicState().paused, false);
  assert.strictEqual(room.getPublicState().readyCount, 1, 'readySet preservado após resume');

  t.mock.timers.tick(9000);
  assert.strictEqual(room.phase, 'PREPARATION');
  t.mock.timers.tick(1200);
  assert.strictEqual(room.phase, 'QUESTION_READING');

  // skipPhase até QUESTION, testa pause/submitAnswer, vai para REVEAL e skipPhase pula REVEAL!
  hostSock.emit('host:skipPhase'); // -> QUESTION
  assert.strictEqual(room.phase, 'QUESTION');
  hostSock.emit('host:pause');
  assert.deepStrictEqual(room.submitAnswer(p1.id, 0), { error: 'paused' });
  hostSock.emit('host:resume');
  hostSock.emit('host:skipPhase'); // -> REVEAL
  assert.strictEqual(room.phase, 'REVEAL');
  assert.strictEqual(typeof room.revealContinuation, 'function');
  hostSock.emit('host:skipPhase'); // pula REVEAL via revealContinuation!
  assert.strictEqual(room.phase, 'PREPARATION');

  // skipPhase em tic_tac_toe resolve duelo sem travar
  room.miniGame.startMiniGame({
    type: 'tic_tac_toe',
    challengerId: p1.id,
    defenderId: p2.id,
    nextPhase: 'PREPARATION',
    triggeredBy: 'DUEL_MOMENT'
  });
  room.miniGame.startPlaySubphase();
  assert.strictEqual(room.phase, 'MINIGAME_PLAY');
  assert.strictEqual(room.getPublicState().phaseEndTime, null);
  assert.strictEqual(room.getPublicState().miniGame.turnEndTime - Date.now(), 5000);
  t.mock.timers.tick(1100);
  hostSock.emit('host:pause');
  assert.strictEqual(room.getPublicState().pausedRemainingMs, 3900);
  hostSock.emit('host:resume');
  assert.strictEqual(room.miniGame.active.turnEndTime - Date.now(), 3900);
  hostSock.emit('host:skipPhase');
  assert.strictEqual(room.phase, 'MINIGAME_REVEAL', 'skipPhase resolve tic_tac_toe para MINIGAME_REVEAL');
});

test('veto pausa o voto humano e preserva o voto pendente do bot', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_700_000_000_000 });
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({ seed: 421 });
  const human = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const bot = room.addBot();

  assert.ok(room.startVetoPhase().ok);
  assert.ok(room.pause().ok);
  room.submitVetoVote(human.id, [room.vetoThemes[0]]);
  t.mock.timers.tick(5000);
  assert.strictEqual(room.vetoVotes.size, 0);
  assert.strictEqual(room.phase, 'VETO');

  assert.ok(room.resume().ok);
  t.mock.timers.tick(3700);
  assert.ok(room.vetoVotes.has(bot.id));
  room.submitVetoVote(human.id, []);
  assert.strictEqual(room.phase, 'PREPARATION');
});

test('retomar preserva a jogada pendente do bot no Relógio Cego', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_700_000_000_000 });
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({ seed: 991 });
  const human = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const bot = room.addBot();
  room.startVetoPhase({ skipVeto: true });
  room.miniGame.startMiniGame({ type: 'blind_clock', nextPhase: 'PREPARATION', triggeredBy: 'LEGENDARY_EVENT' });

  t.mock.timers.tick(500);
  assert.ok(room.pause().ok);
  t.mock.timers.tick(6000);
  assert.strictEqual(room.miniGame.active.choices[bot.id], undefined);
  assert.ok(room.resume().ok);
  t.mock.timers.tick(5500);
  assert.ok(room.miniGame.active.choices[bot.id]);
  t.mock.timers.tick(450);
  assert.deepStrictEqual(room.submitBlindClock(human.id), { ok: true, elapsedMs: 6450 });
  assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
  assert.strictEqual(room.miniGame.active.result.winnerId, bot.id);
});

test('pausa preserva sabotagens e a pergunta aceita apenas índices inteiros', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_700_000_000_000 });
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  const first = room.addPlayer({ socketId: 'first' }).player;
  room.addPlayer({ socketId: 'second' });
  room.startVetoPhase({ skipVeto: true });
  room.startQuestionPhase();
  const fx = room.getPlayerEffects(first.id);
  Object.assign(fx, { ice: true, ink: true, pigeon: true, fakePopups: true, slowMotion: true });

  t.mock.timers.tick(1250);
  assert.ok(room.pause().ok);
  for (const event of ['hitIce', 'clearInk', 'shooPigeon', 'closePopup', 'startSlowCharge']) {
    assert.deepEqual(room[event](first.id, 0), { error: 'paused' });
  }
  assert.deepEqual([fx.iceHits, fx.inkCleared, fx.pigeonHits, fx.popupsClosed, fx.slowChargeStartedAt],
    [0, false, 0, 0, 0]);
  assert.ok(room.resume().ok);
  assert.equal(room.hitIce(first.id).iceHits, 1);
  assert.ok(room.clearInk(first.id).inkCleared);

  Object.assign(fx, { ice: false, pigeon: false, fakePopups: false });
  for (const option of [null, undefined, false, '', '0', [0], 1.25, 4]) {
    assert.equal(room.startSlowCharge(first.id, option).error, 'Alternativa inválida.');
    assert.equal(room.submitAnswer(first.id, option).error, 'Alternativa inválida.');
  }
  assert.equal(room.answers.has(first.id), false);
  assert.ok(room.startSlowCharge(first.id, 0).ok);
  t.mock.timers.tick(1400);
  assert.ok(room.submitAnswer(first.id, 0).ok);
});

test('nextSegments bate 100% com resolveRoundSegment em 50 rodadas por preset e respeita orçamento <= 1', (t) => {
  for (const preset of ['fast', 'standard', 'marathon']) {
    const manager = new RoomManager(null);
    const room = manager.createRoom('host');
    t.after(() => manager.destroyRoom(room.code));

    room.updateSettings({ preset, deckMode: 'chaos_total_63' });
    room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' });
    room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' });
    room.startVetoPhase();
    room.finishVetoPhase();

    const predicted = nextSegments(0, { ...PRESETS[preset], preset, deckMode: 'chaos_total_63' }, 50);
    assert.strictEqual(predicted.length, 50);

    for (let r = 1; r <= 50; r++) {
      room.round = r;
      room.isBossRound = room.settings.bossInterval > 0 && r % room.settings.bossInterval === 0;
      const postSeg = room.resolveRoundSegment(r);
      const actualKind = room.isBossRound ? 'boss' : postSeg === 'none' ? 'normal' : postSeg;
      assert.strictEqual(
        actualKind,
        predicted[r - 1].kind,
        `Preset ${preset} rodada ${r}: esperado ${predicted[r - 1].kind}, obteve ${actualKind}`
      );
      if (room.isBossRound) {
        assert.strictEqual(postSeg, 'none', 'Rodada de Boss não executa segmento paralelo pós-REVEAL');
      }
      // Garante fila sem duplicatas
      assert.strictEqual(new Set(room.pendingSegments).size, room.pendingSegments.length);
    }
  }
});

test('bônus de correctStreak (+10/+20/+30 flat, desligado com hot_streak) e publicState.upcomingSegments', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0, deckMode: 'chaos_total_63' });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  room.startVetoPhase();
  room.finishVetoPhase();

  assert.strictEqual(room.getPublicState().upcomingSegments.length, 3);

  const runRound = (playHotStreak = false) => {
    room.startPreparationPhase();
    if (playHotStreak) {
      const hs = room.deck.createInstance(room.deck.getCardDef('hot_streak'));
      p1.hand.push(hs);
      assert.strictEqual(room.playCard(p1.id, hs.instanceId).ok, true);
    }
    room.startQuestionReadingPhase();
    room.startQuestionPhase();
    const correct = room.currentQuestion.correctIndex;
    const before = p1.score;
    room.submitAnswer(p1.id, correct);
    room.answers.get(p1.id).elapsedMs = 20000; // speedBonus = 0 -> base 100
    room.submitAnswer(p2.id, (correct + 1) % 4);
    assert.strictEqual(room.phase, 'REVEAL');
    return p1.score - before;
  };

  assert.strictEqual(runRound(), 100); // 1º acerto -> +0
  p1.winStreak = 0; // isola correctStreak de winStreak
  assert.strictEqual(runRound(), 100); // 2º acerto -> +0
  p1.winStreak = 0;
  assert.strictEqual(runRound(), 110); // 3º acerto -> 100 + 10
  p1.winStreak = 0;
  assert.strictEqual(runRound(), 120); // 4º acerto -> 100 + 20
  p1.winStreak = 0;
  assert.strictEqual(runRound(), 130); // 5º acerto -> 100 + 30
  p1.winStreak = 0;
  assert.strictEqual(runRound(), 130); // 6º acerto -> teto 100 + 30
  assert.strictEqual(room.getPublicState().players.find(pl => pl.id === p1.id).correctStreak, 6);

  // Com hot_streak ativo, bônus flat de correctStreak é desligado (100 * 1.5 = 150, não 180)
  p1.winStreak = 0;
  assert.strictEqual(runRound(true), 150);
});

test('Regressões do teste de estresse: pausa (desconexão, Mercador/Tigrinho/aposta, Velha), Relógio Cego sem ação e desempate justo no PPT', (t) => {
  // 1. Desconexão durante pausa NÃO cancela pausa nem encerra QUESTION; só conclui ao retomar
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_stress');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0, seed: 101 });
  const p1 = room.addPlayer({ socketId: 'st1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 'st2', name: 'P2', avatar: 'xuxu' }).player;
  const p3 = room.addPlayer({ socketId: 'st3', name: 'P3', avatar: 'lulu' }).player;
  room.startVetoPhase({ skipVeto: true });
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const correctIdx = room.currentQuestion.correctIndex;
  assert.strictEqual(room.submitAnswer(p1.id, correctIdx).ok, true);
  assert.strictEqual(room.submitAnswer(p2.id, correctIdx).ok, true);
  assert.strictEqual(room.pause().ok, true);
  const p1ScoreBefore = p1.score;

  room.handleDisconnect(p3.socketId);
  assert.strictEqual(room.paused, true, 'Desconexão não pode cancelar a pausa');
  assert.strictEqual(room.phase, 'QUESTION', 'Rodada permanece pausada em QUESTION até o anfitrião retomar');
  assert.strictEqual(p1.score, p1ScoreBefore, 'Pontos não são creditados durante a pausa');

  assert.strictEqual(room.resume().ok, true);
  assert.strictEqual(room.phase, 'REVEAL', 'Ao retomar, pergunta com todos os conectados respondidos conclui para REVEAL');

  // 2. Mercador, Tigrinho e aposta de duelo bloqueados durante a pausa
  p1.score = 400;
  p2.score = 400;
  p3.connected = true;
  room.startMerchantPhase();
  assert.strictEqual(room.pause().ok, true);
  const stockId = room.merchantStock[0].stockId;
  assert.strictEqual(room.buyMerchantCard(p1.id, stockId).error, 'paused');
  assert.strictEqual(room.spinTigrinho(p1.id, 0, 50).error, 'paused');
  assert.strictEqual(p1.score, 400, 'Saldo permanece intacto durante pausa no Mercador');
  assert.strictEqual(room.resume().ok, true);

  room.miniGame.startMiniGame({
    type: 'odd_or_even',
    challengerId: p1.id,
    defenderId: p2.id,
    nextPhase: 'PREPARATION'
  });
  assert.strictEqual(room.phase, 'MINIGAME_BET');
  assert.strictEqual(room.pause().ok, true);
  assert.strictEqual(room.placeMiniGameBet(p1.id, { amount: 50 }).error, 'paused');
  assert.strictEqual(room.paused, true);
  assert.strictEqual(room.phase, 'MINIGAME_BET', 'Aposta durante pausa não inicia duelo');
  assert.strictEqual(room.resume().ok, true);

  // 3. Jogo da Velha (tic_tac_toe) pausa e retoma reconhecendo o turnTimer próprio
  room.miniGame.startMiniGame({
    type: 'tic_tac_toe',
    challengerId: p1.id,
    defenderId: p2.id,
    nextPhase: 'PREPARATION'
  });
  room.miniGame.startPlaySubphase();
  assert.strictEqual(room.phase, 'MINIGAME_PLAY');
  assert.strictEqual(room.miniGame.active.type, 'tic_tac_toe');
  const pauseTtt = room.pause();
  assert.strictEqual(pauseTtt.ok, true, 'Jogo da Velha deve pausar sem erro de cronômetro ausente');
  assert.strictEqual(room.paused, true);
  assert.strictEqual(room.miniGame.turnTimer, null, 'turnTimer é limpo durante a pausa');
  assert.strictEqual(room.submitTttMove(room.miniGame.active.currentTurnId, 0).error, 'paused');
  assert.strictEqual(room.resume().ok, true);
  assert.ok(room.miniGame.turnTimer, 'turnTimer é restaurado ao retomar');

  // 4. Relógio Cego sem participação não entrega Carta Lendária
  p1.hand = [];
  p2.hand = [];
  p3.hand = [];
  room.miniGame.startMiniGame({
    type: 'blind_clock',
    nextPhase: 'PREPARATION',
    triggeredBy: 'LEGENDARY_EVENT'
  });
  assert.strictEqual(room.phase, 'MINIGAME_PLAY');
  room.miniGame.resolveBlindClock();
  assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
  assert.strictEqual(room.miniGame.active.result.winnerId, null);
  assert.strictEqual(room.miniGame.active.result.isDraw, true);
  assert.strictEqual(p1.hand.length + p2.hand.length + p3.hand.length, 0, 'Nenhuma lendária entregue sem participação');

  // 5. Cinco empates no Pedra, Papel e Tesoura distribuem vitórias entre p1 e p2 (não 100% p1)
  let p1Wins = 0;
  let p2Wins = 0;
  for (let seed = 1; seed <= 40; seed += 1) {
    const rpsMgr = new RoomManager(null);
    const rpsRoom = rpsMgr.createRoom(`host_rps_${seed}`);
    t.after(() => rpsMgr.destroyRoom(rpsRoom.code));
    rpsRoom.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0, seed });
    rpsRoom.addPlayer({ socketId: `ra_${seed}`, name: 'A', avatar: 'supla' });
    rpsRoom.addPlayer({ socketId: `rb_${seed}`, name: 'B', avatar: 'xuxu' });
    rpsRoom.startVetoPhase({ skipVeto: true });
    rpsRoom.miniGame.startMiniGame({
      type: 'rps_md3',
      nextPhase: 'PREPARATION',
      triggeredBy: 'LEGENDARY_EVENT'
    });
    const match = rpsRoom.miniGame.active.matches[0];
    const firstId = match.p1;
    const secondId = match.p2;
    for (let hand = 0; hand < 5; hand += 1) {
      rpsRoom.submitRps(firstId, 'rock');
      rpsRoom.submitRps(secondId, 'rock');
    }
    if (match.winnerId === firstId) p1Wins += 1;
    else if (match.winnerId === secondId) p2Wins += 1;
  }
  assert.ok(p1Wins > 0 && p2Wins > 0, `Desempate após 5 empates deve dar chance às duas posições (p1=${p1Wins}, p2=${p2Wins})`);
});
