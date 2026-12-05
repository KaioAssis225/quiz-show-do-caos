process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RoomManager } from '../game/RoomManager.js';

function giveAndPlay(room, player, cardId, target = null) {
  const def = room.deck.getCardDef(cardId);
  const inst = room.deck.createInstance(def);
  player.hand.push(inst);
  return { inst, res: room.playCard(player.id, inst.instanceId, target?.id ?? null) };
}

test('trava anti-focus-fire limita 2 single-target por alvo, preserva carta na mão, reseta por rodada e libera globais/cap=0', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0 });
  assert.strictEqual(room.settings.focusFireCap, 2);

  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  const p3 = room.addPlayer({ socketId: 's3', name: 'P3', avatar: 'samurai' }).player;

  room.startVetoPhase();
  room.finishVetoPhase();
  p1.score = 300;
  p2.score = 1000;
  p3.score = 200;

  // 1ª e 2ª cartas single em P2 passam
  assert.strictEqual(giveAndPlay(room, p1, 'squid_ink', p2).res.ok, true);
  assert.strictEqual(giveAndPlay(room, p3, 'arctic_ice', p2).res.ok, true);

  const p2Public = room.getPublicState().players.find(pl => pl.id === p2.id);
  assert.strictEqual(p2Public.incomingSingleCount, 2);

  // 3ª carta single em P2 é rejeitada SEM consumir da mão!
  p3.hand = [];
  const third = giveAndPlay(room, p3, 'shaky_buttons', p2);
  assert.deepStrictEqual(third.res, { error: 'targetSaturated' });
  assert.strictEqual(p3.hand.length, 1, 'Carta rejeitada por targetSaturated permanece na mão');

  // Cartas globais e legend_leader_meteor NÃO são bloqueadas pelo cap!
  assert.strictEqual(giveAndPlay(room, p1, 'robin_hood').res.ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'legend_leader_meteor').res.ok, true);

  // BotManager não escolhe alvo saturado (escolhe P1 em vez de P2 que está 2/2)
  const botTarget = room.botManager.pickTargetForCard(p3, room.deck.getCardDef('shaky_buttons'));
  assert.strictEqual(botTarget, p1.id);

  // Nova PREPARATION zera incomingSingleCount
  room.startPreparationPhase();
  assert.strictEqual(room.getPublicState().players.find(pl => pl.id === p2.id).incomingSingleCount, 0);
  assert.strictEqual(giveAndPlay(room, p3, 'shaky_buttons', p2).res.ok, true);

  // focusFireCap = 0 remove limite
  room.settings.focusFireCap = 0;
  assert.strictEqual(giveAndPlay(room, p1, 'squid_ink', p2).res.ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'arctic_ice', p2).res.ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'tiny_text', p2).res.ok, true);
});

test('Torcida Grátis permite 1 palpite gratuito por duelo para endividados (+30 vitória / 0 derrota)', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  const c = room.addPlayer({ socketId: 's1', name: 'C', avatar: 'supla' }).player;
  const d = room.addPlayer({ socketId: 's2', name: 'D', avatar: 'xuxu' }).player;
  const debtor = room.addPlayer({ socketId: 's3', name: 'Endividado', avatar: 'samurai' }).player;
  const normalSpec = room.addPlayer({ socketId: 's4', name: 'Normal', avatar: 'wizard' }).player;

  c.score = 300;
  d.score = 300;
  debtor.score = -20;
  debtor.inDebt = true;
  normalSpec.score = 200;
  normalSpec.inDebt = false;

  // Duelo 1: Ímpar ou Par — Torcida Grátis acerta (+30 PTS e quita dívida porque -20 + 30 = +10 >= 0)
  room.miniGame.startMiniGame({
    type: 'odd_or_even',
    challengerId: c.id,
    defenderId: d.id,
    nextPhase: 'PREPARATION',
    triggeredBy: 'DUEL_MOMENT'
  });

  // Sem free: true, endividado continua bloqueado
  assert.ok(room.placeMiniGameBet(debtor.id, { pick: c.id }).error);
  // Com free: true, endividado consegue 1 palpite grátis
  assert.strictEqual(room.placeMiniGameBet(debtor.id, { pick: c.id, free: true }).ok, true);
  // 2º palpite grátis no mesmo duelo é rejeitado
  assert.ok(room.placeMiniGameBet(debtor.id, { pick: d.id, free: true }).error);

  room.placeMiniGameBet(c.id, { amount: 100 });
  room.placeMiniGameBet(normalSpec.id, { pick: d.id });
  assert.strictEqual(room.phase, 'MINIGAME_PLAY');

  // C vence (2 + 2 = 4 PAR)
  room.submitOddOrEven(c.id, { number: 2, parity: 'par' });
  room.submitOddOrEven(d.id, { number: 2 });
  assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
  assert.strictEqual(debtor.score, 10, 'Torcida Grátis vencedora pagou +30 PTS');
  assert.strictEqual(debtor.inDebt, false, 'Quitou dívida ao ficar com score >= 0');

  // Duelo 2: Tic Tac Toe — Torcida Grátis erra -> perde 0 PTS
  debtor.score = -80;
  debtor.inDebt = true;
  room.miniGame.startMiniGame({
    type: 'tic_tac_toe',
    challengerId: c.id,
    defenderId: d.id,
    nextPhase: 'PREPARATION',
    triggeredBy: 'DUEL_MOMENT'
  });
  assert.strictEqual(room.placeMiniGameBet(debtor.id, { pick: 'draw', free: true }).ok, true);
  room.placeMiniGameBet(c.id, { amount: 100 });
  room.placeMiniGameBet(normalSpec.id, { pick: c.id });
  // C vence em X(0), O(3), X(1), O(4), X(2)
  room.submitTttMove(c.id, 0);
  room.submitTttMove(d.id, 3);
  room.submitTttMove(c.id, 1);
  room.submitTttMove(d.id, 4);
  room.submitTttMove(c.id, 2);
  assert.strictEqual(room.phase, 'MINIGAME_REVEAL');
  assert.strictEqual(debtor.score, -80, 'Torcida Grátis perdedora perde 0 PTS');
  assert.strictEqual(debtor.inDebt, true);
});

test('bloqueia jogar debuff single-target duplicado (ex.: 2x Tinta de Lula) no mesmo alvo sem consumir carta e libera após Escudo', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_dup_debuff');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0, focusFireCap: 0 });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  const p3 = room.addPlayer({ socketId: 's3', name: 'P3', avatar: 'lulu' }).player;

  room.startVetoPhase({ skipVeto: true });
  p1.hand = [];

  // 1ª Tinta de Lula em P2 aplica ink=true e conta 1 ataque
  assert.strictEqual(giveAndPlay(room, p1, 'squid_ink', p2).res.ok, true);
  assert.strictEqual(room.getPlayerEffects(p2.id).ink, true);
  assert.strictEqual(room.getPublicState().players.find(pl => pl.id === p2.id).incomingSingleCount, 1);

  // 2ª Tinta de Lula no mesmo P2 é bloqueada, preserva a carta na mão e não sobe incomingSingleCount
  const dup = giveAndPlay(room, p1, 'squid_ink', p2);
  assert.ok(dup.res.error, 'Deve retornar erro ao tentar duplicar Tinta de Lula no mesmo alvo');
  assert.strictEqual(p1.hand.length, 1, 'Carta duplicada rejeitada permanece na mão');
  assert.strictEqual(room.getPublicState().players.find(pl => pl.id === p2.id).incomingSingleCount, 1);

  // A mesma carta rejeitada pode ser jogada em outro rival (P3)
  const ontoP3 = room.playCard(p1.id, dup.inst.instanceId, p3.id);
  assert.strictEqual(ontoP3.ok, true);
  assert.strictEqual(room.getPlayerEffects(p3.id).ink, true);

  // Se o 1º ataque em P2 foi bloqueado por Escudo de Teflon, a 2ª Tinta de Lula passa normalmente
  room.startPreparationPhase();
  p1.hand = [];
  assert.strictEqual(giveAndPlay(room, p2, 'teflon_shield').res.ok, true);
  assert.strictEqual(giveAndPlay(room, p1, 'squid_ink', p2).res.ok, true);
  assert.strictEqual(room.getPlayerEffects(p2.id).ink, false, 'Escudo absorveu a 1ª Tinta');
  assert.strictEqual(giveAndPlay(room, p1, 'squid_ink', p2).res.ok, true, 'Sem efeito ativo, a 2ª Tinta passa');
  assert.strictEqual(room.getPlayerEffects(p2.id).ink, true);
});
