process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeNightAwards } from '../game/GameRoom.js';
import { RoomManager } from '../game/RoomManager.js';

test('computeNightAwards é determinístico com desempate estável por playerId e omite métricas zeradas', () => {
  const stats = {
    p_b: { sabotages: 4, speedWins: 2, debtRounds: 0, bossKills: 1 },
    p_a: { sabotages: 4, speedWins: 5, debtRounds: 0, bossKills: 3 },
    p_c: { sabotages: 1, speedWins: 1, debtRounds: 2, bossKills: 3 }
  };
  const players = [{ id: 'p_b' }, { id: 'p_a' }, { id: 'p_c' }];

  const awards = computeNightAwards(stats, players);
  assert.deepStrictEqual(awards, [
    { awardId: 'top_saboteur', playerId: 'p_a' }, // Empate 4x4 -> p_a < p_b
    { awardId: 'speed_king', playerId: 'p_a' },
    { awardId: 'official_debtor', playerId: 'p_c' },
    { awardId: 'boss_survivor', playerId: 'p_a' } // Empate 3x3 -> p_a < p_c
  ]);

  const emptyAwards = computeNightAwards(
    { p1: { sabotages: 0, speedWins: 0, debtRounds: 0, bossKills: 0 } },
    [{ id: 'p1' }]
  );
  assert.deepStrictEqual(emptyAwards, []);
});

test('Copa da Noite Melhor de 3 registra vitórias, campeão na 2ª vitória, inicia nova série após fim e resetToLobby encerra série', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'fast', bossInterval: 0, merchantInterval: 0 });
  const p1 = room.addPlayer({ socketId: 's1', name: 'Lulu', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'Betão', avatar: 'xuxu' }).player;
  const ghost = room.addPlayer({ socketId: 's3', name: 'Saiu', avatar: 'samurai' }).player;
  const bot = room.addBot();

  // Fora de GAME_OVER não permite revanche
  assert.ok(room.startRematch().error);

  // Partida 1: veto + 1 pergunta vencida por p1
  assert.strictEqual(room.startVetoPhase().ok, true);
  room.submitVetoVote(p1.id, ['Esportes', 'História']);
  room.submitVetoVote(p2.id, ['Esportes', 'História']);
  room.submitVetoVote(ghost.id, ['Esportes', 'Música']);
  room.submitVetoVote(bot.id, ['Esportes', 'História']);
  assert.strictEqual(room.phase, 'PREPARATION');

  // Ghost desconecta antes do fim da partida
  ghost.connected = false;
  p1.sabotageCount = 2;
  room.ensureSeriesPlayerStats(p1.id).sabotages += 2;
  room.finishGame(p1);

  const pub1 = room.getPublicState();
  assert.strictEqual(pub1.series.enabled, true);
  assert.strictEqual(pub1.series.wins[p1.id], 1);
  assert.strictEqual(pub1.series.finished, false);
  assert.strictEqual(pub1.series.champion, null);
  assert.ok(pub1.nightAwards.some(a => a.awardId === 'top_saboteur' && a.playerId === p1.id));

  // Revanche com rematchSkipVeto=true: mantém p1/p2/bot, remove ghost, pula Veto preservando temas banidos
  room.settings.rematchSkipVeto = true;
  const prevSeriesId = pub1.series.id;
  const r1 = room.startRematch();
  assert.strictEqual(r1.ok, true);
  assert.strictEqual(r1.skippedVeto, true);
  assert.strictEqual(room.phase, 'PREPARATION');
  assert.strictEqual(room.players.has(ghost.id), false, 'Fantasma desconectado é removido na revanche');
  assert.strictEqual(room.players.has(p1.id), true);
  assert.strictEqual(room.players.has(bot.id), true);
  assert.ok(room.bannedThemes.includes('Esportes'));
  assert.strictEqual(room.series.id, prevSeriesId);
  assert.strictEqual(room.series.matchIndex, 2);

  // Partida 2: p2 vence -> 1 x 1
  room.finishGame(p2);
  assert.strictEqual(room.series.wins[p1.id], 1);
  assert.strictEqual(room.series.wins[p2.id], 1);
  assert.strictEqual(room.series.finished, false);

  // Partida 3 (skipVeto=false agora): p1 vence -> 2 x 1 -> CAMPEÃO!
  room.settings.rematchSkipVeto = false;
  const r2 = room.startRematch();
  assert.strictEqual(r2.ok, true);
  assert.strictEqual(room.phase, 'VETO');
  room.finishVetoPhase();
  room.finishGame(p1);
  assert.strictEqual(room.series.wins[p1.id], 2);
  assert.strictEqual(room.series.finished, true);
  assert.strictEqual(room.series.champion, p1.id);

  // Revanche após série finalizada começa uma NOVA série zerada!
  const finishedSeriesId = room.series.id;
  const r3 = room.startRematch();
  assert.strictEqual(r3.ok, true);
  assert.notStrictEqual(room.series.id, finishedSeriesId);
  assert.deepStrictEqual(room.series.wins, {});
  assert.strictEqual(room.series.finished, false);
  assert.strictEqual(room.series.champion, null);

  // resetToLobby encerra série e zera estatísticas
  room.finishGame(p2);
  room.resetToLobby();
  assert.strictEqual(room.phase, 'LOBBY');
  assert.deepStrictEqual(room.series.wins, {});
  assert.deepStrictEqual(room.seriesStats, {});
  assert.strictEqual(room.series.finished, false);
});
