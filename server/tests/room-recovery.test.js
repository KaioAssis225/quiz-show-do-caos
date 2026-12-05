import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { QuestionBank } from '../game/QuestionBank.js';
import { RoomManager } from '../game/RoomManager.js';

test('uma resposta de jogador desconectado não encerra a rodada antes dos jogadores ativos', t => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  const first = room.addPlayer({ socketId: 'first' }).player;
  const second = room.addPlayer({ socketId: 'second' }).player;
  const third = room.addPlayer({ socketId: 'third' }).player;

  room.startVetoPhase();
  room.finishVetoPhase();
  room.finishPreparationPhase();
  room.startQuestionPhase();
  const answer = room.currentQuestion.correctIndex;

  assert.equal(room.submitAnswer(first.id, answer).ok, true);
  room.handleDisconnect('first');
  assert.equal(room.submitAnswer(second.id, answer).ok, true);
  assert.equal(room.phase, 'QUESTION');
  assert.equal(room.submitAnswer(third.id, answer).ok, true);
  assert.equal(room.phase, 'REVEAL');
  assert.equal(room.lastReveal.breakdown.find(result => result.playerId === first.id).isCorrect, true);
});

test('capacidade é compartilhada e aloca a mesma vaga na reconexão', t => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  const host = room.addPlayer({ socketId: 'host' }).player;
  const guest = room.addPlayer({ socketId: 'guest' }).player;
  for (let i = 0; i < 5; i++) assert.ok(room.addBot());
  assert.ok(room.addPlayer({ socketId: 'last' }).player);
  assert.equal(room.addBot(), null);
  assert.ok(room.addPlayer({ socketId: 'extra' }).error);

  room.handleDisconnect('host');
  room.handleDisconnect('guest');
  const resumedHost = manager.rejoinHost(room.code, room.hostToken, 'host-back');
  assert.equal(resumedHost.hostPlayer.id, host.id);
  assert.equal(host.socketId, 'host-back');
  assert.equal(host.connected, true);
  const resumedGuest = room.addPlayer({ socketId: 'guest-back', token: guest.token });
  assert.equal(resumedGuest.player.id, guest.id);
  assert.equal(guest.socketId, 'guest-back');
  assert.ok(guest.connected);
  assert.equal(room.players.size, 8);
});

test('tradução com respostas repetidas é descartada e o sorteio usa um idioma válido', () => {
  const bank = new QuestionBank();
  const questions = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
  const untranslatedIndex = questions.findIndex(question => question.question.includes("substantivo composto 'guarda-chuva'"));
  assert.ok(untranslatedIndex >= 0);
  const untranslated = { ...questions[untranslatedIndex], baseIndex: untranslatedIndex };
  assert.equal(bank.getQuestionInLanguage(untranslated, 'en'), null);
  assert.equal(bank.pickRandomForeignLanguage(untranslated), null);

  const mixedIndex = questions.findIndex(question => question.question.includes("coletivo de 'lobos'"));
  assert.ok(mixedIndex >= 0);
  const mixed = { ...questions[mixedIndex], baseIndex: mixedIndex };
  assert.equal(bank.getQuestionInLanguage(mixed, 'en'), null);
  const language = bank.pickRandomForeignLanguage(mixed);
  assert.equal(language, 'de');
  assert.ok(bank.getQuestionInLanguage(mixed, language));
  assert.equal(bank.pickRandomForeignLanguage({ question: 'Pergunta personalizada' }), null);
});
