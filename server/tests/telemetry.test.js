import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  flushTelemetry,
  hashDeviceId,
  sanitizeTelemetry,
  setTelemetryDir,
  track
} from '../telemetry.js';
import { RoomManager } from '../game/RoomManager.js';
import { attachSocketHandlers, roomManager as serverRoomManager } from '../server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TELEMETRY_FILE = path.resolve(__dirname, '../telemetry.js');

function createMockSocket(id) {
  const emitter = new EventEmitter();
  emitter.id = id;
  emitter.data = {};
  emitter.joinedRooms = [];
  emitter.join = (roomCode) => {
    emitter.joinedRooms.push(roomCode);
  };
  return emitter;
}

test('telemetry.js tem menos de 60 linhas e utilitários validam UUID e sanitização', () => {
  const lineCount = fs.readFileSync(TELEMETRY_FILE, 'utf8').split(/\r?\n/).length;
  assert.ok(lineCount < 60, `server/telemetry.js deve ter < 60 linhas (atual: ${lineCount})`);

  const uuid = crypto.randomUUID();
  const expected = crypto.createHash('sha256').update(uuid).digest('hex').slice(0, 16);
  assert.strictEqual(hashDeviceId(uuid), expected);
  assert.strictEqual(hashDeviceId('not-a-uuid'), null);
  assert.strictEqual(hashDeviceId(''), null);
  assert.strictEqual(hashDeviceId(null), null);

  const sanitized = sanitizeTelemetry({
    room_id: 'r1',
    name: 'Kaique',
    playerName: 'Vick',
    code: 'ABCD',
    roomCode: 'ABCD',
    ip: '127.0.0.1',
    nested: { name: 'Leak', ok: 42 }
  });
  assert.deepStrictEqual(sanitized, { room_id: 'r1', nested: { ok: 42 } });
});

test('TELEMETRY=off não cria diretório nem arquivo', async (t) => {
  const prevEnv = process.env.TELEMETRY;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qdc-tel-off-'));
  const targetDir = path.join(tmpDir, 'nested');
  setTelemetryDir(targetDir);
  process.env.TELEMETRY = 'off';
  t.after(() => {
    setTelemetryDir(null);
    if (prevEnv === undefined) delete process.env.TELEMETRY;
    else process.env.TELEMETRY = prevEnv;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  await track('room_created', { room_id: 'abc' });
  await flushTelemetry();
  assert.strictEqual(fs.existsSync(targetDir), false);
});

test('ciclo completo com revanche gera os 7 eventos JSONL sem PII e RoomManager repassa reasons', async (t) => {
  const prevEnv = process.env.TELEMETRY;
  const prevDir = process.env.TELEMETRY_DIR;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qdc-tel-on-'));
  setTelemetryDir(null);
  process.env.TELEMETRY_DIR = tmpDir;
  delete process.env.TELEMETRY;

  t.after(() => {
    setTelemetryDir(null);
    if (prevEnv === undefined) delete process.env.TELEMETRY;
    else process.env.TELEMETRY = prevEnv;
    if (prevDir === undefined) delete process.env.TELEMETRY_DIR;
    else process.env.TELEMETRY_DIR = prevDir;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  const hostDeviceId = crypto.randomUUID();
  const hostSocket = createMockSocket('host_tel_1');
  const p1Socket = createMockSocket('p1_tel_1');
  attachSocketHandlers(hostSocket);
  attachSocketHandlers(p1Socket);

  let createdRes = null;
  hostSocket.emit(
    'host:createRoom',
    { hostDeviceId, source: 'guest_cta', uiLang: 'pt' },
    (res) => {
      createdRes = res;
    }
  );
  assert.ok(createdRes?.ok);
  const room = serverRoomManager.getRoom(createdRes.code);
  assert.ok(room);
  t.after(() => serverRoomManager.destroyRoom(createdRes.code, 'manual'));

  room.updateSettings({ targetScore: 500, bossInterval: 0, merchantInterval: 0 });

  let joinRes = null;
  p1Socket.emit(
    'player:join',
    { code: createdRes.code, name: 'SecretoPII', avatar: 'supla' },
    (res) => {
      joinRes = res;
    }
  );
  assert.ok(joinRes?.ok);
  const bot = room.addBot();
  assert.ok(bot);

  // Partida 1 (1 rodada até match_over)
  assert.strictEqual(room.startVetoPhase().ok, true);
  room.finishVetoPhase();
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  const p1 = room.players.get(joinRes.playerId);
  p1.score = 450;
  room.submitAnswer(p1.id, room.currentQuestion.correctIndex);
  room.submitAnswer(bot.id, (room.currentQuestion.correctIndex + 1) % 4);
  assert.strictEqual(room.phase, 'REVEAL');
  room.revealContinuation();
  assert.strictEqual(room.phase, 'GAME_OVER');

  // Revanche + Partida 2 (1 rodada até match_over)
  let rematchRes = null;
  hostSocket.emit('host:rematch', {}, (res) => {
    rematchRes = res;
  });
  assert.strictEqual(rematchRes?.ok, true);
  room.finishVetoPhase();
  room.startQuestionReadingPhase();
  room.startQuestionPhase();
  p1.score = 450;
  room.submitAnswer(p1.id, room.currentQuestion.correctIndex);
  room.submitAnswer(bot.id, (room.currentQuestion.correctIndex + 1) % 4);
  assert.strictEqual(room.phase, 'REVEAL');
  room.revealContinuation();
  assert.strictEqual(room.phase, 'GAME_OVER');

  serverRoomManager.destroyRoom(createdRes.code, 'manual');

  // Também valida RoomManager.cleanIdleRooms() para idle_ttl e orphan_host
  const rm = new RoomManager(null);
  const rIdle = rm.createRoom('h_idle');
  rIdle.lastActivityAt = Date.now() - 35 * 60 * 1000;
  const rOrphan = rm.createRoom('h_orphan');
  rOrphan.hostDisconnectedAt = Date.now() - 6 * 60 * 1000;
  rm.cleanIdleRooms();

  await flushTelemetry();

  const files = fs.readdirSync(tmpDir).filter(f => f.startsWith('events-') && f.endsWith('.jsonl'));
  assert.strictEqual(files.length, 1);
  const rawContent = fs.readFileSync(path.join(tmpDir, files[0]), 'utf8');
  assert.strictEqual(rawContent.includes('SecretoPII'), false, 'Nome do jogador nunca vaza');
  assert.strictEqual(rawContent.includes(createdRes.code), false, 'Código da sala nunca vaza');
  assert.strictEqual(rawContent.includes(hostDeviceId), false, 'UUID bruto nunca vaza');

  const events = rawContent
    .trim()
    .split('\n')
    .map(line => JSON.parse(line));

  for (const ev of events) {
    assert.strictEqual('name' in ev, false);
    assert.strictEqual('playerName' in ev, false);
    assert.strictEqual('code' in ev, false);
    assert.strictEqual('roomCode' in ev, false);
    assert.strictEqual('ip' in ev, false);
  }

  const roomEvents = events.filter(e => e.room_id === room.roomId);
  const countByType = (name) => roomEvents.filter(e => e.event === name).length;
  assert.strictEqual(countByType('room_created'), 1);
  assert.strictEqual(countByType('player_joined'), 2);
  assert.strictEqual(countByType('match_started'), 2);
  assert.strictEqual(countByType('round_completed'), 2);
  assert.strictEqual(countByType('match_over'), 2);
  assert.strictEqual(countByType('rematch_started'), 1);
  assert.strictEqual(countByType('room_closed'), 1);

  const createdEv = roomEvents.find(e => e.event === 'room_created');
  assert.strictEqual(createdEv.host_device_hash, hashDeviceId(hostDeviceId));
  assert.strictEqual(createdEv.source, 'guest_cta');

  const closedByRoom = new Map(
    events.filter(e => e.event === 'room_closed').map(e => [e.room_id, e.reason])
  );
  assert.strictEqual(closedByRoom.get(room.roomId), 'manual');
  assert.strictEqual(closedByRoom.get(rIdle.roomId), 'idle_ttl');
  assert.strictEqual(closedByRoom.get(rOrphan.roomId), 'orphan_host');
});
