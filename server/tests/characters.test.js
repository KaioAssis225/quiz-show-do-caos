import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS_BY_ID } from '../../shared/characters.mjs';
import { RoomManager } from '../game/RoomManager.js';

test('jogadores e bots compartilham o elenco ilustrado sem repetir personagens na sala', (t) => {
  const room = new RoomManager(null).createRoom('host');
  t.after(() => room.destroy());

  const { player } = room.addPlayer({ socketId: 'human', name: 'Kaio', avatar: 'supla' });
  const rematch = room.addPlayer({ socketId: 'human-reconnected', token: player.token });
  assert.equal(rematch.player.avatar, 'supla');
  assert.ok(room.addPlayer({ socketId: 'second-human', avatar: 'supla' }).error);

  for (let index = 0; index < 7; index++) {
    assert.ok(CHARACTERS_BY_ID.has(room.addBot().avatar));
  }
  assert.equal(new Set(room.getPublicState().players.map(p => p.characterId)).size, 8);
  assert.equal(room.getPrivateState(player.id).characterId, 'supla');
});

test('avatares legados ou ausentes recebem personagem válido e único de CHARACTERS_BY_ID', (t) => {
  const room = new RoomManager(null).createRoom('host');
  t.after(() => room.destroy());

  const legacy = room.addPlayer({ socketId: 'legacy', name: 'Legado', avatar: 'samurai' });
  assert.equal(legacy.error, undefined);
  assert.ok(CHARACTERS_BY_ID.has(legacy.player.avatar));
  assert.equal(legacy.player.characterId, legacy.player.avatar);
  const picked = CHARACTERS_BY_ID.get(legacy.player.avatar);
  assert.equal(legacy.player.emoji, picked.emoji);
  assert.equal(legacy.player.color, picked.color);

  for (const oldAvatar of ['wizard', 'octopus', 'dragon', 'sumo', 'showhost', '', null]) {
    const res = room.addPlayer({ socketId: `sock-${String(oldAvatar)}`, avatar: oldAvatar });
    assert.equal(res.error, undefined);
    assert.ok(CHARACTERS_BY_ID.has(res.player.avatar));
    assert.equal(res.player.characterId, res.player.avatar);
  }

  assert.equal(new Set(room.getPublicState().players.map(p => p.characterId)).size, 8);
});

test('expressões acompanham acertos, erros, sabotagens e a defesa', (t) => {
  const room = new RoomManager(null).createRoom('host');
  t.after(() => room.destroy());
  room.updateSettings({ bossInterval: 0 });
  const { player } = room.addPlayer({ socketId: 'player', avatar: 'supla' });
  const { player: rival } = room.addPlayer({ socketId: 'rival', avatar: 'xuxu' });
  const mood = actor => room.getPublicState().players.find(p => p.id === actor.id).mood;
  const play = (actor, cardId, target) => {
    const card = room.deck.createInstance(room.deck.catalog.find(c => c.id === cardId));
    actor.hand.push(card);
    assert.equal(room.playCard(actor.id, card.instanceId, target?.id).ok, true);
  };
  const answer = (ourOption, rivalOption) => {
    room.startQuestionReadingPhase();
    room.startQuestionPhase();
    if (room.getPlayerEffects(rival.id).ice) room.getPlayerEffects(rival.id).iceCleared = true;
    room.questionStartTime = Date.now() - 1000;
    const correct = room.currentQuestion.correctIndex;
    assert.equal(room.submitAnswer(rival.id, rivalOption ? correct : (correct + 1) % 4).ok, true);
    room.answers.get(rival.id).elapsedMs = 100;
    assert.equal(room.submitAnswer(player.id, ourOption ? correct : (correct + 1) % 4).ok, true);
    assert.equal(room.phase, 'REVEAL');
  };

  assert.equal(mood(player), 'neutro');
  room.startPreparationPhase();
  play(rival, 'magic_mirror');
  play(player, 'shaky_buttons', rival);
  assert.equal(mood(player), 'maldoso');
  assert.equal(mood(rival), 'feliz');
  answer(true, true);
  assert.equal(mood(player), 'feliz');

  room.startPreparationPhase();
  play(player, 'arctic_ice', rival);
  assert.equal(mood(rival), 'triste');
  answer(false, true);
  assert.equal(mood(player), 'triste');

  room.startPreparationPhase();
  assert.equal(mood(player), 'maldoso');
  answer(true, true);
  room.startPreparationPhase();
  assert.equal(mood(player), 'neutro');
  answer(true, true);
  room.startPreparationPhase();
  answer(true, true);
  assert.equal(player.winStreak, 0, 'O outro jogador acertou mais rápido nas três rodadas');
  assert.equal(mood(player), 'implacavel');
  assert.equal(room.getPrivateState(player.id).mood, 'implacavel');

  room.startPreparationPhase();
  answer(false, true);
  assert.equal(mood(player), 'triste');
  room.resetToLobby();
  assert.equal(mood(player), 'neutro');
});
