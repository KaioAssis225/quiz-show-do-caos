process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createLeagueStorage, getPreviousSeasonWeek, getSeasonWeek } from '../storage.js';
import { DifficultyDirector } from '../game/DifficultyDirector.js';
import { QuestionBank } from '../game/QuestionBank.js';
import { createRng } from '../game/rng.js';
import { RoomManager } from '../game/RoomManager.js';
import { app, attachSocketHandlers, roomManager as serverRoomManager } from '../server.js';

function fakeHash(i) {
  return crypto.createHash('sha256').update(`host-${i}`).digest('hex').slice(0, 16);
}

test('W4-T05: getSeasonWeek vira exatamente na segunda 00:00 UTC e SQLite + fallback JSON persistem sem PII', (t) => {
  const sundayEnd = new Date('2026-12-06T23:59:59Z');
  const mondayStart = new Date('2026-12-07T00:00:00Z');
  const weekSun = getSeasonWeek(sundayEnd);
  const weekMon = getSeasonWeek(mondayStart);
  assert.notStrictEqual(weekSun, weekMon);
  assert.strictEqual(getPreviousSeasonWeek(weekMon), weekSun);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qdc-leagues-'));
  const opened = [];
  t.after(() => {
    for (const s of opened) s.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  for (const forceJson of [false, true]) {
    const dbPath = path.join(tmpDir, forceJson ? 'fb.sqlite' : 'main.sqlite');
    const st = createLeagueStorage({ mode: 'disk', dbPath, forceJson });
    opened.push(st);

    const h = fakeHash(999);
    const rec = st.recordMatchResult({
      hostDeviceHash: h,
      isRematch: true,
      bossesDefeated: 2,
      date: sundayEnd
    });
    assert.strictEqual(rec.points, 200); // 100 partida + 50 revanche + 2*25 chefes
    assert.strictEqual(rec.matches, 1);

    const season = st.getHostSeason(h, sundayEnd);
    assert.ok(season);
    assert.strictEqual(season.week, weekSun);
    assert.strictEqual(season.league, 'bronze');
    assert.strictEqual(season.rank, 1);
    assert.strictEqual(season.points, 200);
  }
});

test('W4-T05: pareamento semanal de 100 Hosts sintéticos agrupa em ligas <= 20 por engajamento e promove/rebaixa Top/Bottom 5', (t) => {
  const st = createLeagueStorage({ mode: 'memory' });
  t.after(() => st.close());

  const week1 = new Date('2026-11-30T12:00:00Z'); // segunda-feira W49
  const week2 = new Date('2026-12-07T00:01:00Z'); // segunda-feira W50
  const week3 = new Date('2026-12-14T00:01:00Z'); // segunda-feira W51
  const w1Str = getSeasonWeek(week1);
  const w2Str = getSeasonWeek(week2);
  const w3Str = getSeasonWeek(week3);

  // 100 Hosts com engajamento distinto (1..15 partidas na semana 1)
  for (let i = 0; i < 100; i += 1) {
    const h = fakeHash(i);
    const matchCount = 1 + (i % 15);
    for (let m = 0; m < matchCount; m += 1) {
      st.recordMatchResult({
        hostDeviceHash: h,
        isRematch: m > 0,
        bossesDefeated: i % 3 === 0 ? 1 : 0,
        date: week1
      });
    }
  }

  const w1Leagues = st._backend.getLeaguesByWeek(w1Str);
  assert.strictEqual(w1Leagues.length, 5);
  assert.ok(w1Leagues.every(l => l.members.length <= 20));

  // Rollover para semana 2
  const roll2 = st.rolloverWeeklyLeagues(w2Str, w1Str);
  assert.strictEqual(roll2.ok, true);
  assert.strictEqual(roll2.promoted.length, 25); // 5 ligas * top 5 = 25 sobem para Prata

  const w2Leagues = st._backend.getLeaguesByWeek(w2Str);
  const totalInW2 = w2Leagues.reduce((sum, l) => sum + l.members.length, 0);
  assert.strictEqual(totalInW2, 100, 'Todos os 100 Hosts ativos entram nas ligas da semana 2');
  assert.ok(w2Leagues.every(l => l.members.length <= 20), 'Nenhuma liga excede 20 membros');

  const silverW2 = w2Leagues.filter(l => l.tier === 'silver');
  const bronzeW2 = w2Leagues.filter(l => l.tier === 'bronze');
  assert.strictEqual(
    silverW2.reduce((s, l) => s + l.members.length, 0),
    25,
    'Exatamente 25 hosts promovidos para Prata'
  );
  assert.strictEqual(
    bronzeW2.reduce((s, l) => s + l.members.length, 0),
    75
  );

  // Verifica pareamento por engajamento nas ligas Bronze (grupos ordenados por matches da W1)
  if (bronzeW2.length >= 2) {
    const avgMatches = (lg) =>
      lg.members.reduce((sum, h) => sum + (st._backend.getSeasonRow(h, w1Str)?.matches || 0), 0) /
      lg.members.length;
    assert.ok(
      avgMatches(bronzeW2[0]) >= avgMatches(bronzeW2[bronzeW2.length - 1]),
      'Hosts mais engajados ficam juntos nas primeiras ligas do tier'
    );
  }

  // Simula semana 2 ativa nos promovidos + verifica rebaixamento top/bottom na semana 3
  for (const lg of silverW2) {
    for (const h of lg.members) {
      st.recordMatchResult({ hostDeviceHash: h, date: week2 });
    }
  }
  const roll3 = st.rolloverWeeklyLeagues(w3Str, w2Str);
  assert.ok(roll3.relegated.length > 0, 'Bottom 5 da Prata descem de volta para Bronze');

  // Garantia de zero PII e ausência de ranking global na resposta pública de getHostSeason
  const sampleSeason = st.getHostSeason(fakeHash(0), week2);
  assert.ok(sampleSeason);
  assert.strictEqual('globalRank' in sampleSeason, false);
  assert.strictEqual('members' in sampleSeason, false);
  assert.ok(sampleSeason.totalInLeague <= 20);
});

test('W4-T05: clamp da dificuldade adaptativa por preset, janela de 5 rodadas e integração em finishQuestionPhase', (t) => {
  // Base sem viés
  assert.deepStrictEqual(QuestionBank.getDifficultyRangeForRound(1, false, null, 'standard'), {
    minDifficulty: 1,
    maxDifficulty: 2
  });
  // Sala acertando muito (>= 80%) sobe +1 estrela
  assert.deepStrictEqual(QuestionBank.getDifficultyRangeForRound(1, false, 0.9, 'standard'), {
    minDifficulty: 2,
    maxDifficulty: 3
  });
  // Sala errando muito (<= 35%) desce -1 estrela com piso 1 (standard) ou 2 (marathon)
  assert.deepStrictEqual(QuestionBank.getDifficultyRangeForRound(1, false, 0.2, 'standard'), {
    minDifficulty: 1,
    maxDifficulty: 1
  });
  assert.deepStrictEqual(QuestionBank.getDifficultyRangeForRound(1, false, 0.2, 'marathon'), {
    minDifficulty: 2,
    maxDifficulty: 2
  });
  // Fast limita no teto 4 estrelas mesmo em rodadas altas com alta acurácia
  assert.deepStrictEqual(QuestionBank.getDifficultyRangeForRound(10, false, 1.0, 'fast'), {
    minDifficulty: 4,
    maxDifficulty: 4
  });
  // Chefão sempre preserva [4, 5]
  assert.deepStrictEqual(QuestionBank.getDifficultyRangeForRound(5, true, 0.1, 'fast'), {
    minDifficulty: 4,
    maxDifficulty: 5
  });

  const manager = new RoomManager(null);
  const room = manager.createRoom('host_adaptive');
  t.after(() => manager.destroyRoom(room.code));
  room.updateSettings({ preset: 'standard', bossInterval: 0, merchantInterval: 0, seed: 33 });
  const p1 = room.addPlayer({ socketId: 'p1', name: 'P1', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 'p2', name: 'P2', avatar: 'xuxu' }).player;
  room.startVetoPhase({ skipVeto: true });

  // Roda 2 rodadas com 100% de acerto -> recentRoundAccuracies ~ 1.0 -> próxima faixa sobe +1
  for (let r = 0; r < 2; r += 1) {
    room.startQuestionReadingPhase();
    room.startQuestionPhase();
    const correct = room.currentQuestion.correctIndex;
    room.submitAnswer(p1.id, correct);
    room.submitAnswer(p2.id, correct);
    room.startPreparationPhase();
  }
  assert.strictEqual(room.getRecentAccuracy(), 1);
  assert.deepStrictEqual(room.getDifficultyRangeForRound(3, false), {
    minDifficulty: 3,
    maxDifficulty: 4
  });
});

test('W4-T05: host:getSeason e /api/season retornam liga atual após finishGame sem expor PII', async (t) => {
  const prevStorage = process.env.LEAGUES_STORAGE;
  process.env.LEAGUES_STORAGE = 'memory';
  t.after(() => {
    if (prevStorage === undefined) delete process.env.LEAGUES_STORAGE;
    else process.env.LEAGUES_STORAGE = prevStorage;
  });

  const hostDeviceId = crypto.randomUUID();
  const hostSocket = new EventEmitter();
  hostSocket.id = 'host_league_sock';
  hostSocket.data = {};
  hostSocket.join = () => {};
  attachSocketHandlers(hostSocket);

  let created = null;
  hostSocket.emit('host:createRoom', { hostDeviceId }, (res) => {
    created = res;
  });
  const room = serverRoomManager.getRoom(created.code);
  t.after(() => serverRoomManager.destroyRoom(created.code, 'manual'));

  const p1 = room.addPlayer({ socketId: 's_lg_1', name: 'NomePrivado', avatar: 'supla' }).player;
  room.addBot();
  room.startVetoPhase({ skipVeto: true });
  p1.score = 2200;
  room.finishGame(p1);

  let seasonRes = null;
  hostSocket.emit('host:getSeason', { hostDeviceId }, (res) => {
    seasonRes = res;
  });
  assert.strictEqual(seasonRes?.ok, true);
  assert.ok(seasonRes?.season);
  assert.strictEqual(seasonRes.season.league, 'bronze');
  assert.strictEqual(seasonRes.season.points, 100);
  assert.strictEqual(seasonRes.season.rank, 1);

  const srv = http.createServer(app);
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
  t.after(() => srv.close());
  const port = srv.address().port;
  const httpRes = await fetch(`http://127.0.0.1:${port}/api/season?hostDeviceId=${hostDeviceId}`);
  const payload = await httpRes.json();
  assert.strictEqual(payload.ok, true);
  assert.strictEqual(payload.season.points, 100);
  assert.strictEqual(JSON.stringify(payload).includes('NomePrivado'), false);
});

test('DifficultyDirector: sobe com acertos/sequência, desce com erros, injeta respiro e varia níveis deterministicamente', () => {
  const dir = new DifficultyDirector({ preset: 'standard', rng: createRng(1234) });
  const initialLevel = dir.level;

  // 1. Sequência de acertos altos sobe o nível progressivamente
  dir.recordRound({ correctRatio: 1.0, maxPlayerStreak: 1, questionDifficulty: 2 });
  assert.ok(dir.level > initialLevel, 'Acerto 100% sobe o nível');
  const afterOne = dir.level;
  dir.recordRound({ correctRatio: 0.9, maxPlayerStreak: 3, questionDifficulty: 3 });
  assert.ok(dir.level > afterOne, 'Sequência de acertos + streak individual sobe ainda mais');
  assert.strictEqual(dir.getSnapshot().trend, 'up');

  // 2. Após 2 rodadas difíceis (>= 4) seguidas, injeta rodada de respiro (<= 3)
  dir.recordRound({ correctRatio: 0.8, maxPlayerStreak: 4, questionDifficulty: 4 });
  dir.recordRound({ correctRatio: 0.8, maxPlayerStreak: 5, questionDifficulty: 5 });
  assert.strictEqual(dir.getSnapshot().breatherNext, true);
  const breatherPlan = dir.pickTargetDifficulty({ round: 6, isBoss: false });
  assert.strictEqual(breatherPlan.isBreather, true, 'Injeta rodada de respiro após 2 difíceis seguidas');
  assert.ok(breatherPlan.targetDifficulty <= 3, 'Respiro entrega pergunta <= 3 estrelas');

  // 3. Rodada de chefão continua sempre [4..5] mesmo com respiro pendente
  const bossPlan = dir.pickTargetDifficulty({ round: 6, isBoss: true });
  assert.ok(bossPlan.targetDifficulty >= 4 && bossPlan.targetDifficulty <= 5, 'Chefão preserva [4..5]');

  // 4. Sequência de erros faz o nível cair claramente
  const peakLevel = dir.level;
  dir.recordRound({ correctRatio: 0, maxPlayerStreak: 0, questionDifficulty: 3 });
  dir.recordRound({ correctRatio: 0.2, maxPlayerStreak: 0, questionDifficulty: 2 });
  assert.ok(dir.level < peakLevel - 1.0, 'Erros em sequência reduzem o nível significativamente');
  assert.strictEqual(dir.getSnapshot().trend, 'down');

  // 5. Variação natural ao longo de 15 sorteios em nível médio (não fica travado num único nível)
  const dirVar = new DifficultyDirector({ preset: 'standard', rng: createRng(77) });
  dirVar.level = 3.0;
  const seen = new Set();
  for (let i = 0; i < 15; i += 1) {
    const plan = dirVar.pickTargetDifficulty({ round: i + 2, isBoss: false });
    seen.add(plan.targetDifficulty);
  }
  assert.ok(seen.size >= 2, `Deve variar dificuldades ao redor do alvo (visto: ${[...seen].join(',')})`);

  // 6. Respeita allowedDifficulties do Host
  const restricted = dirVar.pickTargetDifficulty({ round: 4, isBoss: false, allowedDifficulties: [1, 2] });
  assert.ok([1, 2].includes(restricted.targetDifficulty), 'Respeita allowedDifficulties');
});

test('Coringa do Baralho (chaos_joker): dá 1 carta do baralho a quem está sem carta e troca 1 carta entre todos', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_joker_swap');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', bossInterval: 1, merchantInterval: 0, seed: 99 });
  const p1 = room.addPlayer({ socketId: 'j1', name: 'A', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 'j2', name: 'B', avatar: 'xuxu' }).player;
  const p3 = room.addPlayer({ socketId: 'j3', name: 'C', avatar: 'lulu' }).player;
  room.startVetoPhase({ skipVeto: true });

  // Força rodada do Coringa com p1 (1 carta), p2 (1 carta) e p3 (0 cartas — mão vazia)
  room.isBossRound = true;
  room.currentBoss = { id: 'chaos_joker', name: 'O CORINGA DO BARALHO', emoji: '🃏' };
  room._chaosJokerSwappedRound = 0;

  const c1 = room.deck.draw(1)[0];
  const c2 = room.deck.draw(1)[0];
  p1.hand = [c1];
  p2.hand = [c2];
  p3.hand = [];

  const result = room.applyChaosJokerSwap();
  assert.strictEqual(result.count, 3, 'Todos os 3 jogadores participaram da troca');
  assert.strictEqual(result.giftedCount, 1, '1 jogador sem carta recebeu 1 do baralho antes da troca');
  assert.strictEqual(p1.hand.length, 1);
  assert.strictEqual(p2.hand.length, 1);
  assert.strictEqual(p3.hand.length, 1, 'Jogador sem carta terminou com 1 carta vinda da roda');

  // Ninguém ficou com a própria carta original
  assert.notStrictEqual(p1.hand[0].instanceId, c1.instanceId, 'p1 recebeu carta de outro jogador');
  assert.notStrictEqual(p2.hand[0].instanceId, c2.instanceId, 'p2 recebeu carta de outro jogador');

  // Idempotente na mesma rodada (não troca duas vezes)
  assert.strictEqual(room.applyChaosJokerSwap(), null);
});


