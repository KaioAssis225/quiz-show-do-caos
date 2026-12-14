process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CardDeck } from '../game/CardDeck.js';
import { RoomManager } from '../game/RoomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TIERS_PATH = path.resolve(__dirname, '../data/cardTiers.json');
const CARDS_PATH = path.resolve(__dirname, '../data/cards.json');
const LEG_PATH = path.resolve(__dirname, '../data/legendaryCards.json');

test('cardTiers.json cobre exatamente os 63 IDs com contagens e campos válidos', () => {
  const tiers = JSON.parse(fs.readFileSync(TIERS_PATH, 'utf8'));
  const cards = JSON.parse(fs.readFileSync(CARDS_PATH, 'utf8'));
  const legs = JSON.parse(fs.readFileSync(LEG_PATH, 'utf8'));

  assert.strictEqual(tiers.length, 63);
  const counts = {};
  for (const item of tiers) {
    assert.ok(item.id && item.name && item.type && item.tier && item.unlock_package);
    assert.ok([1, 2, 3].includes(item.unlock_act));
    assert.ok(item.cognitive_load_1_to_5 >= 1 && item.cognitive_load_1_to_5 <= 5);
    counts[item.tier] = (counts[item.tier] || 0) + 1;
  }
  assert.deepStrictEqual(counts, {
    tier_1_starter: 18,
    tier_2_tactical: 23,
    tier_3_chaos_master: 7,
    legendary_reward: 15
  });

  const catalogIds = [...cards.map(c => c.id), ...legs.map(c => c.id)].sort();
  const tierIds = tiers.map(t => t.id).sort();
  assert.deepStrictEqual(tierIds, catalogIds);
});

test('modo ladder: Ato 1 (1 -> 2 -> 3 -> 4 cartas grátis por rodada, 5ª só no Mercador, sem tier 2/3 nem lendária)', (t) => {
  const tiers = JSON.parse(fs.readFileSync(TIERS_PATH, 'utf8'));
  const tier1Set = new Set(tiers.filter(x => x.tier === 'tier_1_starter').map(x => x.id));

  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0 });
  assert.strictEqual(room.settings.deckMode, 'ladder');
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;

  room.startVetoPhase();
  room.nextDuelMomentRound = 99;
  assert.strictEqual(room.currentAct, 1);
  assert.strictEqual(p1.hand.length, 1, 'Rodada 1 no ladder (standard) entrega 1 carta');
  assert.strictEqual(p2.hand.length, 1);
  assert.ok(p1.hand.every(c => tier1Set.has(c.id)));

  // 200 compras e vários estoques do Mercador no Ato 1 nunca trazem tier 2/3
  for (let i = 0; i < 200; i++) {
    const drawn = room.deck.drawNormalCard();
    assert.ok(tier1Set.has(drawn.id), `Carta ${drawn.id} não pode aparecer no Ato 1`);
  }
  const stock = room.deck.generateMerchantStock(4, 1);
  assert.ok(stock.every(s => tier1Set.has(s.card.id)));

  // Evento Lendário bloqueado no Ato 1 mesmo se nextLegendaryEventRound já alcançou
  room.nextLegendaryEventRound = 1;
  room.round = 1;
  assert.strictEqual(room.shouldTriggerLegendaryEvent(), false, 'Lendário bloqueado enquanto currentAct < 2');
  room.round = 0;

  // R1 -> R2 -> R3 -> R4: 1 -> 2 -> 3 -> 4 cartas grátis e trava em 4
  room.finishVetoPhase(); // round = 1
  assert.strictEqual(room.round, 1);
  for (const [roundIdx, expectedSize] of [[1, 2], [2, 3], [3, 4], [4, 4]]) {
    if (roundIdx > 1) {
      room.startPreparationPhase();
    }
    assert.strictEqual(room.round, roundIdx);
    room.startQuestionReadingPhase();
    room.startQuestionPhase();
    const correct = room.currentQuestion.correctIndex;
    room.submitAnswer(p1.id, correct);
    room.submitAnswer(p2.id, correct);
    assert.strictEqual(room.phase, 'REVEAL');
    assert.strictEqual(p1.hand.length, expectedSize, `Após REVEAL da rodada ${roundIdx}, mão deve ir a ${expectedSize}`);
    assert.strictEqual(p2.hand.length, expectedSize);
  }

  // 5ª vaga é exclusiva de compra no Mercador (sem pedir descarte enquanto tem 4)
  room.startMerchantPhase();
  assert.strictEqual(room.phase, 'MERCHANT');
  assert.strictEqual(room.getPrivateState(p1.id).neededMerchantDiscards, 0);
  p1.score = 1000;
  const offer = room.merchantStock.find(s => !s.sold);
  const buyRes = room.buyMerchantCard(p1.id, offer.stockId);
  assert.strictEqual(buyRes.ok, true);
  assert.strictEqual(p1.hand.filter(c => !c.isLegendary).length, 5, 'Mercador libera a 5ª vaga comprada');
  assert.strictEqual(room.getPrivateState(p1.id).neededMerchantDiscards, 1, 'Com 5 cartas na mão, nova compra exige descarte de 1');
  const rivalScore = p2.score;
  const rivalHand = [...p2.hand];
  const rivalDebt = p2.inDebt;
  const retry = room.buyMerchantCard(p2.id, offer.stockId, [p2.hand[0].instanceId]);
  assert.match(retry.error, /já levou essa carta/);
  assert.strictEqual(p2.score, rivalScore);
  assert.strictEqual(p2.inDebt, rivalDebt);
  assert.deepStrictEqual(p2.hand, rivalHand);
});

test('transições de Ato 2 e Ato 3 por round/score/matchPoint, filtro de pacotes, partyModeUnlockAll e classic_18', (t) => {
  const tiers = JSON.parse(fs.readFileSync(TIERS_PATH, 'utf8'));
  const tier1Set = new Set(tiers.filter(x => x.tier === 'tier_1_starter').map(x => x.id));
  const tactileSet = new Set(tiers.filter(x => x.unlock_package === 'tactile_sabotage').map(x => x.id));
  const legendaryCoreSet = new Set(tiers.filter(x => x.unlock_package === 'legendary_core').map(x => x.id));
  const legendaryChaosSet = new Set(tiers.filter(x => x.unlock_package === 'legendary_chaos').map(x => x.id));

  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  // Validação de unlockedPackages inválidos
  room.updateSettings({
    preset: 'standard',
    bossInterval: 0,
    merchantInterval: 0,
    unlockedPackages: ['invalid_hack', 'tactical_sabotage', 'fake_pkg']
  });
  assert.deepStrictEqual(room.settings.unlockedPackages, ['starter_core', 'tactical_sabotage']);

  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  room.startVetoPhase();
  room.finishVetoPhase();

  // Avança para Ato 2 por score >= 35% de 2000 (700 PTS)
  room.round = 2;
  p1.score = 750;
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  room.submitAnswer(p1.id, room.currentQuestion.correctIndex);
  room.submitAnswer(p2.id, room.currentQuestion.correctIndex);

  const pubAct2 = room.getPublicState();
  assert.strictEqual(pubAct2.currentAct, 2);
  assert.strictEqual(pubAct2.actUnlocked.act, 2);
  assert.ok(pubAct2.actUnlocked.newCardIds.some(id => tactileSet.has(id)));
  // Não incluiu corporate_finance!
  assert.strictEqual(room.deck.allowedIds.has('point_tax'), false);
  // Incluiu tactile_sabotage + legendary_core!
  assert.strictEqual(room.deck.allowedIds.has('stage_pigeon'), true);
  assert.ok(legendaryCoreSet.has(room.deck.drawLegendary().id));

  // actUnlocked é limpo na próxima startPreparationPhase
  room.startPreparationPhase();
  assert.strictEqual(room.getPublicState().actUnlocked, null);

  // Avança para Ato 3 por round >= 7 com partyModeUnlockAll=true
  room.settings.partyModeUnlockAll = true;
  room.round = 7;
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  room.submitAnswer(p1.id, room.currentQuestion.correctIndex);
  room.submitAnswer(p2.id, room.currentQuestion.correctIndex);
  const pubAct3 = room.getPublicState();
  assert.strictEqual(pubAct3.currentAct, 3);
  assert.strictEqual(pubAct3.actUnlocked.act, 3);
  assert.strictEqual(room.deck.allowedIds.has('sudden_death'), true);
  assert.strictEqual(room.deck.allowedLegendaryIds.size, 15);
  assert.ok(
    Array.from({ length: 40 }, () => room.deck.drawLegendary().id).some(id => legendaryChaosSet.has(id))
  );

  // Reset volta para Ato 1
  room.resetToLobby();
  assert.strictEqual(room.currentAct, 1);

  // Modo classic_18 nunca sai das 18 cartas iniciais nem dispara Ato 2
  room.updateSettings({ deckMode: 'classic_18', partyModeUnlockAll: false });
  room.startVetoPhase();
  assert.strictEqual(p1.hand.length, 2, 'Modo classic_18 (standard) inicia com 2 cartas');
  room.finishVetoPhase();
  room.round = 8;
  p1.score = 1800;
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  room.submitAnswer(p1.id, room.currentQuestion.correctIndex);
  room.submitAnswer(p2.id, room.currentQuestion.correctIndex);
  assert.strictEqual(p1.hand.length, 3, 'classic_18 cresce +1 carta grátis após REVEAL até 4');
  assert.strictEqual(room.currentAct, 1);
  assert.strictEqual(room.deck.getActiveCatalog().length, 18);
  assert.ok(room.deck.getActiveCatalog().every(c => tier1Set.has(c.id)));
  assert.ok(legendaryCoreSet.has(room.deck.drawLegendary().id));
});

test('adaptação da progressão de mão por tipo de jogo (deckMode x preset)', (t) => {
  const cases = [
    { deckMode: 'ladder', preset: 'fast', expectedInit: 2, afterR1: 3, afterR2: 4, afterR3: 4, expectedCap: { freeCap: 4, maxNormal: 5, cardsPerRound: 1 } },
    { deckMode: 'ladder', preset: 'marathon', expectedInit: 1, afterR1: 2, afterR2: 3, afterR3: 4, expectedCap: { freeCap: 4, maxNormal: 5, cardsPerRound: 1 } },
    { deckMode: 'classic_18', preset: 'marathon', expectedInit: 1, afterR1: 2, afterR2: 3, afterR3: 4, expectedCap: { freeCap: 4, maxNormal: 5, cardsPerRound: 1 } },
    { deckMode: 'chaos_total_63', preset: 'fast', expectedInit: 5, afterR1: 5, afterR2: 5, afterR3: 5, expectedCap: { freeCap: 5, maxNormal: 5, cardsPerRound: 0 } },
    { deckMode: 'chaos_total_63', preset: 'standard', expectedInit: 5, afterR1: 5, afterR2: 5, afterR3: 5, expectedCap: { freeCap: 5, maxNormal: 5, cardsPerRound: 0 } },
    { deckMode: 'chaos_total_63', preset: 'marathon', expectedInit: 5, afterR1: 5, afterR2: 5, afterR3: 5, expectedCap: { freeCap: 5, maxNormal: 5, cardsPerRound: 0 } }
  ];

  const manager = new RoomManager(null);
  for (const c of cases) {
    const room = manager.createRoom(`host_${c.deckMode}_${c.preset}`);
    t.after(() => manager.destroyRoom(room.code));

    room.updateSettings({ deckMode: c.deckMode, preset: c.preset, bossInterval: 0, merchantInterval: 0 });
    const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
    const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;

    room.startVetoPhase();
    room.nextDuelMomentRound = 99;
    assert.strictEqual(p1.hand.length, c.expectedInit, `${c.deckMode}/${c.preset} inicial`);
    assert.deepStrictEqual(room.getPrivateState(p1.id).handCap, c.expectedCap);

    room.finishVetoPhase();
    for (const [roundIdx, expectedLen] of [[1, c.afterR1], [2, c.afterR2], [3, c.afterR3]]) {
      if (roundIdx > 1) room.startPreparationPhase();
      room.startQuestionReadingPhase();
      room.startQuestionPhase();
      const idx = room.currentQuestion.correctIndex;
      room.submitAnswer(p1.id, idx);
      room.submitAnswer(p2.id, idx);
      assert.strictEqual(p1.hand.length, expectedLen, `${c.deckMode}/${c.preset} rodada ${roundIdx}`);
    }
  }
});

test('abertura e revanche dão a todos uma sabotagem real, sem duplicar cartas', t => {
  const manager = new RoomManager(null);
  for (const deckMode of ['ladder', 'classic_18', 'chaos_total_63']) {
    for (const preset of ['fast', 'standard', 'marathon']) {
      const room = manager.createRoom('host');
      t.after(() => manager.destroyRoom(room.code));
      room.updateSettings({ deckMode, preset, seed: 42 });
      const a = room.addPlayer({ socketId: 'a', name: 'Ana' }).player;
      const b = room.addPlayer({ socketId: 'b', name: 'Bia' }).player;
      for (let i = 0; i < 6; i++) room.addBot();
      assert.equal(room.startVetoPhase().ok, true);
      const check = () => {
        assert.equal(room.players.size, 8);
        const cards = [...room.deck.drawPile];
        for (const p of room.players.values()) {
          assert.equal(p.hand[0].type, 'sabotage');
          assert.equal(p.hand.length, room.getHandProgressionConfig().initialHandSize);
          cards.push(...p.hand);
        }
        assert.equal(new Set(cards.map(c => c.instanceId)).size, cards.length);
        assert.equal(cards.length, room.deck.getActiveCatalog().reduce((sum, c) => sum + c.copies, 0));
      };
      check();
      assert.ok(room.challenge(a.id, b.id).error);
      room.finishVetoPhase();
      assert.equal(room.playCard(a.id, a.hand[0].instanceId, b.id).ok, true);
      room.finishGame(a);
      assert.equal(room.getPublicState().recap.find(row => row.id === a.id).targets[b.id], 1);
      assert.ok(room.challenge(a.id, a.id).error);
      assert.equal(room.challenge(a.id, b.id).ok, true);
      assert.equal(room.challenge(b.id, a.id).ok, true);
      assert.equal(room.getPublicState().challenges[b.id], a.id);
      assert.equal(room.startRematch().ok, true);
      check();
      assert.equal(room.challenges.size, 0);
      assert.equal(room.getPublicState().recap, undefined);
      room.destroy();
    }
  }
});

test('treino começa com tinta, dois bots e termina na terceira pergunta mesmo em empate', t => {
  const manager = new RoomManager(null);
  const room = manager.createRoom(null);
  t.after(() => manager.destroyRoom(room.code));
  const player = room.startDemo('guest', 'pt');
  assert.equal(player.hand[0].id, 'squid_ink');
  assert.equal([...room.players.values()].filter(p => p.isBot).length, 2);
  for (let i = 1; i <= 3; i++) {
    assert.equal(room.phase, 'PREPARATION');
    assert.equal(room.round, i);
    room.finishPreparationPhase();
    room.startQuestionPhase();
    room.finishQuestionPhase();
    for (const p of room.players.values()) p.score = 0;
    room.revealContinuation();
  }
  assert.equal(room.phase, 'GAME_OVER');
  assert.equal(room.getPublicState().winner.tied, true);
  assert.equal(room.series.enabled, false);
});

test('pacotes limitam veto e perguntas até com dificuldade filtrada', t => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  const bank = room.questionBank;
  const all = bank.getThemes();
  for (const pack of ['pop', 'science', 'weekend', 'world']) {
    room.updateSettings({ pack, showName: ' Festa ', streamer: true });
    const themes = bank.getThemes();
    assert.ok(themes.length >= 4 && themes.length < all.length);
    bank.setBannedThemes(themes.slice(0, 2));
    for (let i = 0; i < 10; i++) {
      const q = bank.drawQuestion(null, { allowedDifficulties: [5] });
      assert.ok(bank.getAllowedThemes().includes(q.theme));
    }
    assert.equal(room.settings.showName, 'Festa');
    assert.equal(room.settings.streamer, true);
  }
  room.updateSettings({ pack: 'invalid' });
  assert.deepEqual(bank.getThemes(), all);
});
