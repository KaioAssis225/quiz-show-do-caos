process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { attachSocketHandlers, roomManager as serverRoomManager } from '../server.js';
import { RoomManager } from '../game/RoomManager.js';

function createMockSocket(id) {
  const emitter = new EventEmitter();
  emitter.id = id;
  emitter.data = {};
  emitter.join = () => {};
  return emitter;
}

test('W4-T03: sem DEBUG=1, handlers debug:* não existem e emitir debug:giveCard não altera o estado', (t) => {
  const prevDebug = process.env.DEBUG;
  delete process.env.DEBUG;
  t.after(() => {
    if (prevDebug === undefined) delete process.env.DEBUG;
    else process.env.DEBUG = prevDebug;
  });

  const hostSock = createMockSocket('host_nodebug');
  const p1Sock = createMockSocket('p1_nodebug');
  attachSocketHandlers(hostSock);
  attachSocketHandlers(p1Sock);

  assert.strictEqual(hostSock.listenerCount('debug:giveCard'), 0);
  assert.strictEqual(hostSock.listenerCount('debug:forcePhase'), 0);

  let created = null;
  hostSock.emit('host:createRoom', {}, (res) => {
    created = res;
  });
  const room = serverRoomManager.getRoom(created.code);
  t.after(() => serverRoomManager.destroyRoom(created.code, 'manual'));

  let joinRes = null;
  p1Sock.emit('player:join', { code: created.code, name: 'Ana', avatar: 'supla' }, (res) => {
    joinRes = res;
  });
  room.addBot();
  room.startVetoPhase({ skipVeto: true });

  const p1 = room.players.get(joinRes.playerId);
  const handBefore = p1.hand.map(c => c.instanceId);
  const scoreBefore = p1.score;

  hostSock.emit('debug:giveCard', { playerId: p1.id, cardId: 'legend_zeus_fury' });
  hostSock.emit('debug:setScore', { playerId: p1.id, score: 9999 });
  hostSock.emit('debug:forcePhase', { phase: 'MERCHANT' });

  assert.deepStrictEqual(p1.hand.map(c => c.instanceId), handBefore);
  assert.strictEqual(p1.score, scoreBefore);
  assert.strictEqual(room.phase, 'PREPARATION');
});

test('W4-T03: com DEBUG=1, todos os 7 eventos debug:* funcionam apenas para o Host', (t) => {
  const prevDebug = process.env.DEBUG;
  process.env.DEBUG = '1';
  t.after(() => {
    if (prevDebug === undefined) delete process.env.DEBUG;
    else process.env.DEBUG = prevDebug;
  });

  const hostSock = createMockSocket('host_with_debug');
  const p1Sock = createMockSocket('p1_with_debug');
  attachSocketHandlers(hostSock);
  attachSocketHandlers(p1Sock);

  let created = null;
  hostSock.emit('host:createRoom', {}, (res) => {
    created = res;
  });
  const room = serverRoomManager.getRoom(created.code);
  t.after(() => serverRoomManager.destroyRoom(created.code, 'manual'));

  let joinRes = null;
  p1Sock.emit('player:join', { code: created.code, name: 'Beto', avatar: 'xuxu' }, (res) => {
    joinRes = res;
  });
  room.addBot();
  room.startVetoPhase({ skipVeto: true });

  const p1 = room.players.get(joinRes.playerId);
  const prevHandLen = p1.hand.length;

  // Jogador comum NÃO tem permissão mesmo com DEBUG=1
  p1Sock.emit('debug:setScore', { playerId: p1.id, score: 4444 });
  assert.strictEqual(p1.score, 0);

  let resGive = null;
  hostSock.emit('debug:giveCard', { playerId: p1.id, cardId: 'legend_zeus_fury' }, (r) => {
    resGive = r;
  });
  assert.strictEqual(resGive?.ok, true);
  assert.strictEqual(p1.hand.length, prevHandLen + 1);

  hostSock.emit('debug:setScore', { playerId: p1.id, score: 888 });
  assert.strictEqual(p1.score, 888);

  hostSock.emit('debug:summonBoss', { bossId: 'purple_owl' });
  assert.strictEqual(room.isBossRound, true);
  assert.strictEqual(room.currentBoss.id, 'purple_owl');

  hostSock.emit('debug:setAct', { act: 3 });
  assert.strictEqual(room.currentAct, 3);

  hostSock.emit('debug:freezeTimer', { freeze: true });
  assert.strictEqual(room.paused, true);
  hostSock.emit('debug:freezeTimer', { freeze: false });
  assert.strictEqual(room.paused, false);

  hostSock.emit('debug:triggerEvent', { type: 'bomb_vaults' });
  assert.strictEqual(room.lastLegendaryEvent, 'bomb_vaults');

  hostSock.emit('debug:forcePhase', { phase: 'MERCHANT' });
  assert.strictEqual(room.phase, 'MERCHANT');
});

test('W4-T06: Veto rápido sorteia exatamente vetoPoolSize=8 temas distintos e vetoPoolSize=0 pula o Veto', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_veto_pool');
  t.after(() => manager.destroyRoom(room.code));

  room.addPlayer({ socketId: 'p1', name: 'P1', avatar: 'supla' });
  room.addBot();

  // Padrão = 8 temas distintos e válidos
  assert.strictEqual(room.settings.vetoPoolSize, 8);
  const resDefault = room.startVetoPhase();
  assert.strictEqual(resDefault.ok, true);
  assert.strictEqual(room.phase, 'VETO');

  const pub = room.getPublicState();
  const allValid = new Set(room.questionBank.getThemes());
  assert.strictEqual(pub.vetoThemes.length, 8);
  assert.strictEqual(new Set(pub.vetoThemes).size, 8);
  for (const theme of pub.vetoThemes) {
    assert.ok(allValid.has(theme), `Tema inválido no Veto rápido: ${theme}`);
  }

  // vetoPoolSize = 0 -> pula Veto
  room.resetToLobby();
  room.updateSettings({ vetoPoolSize: 0 });
  const resSkip = room.startVetoPhase();
  assert.strictEqual(resSkip.skippedVeto, true);
  assert.strictEqual(room.phase, 'PREPARATION');
});

test('allowedDifficulties filtra perguntas na Rodada 1, no Chefe e faz fallback seguro se vazio', async (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_diff_filter');
  t.after(() => manager.destroyRoom(room.code));

  room.addPlayer({ socketId: 'p1', name: 'P1', avatar: 'supla' });
  room.addBot();

  // Padrão inicial: todos os 5 níveis liberados
  assert.deepStrictEqual(room.settings.allowedDifficulties, [1, 2, 3, 4, 5]);

  // Array vazio ou inválido volta para [1, 2, 3, 4, 5]
  room.updateSettings({ allowedDifficulties: [] });
  assert.deepStrictEqual(room.settings.allowedDifficulties, [1, 2, 3, 4, 5]);
  room.updateSettings({ allowedDifficulties: [0, 99, 'abc'] });
  assert.deepStrictEqual(room.settings.allowedDifficulties, [1, 2, 3, 4, 5]);

  // Seleção apenas de níveis difíceis [4, 5] com normalização/ordenação
  room.updateSettings({ allowedDifficulties: [5, 4, '5', 0], bossInterval: 0, merchantInterval: 0 });
  assert.deepStrictEqual(room.settings.allowedDifficulties, [4, 5]);

  // Rodada 1 (curva natural seria 1..3) deve respeitar [4, 5] em reading e question
  room.round = 1;
  room.isBossRound = false;
  room.currentTheme = 'ciencia';

  for (let i = 0; i < 6; i++) {
    room.phase = 'PREPARATION';
    room.currentQuestion = null;
    room.startQuestionReadingPhase();
    assert.ok(
      [4, 5].includes(room.currentQuestion?.difficulty),
      `Esperava dificuldade 4 ou 5 na leitura da Rodada 1, veio ${room.currentQuestion?.difficulty}`
    );

    room.phase = 'PREPARATION';
    room.currentQuestion = null;
    room.startQuestionPhase();
    assert.ok(
      [4, 5].includes(room.currentQuestion?.difficulty),
      `Esperava dificuldade 4 ou 5 na pergunta da Rodada 1, veio ${room.currentQuestion?.difficulty}`
    );
  }

  // Rodada de Chefe (curva natural seria 3..5) com filtro [1, 2] deve respeitar [1, 2] inclusive no prefetch
  room.resetToLobby();
  assert.deepStrictEqual(room.settings.allowedDifficulties, [4, 5]);
  room.updateSettings({ allowedDifficulties: [2, 1] });
  assert.deepStrictEqual(room.settings.allowedDifficulties, [1, 2]);
  room.round = 4;
  room.isBossRound = true;
  room.currentTheme = 'historia';

  for (let i = 0; i < 6; i++) {
    room.phase = 'PREPARATION';
    room.currentQuestion = null;
    await room.prefetchQuestion(4);
    assert.ok(
      [1, 2].includes(room.currentQuestion?.difficulty),
      `Esperava dificuldade 1 ou 2 no prefetch do Chefe, veio ${room.currentQuestion?.difficulty}`
    );

    room.phase = 'PREPARATION';
    room.currentQuestion = null;
    room.startQuestionPhase();
    assert.ok(
      [1, 2].includes(room.currentQuestion?.difficulty),
      `Esperava dificuldade 1 ou 2 na pergunta do Chefe, veio ${room.currentQuestion?.difficulty}`
    );
  }
});
