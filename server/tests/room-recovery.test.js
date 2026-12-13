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

test('jogador removido perde a sessão e deixa de participar da pergunta', t => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  const first = room.addPlayer({ socketId: 'first' }).player;
  const removed = room.addPlayer({ socketId: 'removed' }).player;
  const last = room.addPlayer({ socketId: 'last' }).player;
  const removedToken = removed.token;

  room.startVetoPhase({ skipVeto: true });
  room.startQuestionPhase();
  room.removePlayer(removed.id);
  assert.equal(removed.connected, false);
  assert.equal(room.addPlayer({ socketId: 'return', token: removedToken }).errorKey, 'lobby.sessionExpired');

  const answer = room.currentQuestion.correctIndex;
  assert.ok(room.submitAnswer(removed.id, answer).error);
  assert.equal(room.answers.has(removed.id), false);
  assert.ok(room.submitAnswer(first.id, answer).ok);
  assert.ok(room.submitAnswer(last.id, answer).ok);
  assert.equal(room.phase, 'REVEAL');
  assert.equal(removed.score, 0);
});

test('reconexão restaura o prazo do Tempo Extra sem reiniciar a pergunta', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_700_000_000_000 });
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({ preset: 'standard', questionTime: 20 });
  room.addPlayer({ socketId: 'first' });
  const guest = room.addPlayer({ socketId: 'guest' }).player;
  room.startVetoPhase({ skipVeto: true });
  room.getPlayerEffects(guest.id).extraTime = true;
  room.startQuestionPhase();
  const start = room.questionStartTime;
  assert.equal(room.phaseEndTime, start + 28_000);

  t.mock.timers.tick(4000);
  room.handleDisconnect('guest');
  assert.equal(room.phaseEndTime, start + 20_000);
  assert.equal(room.addPlayer({ socketId: 'guest-back', token: guest.token }).player.id, guest.id);
  assert.equal(room.phaseEndTime, start + 28_000);

  room.handleDisconnect('guest-back');
  assert.ok(room.pause().ok);
  t.mock.timers.tick(3000);
  assert.ok(room.addPlayer({ socketId: 'guest-paused', token: guest.token }).reconnected);
  assert.equal(room.phaseEndTime, null);
  assert.ok(room.resume().ok);
  assert.equal(room.phaseEndTime, start + 31_000);
  assert.equal(room.getPrivateState(guest.id).questionEndTime, room.phaseEndTime);
});

for (const paused of [false, true]) {
  test('veto reavalia participantes restantes' + (paused ? ' na retomada' : ' após desconexão'), t => {
    const manager = new RoomManager(null);
    const room = manager.createRoom('host');
    t.after(() => manager.destroyRoom(room.code));
    const first = room.addPlayer({ socketId: 'first' }).player;
    const second = room.addPlayer({ socketId: 'second' }).player;
    room.addPlayer({ socketId: 'third' });
    room.startVetoPhase();
    room.submitVetoVote(first.id, []);
    room.submitVetoVote(second.id, []);
    if (paused) assert.ok(room.pause().ok);

    room.handleDisconnect('third');
    if (paused) {
      assert.equal(room.phase, 'VETO');
      assert.ok(room.paused);
      assert.ok(room.resume().ok);
    }
    assert.equal(room.phase, 'PREPARATION');
  });
}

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

  const releasedToken = guest.token;
  room.handleDisconnect('guest-back');
  room.removePlayer(guest.id);
  assert.ok(room.addPlayer({ socketId: 'new-guest' }).player);
  assert.equal(room.addPlayer({ socketId: 'return', token: releasedToken }).errorKey, 'lobby.sessionExpired');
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
