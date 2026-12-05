process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS, CHARACTERS_BY_ID } from '../../shared/characters.mjs';
import { computeNightAwards } from '../game/GameRoom.js';
import { RoomManager } from '../game/RoomManager.js';

function giveAndPlay(room, player, cardId, target = null, meta = {}) {
  const def = room.deck.getCardDef(cardId);
  assert.ok(def, `Carta ${cardId} deve existir no catálogo`);
  const inst = room.deck.createInstance(def);
  player.hand.push(inst);
  return room.playCard(player.id, inst.instanceId, target?.id ?? null, meta);
}

test('W2-T02: fallback de avatares legados e bots usam exclusivamente CHARACTERS sem repetição', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  const legacyIds = ['samurai', 'wizard', 'octopus', 'dragon', 'sumo', 'showhost'];
  const joined = legacyIds.map((legacyAvatar, idx) =>
    room.addPlayer({ socketId: `s-${idx}`, name: `L${idx}`, avatar: legacyAvatar })
  );

  for (const res of joined) {
    assert.equal(res.error, undefined);
    assert.ok(CHARACTERS_BY_ID.has(res.player.avatar));
    assert.equal(res.player.characterId, res.player.avatar);
    const char = CHARACTERS_BY_ID.get(res.player.avatar);
    assert.equal(res.player.emoji, char.emoji);
    assert.equal(res.player.color, char.color);
  }

  const bot1 = room.addBot();
  const bot2 = room.addBot();
  assert.ok(bot1 && bot2);
  assert.ok(CHARACTERS.some(c => c.id === bot1.avatar));
  assert.ok(CHARACTERS.some(c => c.id === bot2.avatar));

  const publicPlayers = room.getPublicState().players;
  assert.equal(publicPlayers.length, 8);
  assert.equal(new Set(publicPlayers.map(p => p.avatar)).size, 8);
  assert.equal(new Set(publicPlayers.map(p => p.characterId)).size, 8);
});

test('W2-T06: publicState.players[].hasAnswered reflete travamento da resposta em QUESTION e limpa na nova rodada', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'fast', bossInterval: 0, merchantInterval: 0, deckMode: 'chaos_total_63' });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;

  room.startVetoPhase();
  room.finishVetoPhase();
  assert.equal(giveAndPlay(room, p1, 'second_chance').ok, true);
  assert.equal(giveAndPlay(room, p2, 'butter_fingers', p1).ok, true);

  room.startQuestionReadingPhase();
  room.startQuestionPhase();

  const hasAnswered = id => room.getPublicState().players.find(p => p.id === id).hasAnswered;
  assert.equal(hasAnswered(p1.id), false);
  assert.equal(hasAnswered(p2.id), false);

  const correctIdx = room.currentQuestion.correctIndex;
  const wrongIdx = (correctIdx + 1) % 4;

  // Escorregão de butter_fingers não trava resposta ainda
  const slip = room.submitAnswer(p1.id, wrongIdx);
  assert.equal(slip.slipped, true);
  assert.equal(hasAnswered(p1.id), false);

  // Segunda Chance no erro também não trava resposta ainda
  const second = room.submitAnswer(p1.id, wrongIdx);
  assert.equal(second.secondChanceTriggered, true);
  assert.equal(hasAnswered(p1.id), false);

  // Confirma resposta de P1: hasAnswered vira true apenas para P1
  assert.equal(room.submitAnswer(p1.id, correctIdx).ok, true);
  assert.equal(room.phase, 'QUESTION');
  assert.equal(hasAnswered(p1.id), true);
  assert.equal(hasAnswered(p2.id), false);

  // P2 responde e avança para REVEAL -> nova PREPARATION limpa hasAnswered
  assert.equal(room.submitAnswer(p2.id, correctIdx).ok, true);
  assert.equal(room.phase, 'REVEAL');
  room.startPreparationPhase();
  assert.equal(hasAnswered(p1.id), false);
  assert.equal(hasAnswered(p2.id), false);
});

test('W2-T07: battleFeed inclui { cardId, authorId, targetId, ts } para todas as famílias, defesas e lendárias', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({
    preset: 'standard',
    bossInterval: 0,
    merchantInterval: 0,
    deckMode: 'chaos_total_63',
    focusFireCap: 0
  });
  const p1 = room.addPlayer({ socketId: 's1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'P2', avatar: 'xuxu' }).player;
  const p3 = room.addPlayer({ socketId: 's3', name: 'P3', avatar: 'betao' }).player;

  room.startVetoPhase();
  room.finishVetoPhase();
  p1.score = 600;
  p2.score = 400;
  p3.score = 200;

  const assertTopFeed = (cardId, authorId, targetId = null) => {
    const top = room.getPublicState().battleFeed[0];
    assert.ok(top, `Feed deve existir para ${cardId}`);
    assert.ok(typeof top.id === 'string' && top.id.length > 0);
    assert.ok(typeof top.text === 'string' && top.text.length > 0);
    assert.ok(typeof top.ts === 'number' && top.ts > 0);
    assert.equal(top.cardId, cardId);
    assert.equal(top.authorId, authorId);
    assert.equal(top.targetId, targetId);
  };

  // Self buff & defense cards
  assert.equal(giveAndPlay(room, p1, 'double_points').ok, true);
  assertTopFeed('double_points', p1.id, null);

  assert.equal(giveAndPlay(room, p1, 'legend_midas_touch').ok, true);
  assertTopFeed('legend_midas_touch', p1.id, null);

  assert.equal(giveAndPlay(room, p2, 'teflon_shield').ok, true);
  assertTopFeed('teflon_shield', p2.id, null);

  // Single bloqueado por teflon_shield ainda registra cardId da jogada + autor + alvo
  assert.equal(giveAndPlay(room, p1, 'shaky_buttons', p2).ok, true);
  assertTopFeed('shaky_buttons', p1.id, p2.id);

  // Single refletido por magic_mirror + bloqueado por legend_divine_armor
  assert.equal(giveAndPlay(room, p2, 'magic_mirror').ok, true);
  assertTopFeed('magic_mirror', p2.id, null);
  assert.equal(giveAndPlay(room, p1, 'legend_divine_armor').ok, true);
  assertTopFeed('legend_divine_armor', p1.id, null);
  assert.equal(giveAndPlay(room, p1, 'squid_ink', p2).ok, true);
  assertTopFeed('squid_ink', p1.id, p2.id);

  // Outras defesas single: lightning_rod, shady_lawyer, decoy_card, vip_bunker
  assert.equal(giveAndPlay(room, p3, 'lightning_rod').ok, true);
  assertTopFeed('lightning_rod', p3.id, null);
  assert.equal(giveAndPlay(room, p1, 'cracked_screen', p3).ok, true);
  assertTopFeed('cracked_screen', p1.id, p3.id);

  assert.equal(giveAndPlay(room, p3, 'shady_lawyer').ok, true);
  assertTopFeed('shady_lawyer', p3.id, null);
  assert.equal(giveAndPlay(room, p1, 'legend_bank_heist', p3).ok, true);
  assertTopFeed('legend_bank_heist', p1.id, p3.id);

  assert.equal(giveAndPlay(room, p3, 'decoy_card').ok, true);
  assertTopFeed('decoy_card', p3.id, null);
  assert.equal(giveAndPlay(room, p1, 'legend_royal_leech', p3).ok, true);
  assertTopFeed('legend_royal_leech', p1.id, p3.id);

  assert.equal(giveAndPlay(room, p3, 'vip_bunker').ok, true);
  assertTopFeed('vip_bunker', p3.id, null);
  assert.equal(giveAndPlay(room, p1, 'tiny_text', p3).ok, true);
  assertTopFeed('tiny_text', p1.id, p3.id);

  // Single direto sem defesa + Global Caos + Global Lendárias
  room.startPreparationPhase();
  p2.hand = [room.deck.createInstance(room.deck.getCardDef('hand_lock'))];
  p3.hand = [room.deck.createInstance(room.deck.getCardDef('quick_bonus'))];

  assert.equal(giveAndPlay(room, p1, 'tv_static', p2).ok, true);
  assertTopFeed('tv_static', p1.id, p2.id);

  assert.equal(giveAndPlay(room, p1, 'hand_swap').ok, true);
  const feedAfterSwap = room.getPublicState().battleFeed;
  assert.ok(feedAfterSwap.some(ev => ev.cardId === 'hand_lock' && ev.authorId === p2.id && ev.targetId === null));
  assertTopFeed('hand_swap', p1.id, null);

  for (const globalCardId of [
    'sudden_death',
    'robin_hood',
    'money_rain',
    'legend_zeus_fury',
    'legend_leader_meteor',
    'legend_black_hole',
    'legend_private_show',
    'legend_director_remote',
    'legend_chaos_button'
  ]) {
    assert.equal(giveAndPlay(room, p1, globalCardId).ok, true);
    const matches = room.getPublicState().battleFeed.filter(
      ev => ev.cardId === globalCardId && ev.authorId === p1.id && ev.targetId === null
    );
    assert.ok(matches.length >= 1, `battleFeed deve registrar ${globalCardId}`);
  }

  // clean_wipe reativo em QUESTION
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  assert.equal(giveAndPlay(room, p2, 'clean_wipe').ok, true);
  assertTopFeed('clean_wipe', p2.id, null);
});

test('W2-T08: computeNightAwards e GameRoom suportam audienceAwards true/false e premiam até 3 jogadores fora do Top 3', (t) => {
  const players6 = [
    { id: 'p1', score: 2100 },
    { id: 'p2', score: 1800 },
    { id: 'p3', score: 1500 },
    { id: 'p4', score: 900 },
    { id: 'p5', score: 600 },
    { id: 'p6', score: 300 }
  ];

  // Top 3 domina métricas base, e p4 também lidera métricas de auditório, mas p5/p6 têm atividade
  const stats = {
    p1: { sabotages: 6, speedWins: 5, debtRounds: 0, bossKills: 2, defenses: 9, cardsPlayed: 15, totalCorrect: 10 },
    p2: { sabotages: 2, speedWins: 2, debtRounds: 0, bossKills: 1, defenses: 4, cardsPlayed: 8, totalCorrect: 8 },
    p3: { sabotages: 1, speedWins: 1, debtRounds: 1, bossKills: 0, defenses: 3, cardsPlayed: 6, totalCorrect: 7 },
    p4: { sabotages: 0, speedWins: 0, debtRounds: 0, bossKills: 0, defenses: 5, cardsPlayed: 10, totalCorrect: 6 },
    p5: { sabotages: 0, speedWins: 0, debtRounds: 0, bossKills: 0, defenses: 1, cardsPlayed: 4, totalCorrect: 3 },
    p6: { sabotages: 0, speedWins: 0, debtRounds: 0, bossKills: 0, defenses: 0, cardsPlayed: 1, totalCorrect: 4 }
  };

  assert.deepStrictEqual(computeNightAwards(stats, players6, { audienceAwards: false }), []);

  const enabled = computeNightAwards(stats, players6, { audienceAwards: true });
  const nonTop3Awards = enabled.filter(a => ['p4', 'p5', 'p6'].includes(a.playerId));
  assert.equal(new Set(nonTop3Awards.map(a => a.playerId)).size, 3, '3 jogadores fora do Top 3 devem ser premiados');
  assert.equal(enabled.find(a => a.awardId === 'iron_shield')?.playerId, 'p4');
  assert.equal(enabled.find(a => a.awardId === 'card_shark')?.playerId, 'p5');
  assert.equal(enabled.find(a => a.awardId === 'crowd_favorite')?.playerId, 'p6');

  // crowd_favorite nunca vai para jogador do Top 3 mesmo se ninguém fora do pódio tiver acertos
  const noNonTop3CorrectStats = {
    p1: { sabotages: 1, defenses: 2, cardsPlayed: 3, totalCorrect: 5 },
    p2: { sabotages: 0, defenses: 0, cardsPlayed: 0, totalCorrect: 4 },
    p3: { sabotages: 0, defenses: 0, cardsPlayed: 0, totalCorrect: 3 },
    p4: { sabotages: 0, defenses: 0, cardsPlayed: 1, totalCorrect: 0 }
  };
  const awards4 = computeNightAwards(noNonTop3CorrectStats, players6.slice(0, 4), { audienceAwards: true });
  assert.equal(awards4.find(a => a.awardId === 'crowd_favorite'), undefined);
  assert.equal(awards4.find(a => a.awardId === 'card_shark')?.playerId, 'p4');

  // Integração completa na GameRoom: rastreia defenses, cardsPlayed, totalCorrect e respeita settings.audienceAwards
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  assert.equal(room.settings.audienceAwards, true);
  assert.equal(room.getPublicState().settings.audienceAwards, true);

  room.updateSettings({ preset: 'fast', bossInterval: 0, merchantInterval: 0, deckMode: 'chaos_total_63', focusFireCap: 0 });
  const a1 = room.addPlayer({ socketId: 'a1', name: 'A1', avatar: 'supla' }).player;
  const a2 = room.addPlayer({ socketId: 'a2', name: 'A2', avatar: 'xuxu' }).player;
  const a3 = room.addPlayer({ socketId: 'a3', name: 'A3', avatar: 'betao' }).player;
  const a4 = room.addPlayer({ socketId: 'a4', name: 'A4', avatar: 'lulu' }).player;
  const a5 = room.addPlayer({ socketId: 'a5', name: 'A5', avatar: 'chorao' }).player;
  const a6 = room.addPlayer({ socketId: 'a6', name: 'A6', avatar: 'mana_aria' }).player;

  room.startVetoPhase();
  room.finishVetoPhase();

  a1.score = 900;
  a2.score = 700;
  a3.score = 500;
  a4.score = 50;
  a5.score = 30;
  a6.score = 10;

  // a4 defende ataque de a1; a5 joga mais cartas; a6 acerta a pergunta fora do pódio
  assert.equal(giveAndPlay(room, a4, 'teflon_shield').ok, true);
  assert.equal(giveAndPlay(room, a1, 'shaky_buttons', a4).ok, true);
  assert.equal(giveAndPlay(room, a5, 'quick_bonus').ok, true);
  assert.equal(giveAndPlay(room, a5, 'error_insurance').ok, true);

  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const cIdx = room.currentQuestion.correctIndex;
  const wIdx = (cIdx + 1) % 4;
  assert.equal(room.submitAnswer(a1.id, cIdx).ok, true);
  assert.equal(room.submitAnswer(a2.id, cIdx).ok, true);
  assert.equal(room.submitAnswer(a3.id, cIdx).ok, true);
  assert.equal(room.submitAnswer(a4.id, wIdx).ok, true);
  assert.equal(room.submitAnswer(a5.id, wIdx).ok, true);
  assert.equal(room.submitAnswer(a6.id, cIdx).ok, true);

  assert.equal(room.seriesStats[a4.id].defenses, 1);
  assert.equal(room.seriesStats[a5.id].cardsPlayed, 2);
  assert.equal(room.seriesStats[a6.id].totalCorrect, 1);

  room.finishGame(a1);
  const pubAwards = room.getPublicState().nightAwards;
  assert.equal(pubAwards.find(a => a.awardId === 'iron_shield')?.playerId, a4.id);
  assert.equal(pubAwards.find(a => a.awardId === 'card_shark')?.playerId, a5.id);
  assert.equal(pubAwards.find(a => a.awardId === 'crowd_favorite')?.playerId, a6.id);

  // Desligando audienceAwards -> finishGame retorna []
  room.resetToLobby();
  room.updateSettings({ audienceAwards: false });
  assert.equal(room.getPublicState().settings.audienceAwards, false);
  room.startVetoPhase();
  room.finishVetoPhase();
  room.finishGame(a1);
  assert.deepStrictEqual(room.getPublicState().nightAwards, []);
});
