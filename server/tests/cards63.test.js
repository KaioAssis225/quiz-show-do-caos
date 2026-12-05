process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { AIQuestionService } from '../game/AIQuestionService.js';
import { CardDeck } from '../game/CardDeck.js';
import { RoomManager } from '../game/RoomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARD_ART_DIR = path.resolve(__dirname, '../../client/public/card-art');

function setupThreePlayerRoom(t, preset = 'standard') {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({
    preset,
    bossInterval: 0,
    merchantInterval: 0,
    deckMode: 'chaos_total_63',
    focusFireCap: 0
  });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  const p3 = room.addPlayer({ socketId: 's3', name: 'P3', avatar: 'samurai' }).player;
  room.startVetoPhase();
  room.finishVetoPhase();
  return { manager, room, p1, p2, p3 };
}

function giveAndPlay(room, player, cardId, target = null, meta = {}) {
  const def = room.deck.getCardDef(cardId);
  assert.ok(def, `Carta ${cardId} deve existir no catálogo`);
  const inst = room.deck.createInstance(def);
  player.hand.push(inst);
  return room.playCard(player.id, inst.instanceId, target?.id ?? null, meta);
}

function openQuestion(room) {
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  return room.currentQuestion.correctIndex;
}

// ==================== 1. INTEGRIDADE DO CATÁLOGO DE 63 CARTAS ====================
test('catálogo possui exatamente 48 normais (110 cópias) + 15 lendárias = 63 IDs 1-para-1 com card-art', () => {
  const deck = new CardDeck();
  assert.strictEqual(deck.catalog.length, 48, '48 cartas normais');
  assert.strictEqual(deck.legendaryCatalog.length, 15, '15 cartas lendárias');
  assert.strictEqual(deck.getTotalCatalogCopies(), 110, '110 cópias normais');
  assert.strictEqual(deck.drawPile.length, 110, 'drawPile inicializado com 110 cópias');

  const byAttr = { trapaca: 0, conhecimento: 0, defesa: 0, caos: 0 };
  const copiesByAttr = { trapaca: 0, conhecimento: 0, defesa: 0, caos: 0 };
  for (const c of deck.catalog) {
    assert.ok(['sabotage', 'buff', 'defense', 'chaos'].includes(c.type), `type válido em ${c.id}`);
    assert.ok(['single', 'self', 'global'].includes(c.targetType), `targetType válido em ${c.id}`);
    assert.ok(c.name && c.emoji && c.description && c.color && c.attributeLabel);
    assert.ok(Number.isInteger(c.cost) && c.cost > 0);
    assert.ok(Number.isInteger(c.copies) && c.copies >= 1);
    byAttr[c.attribute] += 1;
    copiesByAttr[c.attribute] += c.copies;
  }
  assert.deepStrictEqual(byAttr, { trapaca: 18, conhecimento: 12, defesa: 9, caos: 9 });
  assert.deepStrictEqual(copiesByAttr, { trapaca: 42, conhecimento: 29, defesa: 21, caos: 18 });

  for (const leg of deck.legendaryCatalog) {
    assert.strictEqual(leg.isLegendary, true);
    assert.strictEqual(leg.cost, 0);
    assert.strictEqual(leg.type, 'legendary');
    assert.strictEqual(leg.attribute, 'lendaria');
    assert.strictEqual(leg.attributeLabel, '✨ Lendária');
    assert.strictEqual(leg.color, 'from-yellow-400 via-amber-500 to-yellow-700 border-white');
    assert.ok(['single', 'self', 'global'].includes(leg.targetType));
  }

  for (const removedId of ['duel_evenodd', 'duel_tictactoe', 'casino_2or1']) {
    assert.strictEqual(deck.getCardDef(removedId), null, `${removedId} removida definitivamente`);
  }

  const allIds = [...deck.catalog.map(c => c.id), ...deck.legendaryCatalog.map(c => c.id)];
  assert.strictEqual(new Set(allIds).size, 63, '63 IDs únicos');

  const artFiles = fs
    .readdirSync(CARD_ART_DIR)
    .filter(f => /\.(webp|jpg)$/i.test(f))
    .map(f => f.replace(/\.(webp|jpg)$/i, ''));
  const uniqueArtIds = [...new Set(artFiles)].sort();
  assert.strictEqual(uniqueArtIds.length, 63, '63 arquivos .webp/.jpg em client/public/card-art/');
  assert.deepStrictEqual([...allIds].sort(), uniqueArtIds, '63 IDs batem 1-para-1 com card-art/');
});

// ==================== 2. NOVAS CARTAS DE TRAPAÇA ====================
test('stage_pigeon, fake_popups, butter_fingers, slow_motion, runaway_button, fake_hint, point_tax e visuais', (t) => {
  const { room, p1, p2, p3 } = setupThreePlayerRoom(t);

  // stage_pigeon + fake_popups + butter_fingers + slow_motion em P2
  assert.strictEqual(giveAndPlay(room, p1, 'stage_pigeon', p2).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'fake_popups', p2).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'butter_fingers', p2).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'slow_motion', p2).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'runaway_button', p3).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'cracked_screen', p3).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'tiny_text', p3).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'tv_static', p3).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'chaos_siren', p3).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'blackout_flashlight', p3).ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'fake_hint', p3).ok, true);

  // Antes de QUESTION, fakeHint não vaza
  assert.strictEqual(room.getPrivateState(p3.id).fakeHint, null);

  const correct = openQuestion(room);
  const p2Fx = room.getPlayerEffects(p2.id);
  const p3Priv = room.getPrivateState(p3.id);

  assert.ok(p3Priv.runaway.untilMs > 0 && p3Priv.runaway.untilMs <= 3500);
  assert.ok(p3Priv.flashlight.untilMs > 0 && p3Priv.flashlight.untilMs <= 6000);
  assert.strictEqual(p3Priv.cracked, true);
  assert.strictEqual(p3Priv.tinyText, true);
  assert.strictEqual(p3Priv.tvStatic, true);
  assert.strictEqual(p3Priv.chaosSiren, true);
  assert.ok(Number.isInteger(p3Priv.fakeHint) && p3Priv.fakeHint >= 0 && p3Priv.fakeHint <= 3);
  assert.strictEqual(room.getPublicState().players.find(pl => pl.id === p3.id).mood, 'triste');

  // Bloqueado por pombo e pop-ups
  assert.ok(room.submitAnswer(p2.id, correct).error);

  // Rate limit >= 110ms em shooPigeon (3 hits)
  assert.strictEqual(room.shooPigeon(p2.id).pigeonHits, 1);
  assert.ok(room.shooPigeon(p2.id).error, 'Rate-limit 110ms em shooPigeon');
  p2Fx.lastPigeonHitAt = Date.now() - 200;
  assert.strictEqual(room.shooPigeon(p2.id).pigeonHits, 2);
  p2Fx.lastPigeonHitAt = Date.now() - 200;
  assert.strictEqual(room.shooPigeon(p2.id).pigeonCleared, true);

  // Ainda bloqueado pelos 3 pop-ups + rate-limit >= 110ms
  assert.ok(room.submitAnswer(p2.id, correct).error);
  assert.strictEqual(room.closePopup(p2.id).popupsClosed, 1);
  assert.ok(room.closePopup(p2.id).error, 'Rate-limit 110ms em closePopup');
  p2Fx.lastPopupCloseAt = Date.now() - 200;
  assert.strictEqual(room.closePopup(p2.id).popupsClosed, 2);
  p2Fx.lastPopupCloseAt = Date.now() - 200;
  assert.strictEqual(room.closePopup(p2.id).popupsCleared, true);

  // 1ª chamada a submitAnswer dispara Mão de Manteiga (não grava resposta!)
  const slipRes = room.submitAnswer(p2.id, correct);
  assert.strictEqual(slipRes.ok, false);
  assert.strictEqual(slipRes.slipped, true);
  assert.strictEqual(room.answers.has(p2.id), false);

  // Câmera Lenta: exige startSlowCharge(idx) e >= 1400ms no mesmo idx
  assert.ok(room.submitAnswer(p2.id, correct).error, 'Bloqueia sem startSlowCharge');
  assert.strictEqual(room.startSlowCharge(p2.id, correct).ok, true);
  assert.ok(room.submitAnswer(p2.id, correct).error, 'Bloqueia antes de 1400ms');
  assert.ok(room.submitAnswer(p2.id, (correct + 1) % 4).error, 'Bloqueia índice diferente');
  p2Fx.slowChargeStartedAt = Date.now() - 1500;
  assert.strictEqual(room.submitAnswer(p2.id, correct).ok, true);
  assert.strictEqual(room.answers.get(p2.id).optionIndex, correct);

  // point_tax: -25% pós-multiplicador e pré-point_thief
  room.startPreparationPhase();
  assert.strictEqual(giveAndPlay(room, p1, 'point_tax', p2).ok, true);
  assert.strictEqual(giveAndPlay(room, p3, 'point_thief', p2).ok, true);
  const c2 = openQuestion(room);
  const p2Before = p2.score;
  const p3Before = p3.score;
  room.submitAnswer(p2.id, c2);
  room.answers.get(p2.id).elapsedMs = 20000; // speedBonus = 0 -> base 100
  room.submitAnswer(p1.id, (c2 + 1) % 4);
  room.submitAnswer(p3.id, (c2 + 1) % 4);
  assert.strictEqual(room.phase, 'REVEAL');
  // base 100 -> point_tax -25% = 75 -> point_thief 50% = round(75*0.5)=38 roubado por P3, P2 fica com 37!
  assert.strictEqual(p3.score - p3Before, 38);
  assert.strictEqual(p2.score - p2Before, 37);
});

// ==================== 3. NOVAS CARTAS DE CONHECIMENTO ====================
test('nerd_peek, second_chance, xray_scan, extra_time, high_roller, host_whisper, hot_streak, merchant_coupon', (t) => {
  const { room, p1, p2, p3 } = setupThreePlayerRoom(t);

  // hot_streak exige correctStreak >= 1 (não consome carta se falhar)
  p1.correctStreak = 0;
  const hsFail = giveAndPlay(room, p1, 'hot_streak');
  assert.ok(hsFail.error);
  assert.strictEqual(p1.hand.length, 6, 'Carta hot_streak devolvida/não consumida quando falha');
  p1.hand = [];

  // Oráculos empilhados (oracle_5050 + xray_scan = 3 erradas eliminadas) + second_chance + nerd_peek + host_whisper + extra_time + high_roller
  p1.correctStreak = 1;
  assert.strictEqual(giveAndPlay(room, p1, 'hot_streak').ok, true);
  assert.ok(giveAndPlay(room, p1, 'double_points').error, 'hot_streak bloqueia double_points');
  p1.hand = [];

  assert.strictEqual(giveAndPlay(room, p1, 'oracle_5050').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'xray_scan').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'extra_time').ok, true);
  assert.ok(giveAndPlay(room, p1, 'extra_time').error, 'extra_time máx 1 por rodada');
  p1.hand = [];
  assert.strictEqual(giveAndPlay(room, p1, 'high_roller').ok, true);
  assert.ok(giveAndPlay(room, p1, 'high_roller').error, 'high_roller máx 1 por rodada');
  p1.hand = [];

  assert.strictEqual(giveAndPlay(room, p2, 'second_chance').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'nerd_peek').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'host_whisper').ok, true);

  // Antes de QUESTION: nada vaza
  assert.strictEqual(room.getPrivateState(p2.id).nerdPeek, null);
  assert.strictEqual(room.getPrivateState(p2.id).hostWhisper, null);

  const correct = openQuestion(room);
  const p1Priv = room.getPrivateState(p1.id);
  const p2Priv = room.getPrivateState(p2.id);

  assert.strictEqual(p1Priv.effects.eliminatedOptions.length, 3);
  assert.strictEqual(p1Priv.effects.eliminatedOptions.includes(correct), false);
  assert.strictEqual(p1Priv.effectiveQuestionTime, 28, 'extra_time soma +8s (20 -> 28)');
  assert.strictEqual(p2Priv.effectiveQuestionTime, 20);
  assert.ok(typeof p2Priv.hostWhisper === 'string' && p2Priv.hostWhisper.length > 0);
  assert.deepStrictEqual(p2Priv.nerdPeek, { totalVotes: 0, percentages: [0, 0, 0, 0] });

  // P3 responde fora do limite individual de 20s enquanto P1 (28s) ainda tem tempo!
  room.questionStartTime = Date.now() - 22000;
  assert.ok(room.submitAnswer(p3.id, correct).error.includes('Tempo esgotado'), 'P3 sem extra_time é rejeitado após 20.5s');

  // Restaura questionStartTime recente para testar P1 (high_roller <= 4s), P2 (second_chance + nerd_peek)
  room.questionStartTime = Date.now() - 2000;
  assert.strictEqual(room.submitAnswer(p1.id, correct).ok, true);
  const peekAfterP1 = room.getPrivateState(p2.id).nerdPeek;
  assert.strictEqual(peekAfterP1.totalVotes, 1);
  assert.strictEqual(peekAfterP1.percentages[correct], 100, 'nerd_peek reflete exclusivamente answers enviados');

  // second_chance em P2: 1ª errada dispara secondChanceTriggered sem gravar
  const wrongIdx = (correct + 1) % 4;
  const scRes = room.submitAnswer(p2.id, wrongIdx);
  assert.strictEqual(scRes.ok, false);
  assert.strictEqual(scRes.secondChanceTriggered, true);
  assert.strictEqual(scRes.wrongIndex, wrongIdx);
  assert.strictEqual(room.answers.has(p2.id), false);
  assert.ok(room.getPrivateState(p2.id).effects.eliminatedOptions.includes(wrongIdx));

  // 2ª tentativa de P2 acerta; P3 erra -> REVEAL
  assert.strictEqual(room.submitAnswer(p2.id, correct).ok, true);
  room.questionStartTime = Date.now() - 100;
  assert.strictEqual(room.submitAnswer(p3.id, (correct + 2) % 4).ok, true);
  assert.strictEqual(room.phase, 'REVEAL');

  const p1Rev = room.lastReveal.breakdown.find(b => b.playerId === p1.id);
  assert.ok(p1Rev.notes.some(n => n.includes('Aposta Alta (+150)')), 'high_roller deu +150 pós-multiplicador');
  assert.ok(p1Rev.notes.some(n => n.includes('1.5X')), 'hot_streak aplicou 1.5X');

  // merchant_coupon + hyper_inflation -> neutraliza para 1.0x e bloqueia 2º cupom
  room.startPreparationPhase();
  assert.strictEqual(giveAndPlay(room, p1, 'hyper_inflation').ok, true);
  assert.ok(giveAndPlay(room, p1, 'hyper_inflation').error, 'Bloqueia 2ª hyper_inflation enquanto pendente');
  p1.hand = [];
  assert.strictEqual(giveAndPlay(room, p1, 'merchant_coupon').ok, true);
  assert.ok(giveAndPlay(room, p1, 'merchant_coupon').error, 'Bloqueia 2º merchant_coupon');
  p1.hand = [];

  room.startMerchantPhase();
  assert.strictEqual(room.getPublicState().merchantInflation, 2);
  const item0 = room.merchantStock[0];
  const item1 = room.merchantStock[1];
  assert.strictEqual(item0.cost, item0.baseCost * 2);

  p1.score = 1000;
  p2.score = 1000;
  p1.hand = [];
  p2.hand = [];
  const buyWithCoupon = room.buyMerchantCard(p1.id, item0.stockId);
  assert.strictEqual(buyWithCoupon.paidCost, item0.baseCost, 'Cupom neutralizou inflação 2x para 1.0x');
  const buyWithoutCoupon = room.buyMerchantCard(p2.id, item1.stockId);
  assert.strictEqual(buyWithoutCoupon.paidCost, item1.baseCost * 2);

  // Ao sair do Mercador, cupom é consumido
  room.startPreparationPhase();
  assert.strictEqual(p1.merchantCouponActive, false);
});

// ==================== 4. DEFESAS, PRIORIDADE, ANTI-RICOCHETE E AUTO-DISPARO ====================
test('matriz de prioridade single, anti-pingue-pongue, clean_wipe e hand_lock/decoy_card', (t) => {
  const { room, p1, p2, p3 } = setupThreePlayerRoom(t);

  // 4A. Ordem de prioridade: vip_bunker > magic_mirror > divineArmor > lightning_rod > shady_lawyer > teflon_shield > decoy_card
  assert.strictEqual(giveAndPlay(room, p2, 'decoy_card').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'teflon_shield').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'shady_lawyer').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'lightning_rod').ok, true);

  // Ataque financeiro #1 -> lightning_rod intercepta ANTES de shady_lawyer e dá +60 PTS
  const p2BeforeRod = p2.score;
  assert.strictEqual(giveAndPlay(room, p1, 'point_tax', p2).blockedBy, undefined);
  assert.strictEqual(p2.score, p2BeforeRod + 60, 'lightning_rod ativou antes de shady_lawyer (+60 PTS)');
  assert.strictEqual(room.getPlayerEffects(p2.id).pointTax, false);

  // Ataque financeiro #2 -> shady_lawyer (sem consumir!) multa P1 em -50 PTS
  const p1BeforeLawyer = p1.score;
  assert.strictEqual(giveAndPlay(room, p1, 'point_thief', p2).ok, true);
  assert.strictEqual(p1.score, p1BeforeLawyer - 50, 'shady_lawyer multou atacante em -50 PTS');
  assert.strictEqual(room.getPlayerEffects(p2.id).pointThieves.length, 0);

  // Ataque não-financeiro #3 -> pula shady_lawyer e consome teflon_shield (não decoy_card)
  assert.strictEqual(giveAndPlay(room, p1, 'arctic_ice', p2).ok, true);
  assert.strictEqual(room.getPlayerEffects(p2.id).ice, false);
  assert.strictEqual(room.getPlayerEffects(p2.id).decoyArmed, true, 'decoy_card preservada após escudo');

  // Ataque #4 -> consome decoy_card
  assert.strictEqual(giveAndPlay(room, p1, 'squid_ink', p2).ok, true);
  assert.strictEqual(room.getPlayerEffects(p2.id).ink, false);
  assert.strictEqual(room.getPlayerEffects(p2.id).decoyArmed, false);

  // 4B. Anti-Pingue-Pongue: espelho reflete 1x; espelho do atacante original NÃO rebate de volta!
  room.startPreparationPhase();
  assert.strictEqual(giveAndPlay(room, p1, 'magic_mirror').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'teflon_shield').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'magic_mirror').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'cracked_screen', p2).ok, true);
  assert.strictEqual(room.getPlayerEffects(p1.id).cracked, true, 'Ricochete ignora espelho/escudo do atacante original');
  assert.strictEqual(room.getPlayerEffects(p1.id).mirrors, 1, 'Espelho do atacante não foi consumido pelo ricochete');

  // 4C. vip_bunker bloqueia tudo recebido e trava single após ativação
  room.startPreparationPhase();
  assert.strictEqual(giveAndPlay(room, p2, 'vip_bunker').ok, true);
  assert.ok(giveAndPlay(room, p2, 'squid_ink', p1).error, 'vip_bunker trava cartas single após ativado');
  p2.hand = [];
  assert.strictEqual(giveAndPlay(room, p1, 'legend_bank_heist', p2).ok, true);
  assert.strictEqual(p1.score, room.getPublicState().players.find(x => x.id === p1.id).score);
  assert.strictEqual(room.getPlayerEffects(p2.id).lostPointsToSabotage, false, 'vip_bunker bloqueou legend_bank_heist');

  // 4D. clean_wipe em PREPARATION (limpa após Chefe) e ao vivo em QUESTION
  room.startPreparationPhase();
  room.isBossRound = true;
  room.currentBoss = { id: 'yeti_freeze', name: 'Yeti', emoji: '🥶' };
  assert.strictEqual(giveAndPlay(room, p1, 'clean_wipe').ok, true);
  const cClean = openQuestion(room);
  assert.strictEqual(room.getPlayerEffects(p1.id).ice, false, 'clean_wipe em PREP limpou gelo do Yeti ao abrir QUESTION');
  assert.strictEqual(room.getPlayerEffects(p2.id).ice, true, 'P2 sem clean_wipe congelou');
  assert.strictEqual(giveAndPlay(room, p2, 'clean_wipe').ok, true);
  assert.strictEqual(room.getPlayerEffects(p2.id).ice, false, 'clean_wipe ao vivo em QUESTION descongelou P2');
  assert.strictEqual(room.submitAnswer(p2.id, cClean).ok, true, 'P2 responde normalmente após clean_wipe');

  // 4E. hand_lock + decoy_card auto-disparo da mão contra hand_swap / legend_black_hole
  room.startPreparationPhase();
  const p2Shield = room.deck.createInstance(room.deck.getCardDef('teflon_shield'));
  const p2HandLock = room.deck.createInstance(room.deck.getCardDef('hand_lock'));
  const p3Decoy = room.deck.createInstance(room.deck.getCardDef('decoy_card'));
  const p3Bonus = room.deck.createInstance(room.deck.getCardDef('quick_bonus'));
  p2.hand = [p2Shield, p2HandLock];
  p3.hand = [p3Decoy, p3Bonus];
  p1.hand = [];

  assert.strictEqual(giveAndPlay(room, p1, 'legend_black_hole').ok, true);
  assert.strictEqual(room.getPlayerEffects(p2.id).handLock, true, 'hand_lock auto-disparou da mão de P2');
  assert.ok(p2.hand.some(c => c.id === 'teflon_shield'), 'Carta real de P2 protegida');
  assert.ok(p3.hand.some(c => c.id === 'quick_bonus'), 'Carta real de P3 protegida pela isca');
  assert.strictEqual(p3.hand.some(c => c.id === 'decoy_card'), false, 'decoy_card consumida em confete');
  assert.strictEqual(p1.hand.length, 0, 'Ladrão recebeu 0 cartas reais');
});

// ==================== 5. CAOS GLOBAL & NOVAS LENDÁRIAS ====================
test('studio_blackout, money_rain, musical_chairs, mirror_room (não-latino) e time_bomb', (t) => {
  const { room, p1, p2, p3 } = setupThreePlayerRoom(t);

  // Força babel_curse não-latino em P2 com mirror_room -> degrada para [1,0,3,2]
  assert.strictEqual(giveAndPlay(room, p1, 'mirror_room').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'studio_blackout').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'money_rain').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'time_bomb').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'half_time', p2).ok, true); // não corta duas vezes!
  assert.strictEqual(giveAndPlay(room, p3, 'diplomatic_immunity').ok, true);

  room.getPlayerEffects(p2.id).babelLang = 'ru'; // russo (não-latino)
  const correct = openQuestion(room);

  assert.strictEqual(room.getEffectiveQuestionTime(room.getPlayerEffects(p2.id)), 10, 'time_bomb + half_time corta apenas 1x (20 -> 10)');
  assert.strictEqual(room.getEffectiveQuestionTime(room.getPlayerEffects(p3.id)), 20, 'Imunidade bloqueia corte de tempo da time_bomb');

  const p2Priv = room.getPrivateState(p2.id);
  const p3Priv = room.getPrivateState(p3.id);
  assert.strictEqual(p2Priv.mirrorRoom.degraded, true);
  assert.deepStrictEqual(p2Priv.mirrorRoom.order, [1, 0, 3, 2]);
  assert.strictEqual(p2Priv.flashlight.active, true);
  assert.strictEqual(p3Priv.mirrorRoom.active, false, 'Imunidade protege de mirror_room');
  assert.strictEqual(p3Priv.flashlight.active, false, 'Imunidade protege de studio_blackout');

  // time_bomb (2x) + money_rain (+100 pós-multiplicador) beneficiam também P3 imune!
  p1.score = 0; p2.score = 0; p3.score = 0;
  room.submitAnswer(p1.id, correct);
  room.answers.get(p1.id).elapsedMs = 10000; // speed=0
  room.submitAnswer(p2.id, (correct + 1) % 4);
  room.questionStartTime = Date.now() - 20000; // speed=0 para P3 (imune -> limite 20s)
  room.submitAnswer(p3.id, correct);
  assert.strictEqual(room.phase, 'REVEAL');
  // 100 * 2 + 100 (money_rain) = 300!
  assert.strictEqual(p3.score, 300, 'Imune recebe time_bomb 2x + money_rain +100 pós-mult');

  // musical_chairs + error_insurance nunca herda delta negativo
  room.startPreparationPhase();
  p1.score = 500; p2.score = 500; p3.score = 500;
  assert.strictEqual(giveAndPlay(room, p1, 'musical_chairs').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'sudden_death').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'error_insurance').ok, true);
  assert.strictEqual(giveAndPlay(room, p3, 'vip_bunker').ok, true); // imune a musical_chairs!

  const cChair = openQuestion(room);
  room.submitAnswer(p1.id, (cChair + 1) % 4); // P1 erra -> -150
  room.submitAnswer(p2.id, (cChair + 1) % 4); // P2 erra com error_insurance -> 0
  room.submitAnswer(p3.id, cChair); // P3 acerta -> fora da cadeira por vip_bunker
  assert.strictEqual(room.phase, 'REVEAL');
  // P1 (-150) deslizaria pro assento de P2 (que errou com error_insurance -> fica em 0!), P2 (0) desliza para P1 (0)!
  assert.strictEqual(p2.score, 500, 'error_insurance impede herdar delta negativo na Cadeira Musical');
  assert.strictEqual(p1.score, 500, 'P1 herdou o 0 de P2');
  assert.ok(p3.score >= 600, 'vip_bunker protegeu P3 da Cadeira Musical');
});

test('10 novas cartas lendárias + questionFetchSeq anti-race + Match Point seguro', async (t) => {
  const { room, p1, p2, p3 } = setupThreePlayerRoom(t);

  // 1. legend_director_remote + questionFetchSeq race condition
  const origGenerate = AIQuestionService.generateQuestion;
  let resolveSlowAi;
  let slowTheme = null;
  AIQuestionService.generateQuestion = ({ theme }) =>
    new Promise(resolve => {
      if (!slowTheme) {
        slowTheme = theme;
        resolveSlowAi = resolve;
      } else {
        resolve({
          theme,
          question: `Pergunta do novo tema ${theme}?`,
          options: ['A', 'B', 'C', 'D'],
          correctIndex: 1,
          source: 'ai'
        });
      }
    });
  t.after(() => {
    AIQuestionService.generateQuestion = origGenerate;
  });

  room.settings.geminiApiKey = 'fake_key_1234567890';
  room.startPreparationPhase();
  const oldTheme = room.currentTheme;
  const targetTheme = room.questionBank.getAllowedThemes().find(th => th !== oldTheme);

  assert.strictEqual(giveAndPlay(room, p1, 'legend_director_remote', null, { theme: targetTheme }).ok, true);
  assert.strictEqual(room.currentTheme, targetTheme);
  assert.ok(giveAndPlay(room, p2, 'legend_director_remote', null, { theme: oldTheme }).error, 'Máx 1x por rodada');
  p2.hand = [];

  await new Promise(r => setTimeout(r, 20));
  assert.ok(room.currentQuestion.question.includes(targetTheme));

  // Resposta atrasada da IA do tema anterior deve ser descartada por questionFetchSeq!
  if (resolveSlowAi) {
    resolveSlowAi({
      theme: oldTheme,
      question: 'PERGUNTA ANTIGA ATRASADA',
      options: ['1', '2', '3', '4'],
      correctIndex: 0,
      source: 'ai'
    });
  }
  await new Promise(r => setTimeout(r, 10));
  assert.ok(room.currentQuestion.question.includes(targetTheme), 'questionFetchSeq descartou resposta atrasada da IA');
  room.settings.geminiApiKey = '';

  // 2. legend_triple_or_nothing (3x no acerto; -150 no erro salvo por error_insurance)
  room.startPreparationPhase();
  p1.score = 100; p2.score = 100;
  assert.strictEqual(giveAndPlay(room, p1, 'legend_triple_or_nothing').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'legend_triple_or_nothing').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'error_insurance').ok, true);
  const cTriple = openQuestion(room);
  room.submitAnswer(p1.id, cTriple);
  room.answers.get(p1.id).elapsedMs = 20000; // base 100 -> 300
  room.submitAnswer(p2.id, (cTriple + 1) % 4); // erra com seguro -> 0
  room.submitAnswer(p3.id, (cTriple + 1) % 4);
  assert.strictEqual(p1.score, 400);
  assert.strictEqual(p2.score, 100);

  // 3. legend_leader_meteor (atinge 2º se autor for único líder; vip_bunker salva pontos + aplica ice)
  room.startPreparationPhase();
  p1.score = 1500; p2.score = 800; p3.score = 200;
  assert.strictEqual(giveAndPlay(room, p2, 'vip_bunker').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'legend_leader_meteor').ok, true);
  assert.strictEqual(p2.score, 800, 'vip_bunker salvou pontos de P2');
  assert.strictEqual(room.getPlayerEffects(p2.id).ice, true, 'Meteoro ainda aplicou ice em P2');

  // 4. legend_midas_touch (Match Point nunca encerra GAME_OVER) + legend_clone_card (6/5 -> descarta 2 no Mercador)
  p1.score = 1950;
  p1.hand = room.deck.draw(5);
  assert.strictEqual(giveAndPlay(room, p1, 'legend_midas_touch').ok, true);
  assert.strictEqual(p1.score, 2100, 'Mão de Midas deu +150 PTS');
  assert.strictEqual(room.phase, 'PREPARATION', 'Match Point em PREPARATION nunca dispara GAME_OVER');
  assert.strictEqual(room.getPublicState().players.find(pl => pl.id === p1.id).matchPoint, true);

  const cloneSource = p1.hand[0];
  assert.strictEqual(
    giveAndPlay(room, p1, 'legend_clone_card', null, { sourceCardInstanceId: cloneSource.instanceId }).ok,
    true
  );
  assert.strictEqual(p1.hand.length, 6, 'Clonagem permite 6 normais temporárias');

  room.startMerchantPhase();
  assert.strictEqual(room.getPrivateState(p1.id).neededMerchantDiscards, 2);
  assert.ok(room.buyMerchantCard(p1.id, room.merchantStock[0].stockId, p1.hand[0].instanceId).error, 'Com 6 normais exige 2 descartes');
  assert.strictEqual(
    room.buyMerchantCard(p1.id, room.merchantStock[0].stockId, [p1.hand[0].instanceId, p1.hand[1].instanceId]).ok,
    true
  );
  assert.strictEqual(p1.hand.length, 5, 'Voltou a <= 5 normais');
  assert.strictEqual(p1.midasFreeBuys, 0, 'Usou compra grátis da Mão de Midas');

  // 5. legend_rigged_judge + legend_time_freeze + legend_private_show
  room.startPreparationPhase();
  p1.score = 500; p2.score = 500; p3.score = 500;
  p1.correctStreak = 2;
  assert.strictEqual(giveAndPlay(room, p1, 'legend_rigged_judge').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'legend_time_freeze').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'high_roller').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'half_time', p2).ok, true); // cancelado por time_freeze
  assert.strictEqual(giveAndPlay(room, p2, 'legend_private_show').ok, true);
  assert.strictEqual(giveAndPlay(room, p3, 'nerd_peek').ok, true);

  const cLeg = openQuestion(room);
  assert.strictEqual(room.getEffectiveQuestionTime(room.getPlayerEffects(p2.id)), 28, 'time_freeze anulou half_time e deu +8s');
  // P2 responde aos 10s -> com time_freeze (-8s) vira 2s efetivo -> ativa high_roller (+150) e speedBonus alto!
  room.submitAnswer(p1.id, (cLeg + 1) % 4); // erra, salvo pelo Juiz Comprado!
  room.submitAnswer(p2.id, cLeg);
  room.answers.get(p2.id).elapsedMs = 10000;
  // Dono de legend_private_show (P2) fica excluído da enquete do nerd_peek!
  assert.strictEqual(room.getPrivateState(p3.id).nerdPeek.totalVotes, 1, 'nerd_peek exclui dono de legend_private_show');
  room.submitAnswer(p3.id, cLeg);
  room.answers.get(p3.id).elapsedMs = 1000;
  assert.strictEqual(room.phase, 'REVEAL');

  assert.strictEqual(p1.correctStreak, 2, 'Juiz Comprado preservou correctStreak');
  const p2Rev = room.lastReveal.breakdown.find(b => b.playerId === p2.id);
  const p3Rev = room.lastReveal.breakdown.find(b => b.playerId === p3.id);
  assert.ok(p2Rev.notes.some(n => n.includes('Aposta Alta (+150)')), 'time_freeze (-8s) ativou high_roller');
  assert.ok(p2Rev.notes.some(n => n.includes('Show Privado (+75)')));
  assert.strictEqual(p3.winStreak, 0, 'Show Privado zerou winStreak de rival não-imune');
  assert.ok(p2Rev.delta > p3Rev.delta);

  // 6. Extras: legend_zeus_fury vs lightning_rod, shady_lawyer vs robin_hood, legend_black_hole excedente >5 (+35 PTS), fake_hint + supreme_oracle, rigged_judge no Chefe
  room.startPreparationPhase();
  room.isBossRound = true;
  room.currentBoss = { id: 'chaos_joker', name: 'Coringa', emoji: '🃏' };
  p1.score = 1000; p2.score = 500; p3.score = 200;
  assert.strictEqual(giveAndPlay(room, p1, 'shady_lawyer').ok, true);
  assert.strictEqual(giveAndPlay(room, p3, 'robin_hood').ok, true);
  assert.strictEqual(p3.score, 150, 'shady_lawyer multou autor do Robin Hood em -50 PTS');
  assert.strictEqual(p1.score, 1000, 'shady_lawyer protegeu líder contra Robin Hood');

  assert.strictEqual(giveAndPlay(room, p2, 'lightning_rod').ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'legend_zeus_fury').ok, true);
  assert.strictEqual(p2.score, 560, 'lightning_rod interceptou Fúria de Zeus e deu +60 PTS');
  assert.strictEqual(room.getPlayerEffects(p2.id).ice, false);
  assert.strictEqual(room.getPlayerEffects(p2.id).ink, false);
  assert.ok(room.getPlayerEffects(p3.id).ice || room.getPlayerEffects(p3.id).ink, 'P3 sem defesa recebeu Gelo ou Tinta da Fúria de Zeus');

  p1.hand = ['arctic_ice', 'squid_ink', 'slow_motion', 'fake_hint', 'extra_time'].map(id =>
    room.deck.createInstance(room.deck.getCardDef(id))
  );
  p2.hand = ['arctic_ice', 'squid_ink'].map(id => room.deck.createInstance(room.deck.getCardDef(id)));
  p3.hand = ['slow_motion', 'extra_time'].map(id => room.deck.createInstance(room.deck.getCardDef(id)));
  const p1BeforeBH = p1.score;
  assert.strictEqual(giveAndPlay(room, p1, 'legend_black_hole').ok, true);
  assert.strictEqual(p1.hand.length, 5, 'Mão do ladrão permanece em 5 normais');
  assert.strictEqual(p1.score, p1BeforeBH + 70, '2 cartas excedentes viraram +35 PTS cada (+70 PTS)');

  assert.strictEqual(giveAndPlay(room, p1, 'legend_supreme_oracle').ok, true);
  assert.strictEqual(giveAndPlay(room, p2, 'fake_hint', p1).ok, true);
  assert.strictEqual(giveAndPlay(room, p3, 'legend_rigged_judge').ok, true);
  const cBoss = openQuestion(room);
  assert.strictEqual(room.getPrivateState(p1.id).fakeHint, null, 'fake_hint não exibe destaque quando Oráculo Supremo deixa só 1 opção');
  // P3 limpa Gelo/Tinta recebido de Zeus com clean_wipe ao vivo
  assert.strictEqual(giveAndPlay(room, p3, 'clean_wipe').ok, true);
  room.submitAnswer(p1.id, cBoss);
  room.submitAnswer(p2.id, cBoss);
  room.submitAnswer(p3.id, (cBoss + 1) % 4); // erra no Chefe com rigged_judge -> round((700 / 3) * 0.5) = 117
  const p3BossRev = room.lastReveal.breakdown.find(b => b.playerId === p3.id);
  assert.strictEqual(p3BossRev.delta, Math.round((700 / 3) * 0.5), 'Juiz Comprado no Chefe sem diluir acertadores');

  // 7. Botão Vermelho do Caos isolado para não causar rotação aleatória (musical_chairs) na seção 5
  room.isBossRound = false;
  room.currentBoss = null;
  room.inflationPending = false;
  room.startPreparationPhase();
  assert.strictEqual(giveAndPlay(room, p3, 'legend_chaos_button').ok, true);
  assert.strictEqual(room.roundEffects.activeChaosCardIds.length, 2, 'Botão Vermelho disparou 2 caos distintos');
  assert.strictEqual(new Set(room.roundEffects.activeChaosCardIds).size, 2);
});

// ==================== 6. MOMENTO DE DUELO (CADÊNCIA, ANTI-COLISÃO, SELEÇÃO & MATCH POINT) ====================
test('Momento de Duelo: cadência nos presets, anti-colisão, seleção justa e 2 jogadores sem 2 ou 1', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  const a = room.addPlayer({ socketId: 'a', name: 'A', avatar: 'supla' }).player;
  const b = room.addPlayer({ socketId: 'b', name: 'B', avatar: 'xuxu' }).player;
  const c = room.addPlayer({ socketId: 'c', name: 'C', avatar: 'samurai' }).player;
  const d = room.addPlayer({ socketId: 'd', name: 'D', avatar: 'wizard' }).player;

  // Cadência fast + orçamento de interrupção (boss > legendary > duel > merchant)
  room.updateSettings({ preset: 'fast', deckMode: 'chaos_total_63' });
  room.startVetoPhase();
  room.finishVetoPhase();
  assert.strictEqual(room.nextDuelMomentRound, 3);
  room.round = 3;
  room.isBossRound = false;
  assert.strictEqual(room.shouldTriggerDuelMoment(), true, 'Fast R3 permite duelo');
  room.startDuelMoment('odd_or_even');
  assert.strictEqual(room.nextDuelMomentRound, 6);
  room.round = 6; // Colisão duel vs merchant -> duel vence e adia merchant!
  assert.strictEqual(room.resolveRoundSegment(6), 'duel', 'Fast R6: duel vence merchant');
  assert.ok(room.pendingSegments.includes('merchant'), 'Merchant adiado para pendingSegments');
  assert.strictEqual(room.resolveRoundSegment(7), 'merchant', 'Fast R7: merchant adiado sai na janela livre');
  assert.strictEqual(room.pendingSegments.includes('merchant'), false);

  // Cadência standard + orçamento (legendary > duel > merchant e boss adia tudo)
  room.resetToLobby();
  room.updateSettings({ preset: 'standard', deckMode: 'chaos_total_63' });
  room.startVetoPhase();
  room.finishVetoPhase();
  assert.strictEqual(room.nextDuelMomentRound, 2);
  room.round = 4;
  room.nextDuelMomentRound = 4;
  room.isBossRound = false;
  assert.strictEqual(room.shouldTriggerDuelMoment(), false, 'Standard R4: legendary tem prioridade sobre duel');
  assert.strictEqual(room.resolveRoundSegment(4), 'legendary');
  assert.ok(room.pendingSegments.includes('duel'), 'Duel entra em pendingSegments ao perder para legendary');
  room.round = 5;
  room.isBossRound = true;
  assert.strictEqual(room.resolveRoundSegment(5), 'none', 'R5 Boss não dispara segmento paralelo');
  assert.ok(room.pendingSegments.includes('duel'), 'Duel continua na fila até janela livre');

  // Seleção justa por duelCount + proximidade + menor score = challengerId
  a.duelCount = 1; a.score = 500;
  b.duelCount = 1; b.score = 520;
  c.duelCount = 0; c.score = 100;
  d.duelCount = 0; d.score = 900;
  const { challenger, defender } = room.selectDuelists([a, b, c, d]);
  assert.deepStrictEqual([challenger.id, defender.id].sort(), [c.id, d.id].sort(), 'Rodízio escolhe menor duelCount');
  assert.strictEqual(challenger.id, c.id, 'Menor score assume challengerId');
  assert.strictEqual(c.duelCount, 1);
  assert.strictEqual(d.duelCount, 1);

  // Match Point no Momento de Duelo nunca dispara GAME_OVER direto
  a.duelCount = 5; b.duelCount = 5;
  c.duelCount = 0; d.duelCount = 0;
  c.score = 1950;
  d.score = 1950;
  room.startDuelMoment('odd_or_even');
  room.placeMiniGameBet(room.miniGame.active.challengerId, { amount: 200 });
  room.miniGame.startPlaySubphase();
  room.submitOddOrEven(room.miniGame.active.challengerId, { number: 2, parity: 'par' });
  room.submitOddOrEven(room.miniGame.active.defenderId, { number: 2 });
  assert.strictEqual(room.phase, 'MINIGAME_REVEAL', 'Momento de Duelo não chama finishGame no Match Point');
  assert.ok(Math.max(c.score, d.score) >= room.settings.targetScore);

  // Sala de 2 ativos nunca sorteia two_or_one
  room.resetToLobby();
  room.players.delete(c.id);
  room.players.delete(d.id);
  room.startVetoPhase();
  room.finishVetoPhase();
  for (let i = 0; i < 15; i++) {
    const picked = room.pickDuelMomentType(2);
    assert.notStrictEqual(picked, 'two_or_one', 'Sala com 2 ativos nunca sorteia two_or_one');
  }
});

// ==================== 7. BOT MANAGER & MARATHON / HAND_SWAP ====================
test('BotManager respeita regras das 63 cartas e hand_swap auto-dispara hand_lock/decoy_card', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'marathon' });
  const human = room.addPlayer({ socketId: 'h1', name: 'Human', avatar: 'supla' }).player;
  const bot1 = room.addBot();
  const bot2 = room.addBot();
  room.startVetoPhase();
  room.finishVetoPhase();

  // Marathon inicia Momento de Duelo na R2
  assert.strictEqual(room.nextDuelMomentRound, 2);

  // BotManager não joga hot_streak sem streak nem vip_bunker antes da hora nem clean_wipe em PREP
  bot1.correctStreak = 0;
  assert.strictEqual(
    room.botManager.isCardPlayableByBotInPrep(bot1, room.deck.getCardDef('hot_streak')),
    false
  );
  assert.strictEqual(
    room.botManager.isCardPlayableByBotInPrep(bot1, room.deck.getCardDef('clean_wipe')),
    false
  );
  assert.strictEqual(
    room.botManager.isCardPlayableByBotInPrep(bot1, room.deck.getCardDef('vip_bunker'), false),
    false
  );
  assert.strictEqual(
    room.botManager.isCardPlayableByBotInPrep(bot1, room.deck.getCardDef('vip_bunker'), true),
    true
  );

  // hand_swap com hand_lock e decoy_card ainda na mão
  const b1Bonus = room.deck.createInstance(room.deck.getCardDef('quick_bonus'));
  const b1Lock = room.deck.createInstance(room.deck.getCardDef('hand_lock'));
  const b2Decoy = room.deck.createInstance(room.deck.getCardDef('decoy_card'));
  const hShield = room.deck.createInstance(room.deck.getCardDef('teflon_shield'));
  bot1.hand = [b1Bonus, b1Lock];
  bot2.hand = [b2Decoy];
  human.hand = [hShield];

  assert.strictEqual(giveAndPlay(room, human, 'hand_swap').ok, true);
  assert.strictEqual(room.getPlayerEffects(bot1.id).handLock, true, 'hand_lock auto-disparou no hand_swap');
  assert.strictEqual(bot1.hand.length, 1, 'hand_lock consumida, carta real intacta');
  assert.strictEqual(bot2.hand.some(c => c.id === 'decoy_card'), false, 'decoy_card consumida como confete falso');
  assert.strictEqual(human.hand.length, 0, 'Carta real de human saiu e confete de bot2 se autodestruiu sem chegar em human');
  assert.strictEqual(bot2.hand.some(c => c.id === 'teflon_shield'), true, 'bot2 recebeu carta real de human');
});
