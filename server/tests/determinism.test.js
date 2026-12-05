process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CardDeck } from '../game/CardDeck.js';
import { createRng, rngShuffle } from '../game/rng.js';
import { RoomManager } from '../game/RoomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_GAME_DIR = path.resolve(__dirname, '../game');

function walkJsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJsFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

function runDeterministicMatch(seed, t) {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_det');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({
    preset: 'fast',
    deckMode: 'chaos_total_63',
    bossInterval: 0,
    merchantInterval: 0,
    seed
  });
  const p1 = room.addPlayer({ socketId: 's1', name: 'Ana', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'Beto', avatar: 'xuxu' }).player;
  const b1 = room.addBot();
  const b2 = room.addBot();

  room.startVetoPhase({ skipVeto: true });
  const initialHands = [p1, p2, b1, b2].map(p => p.hand.map(c => `${c.id}:${c.instanceId}`));
  const roundsSnapshot = [];

  for (let r = 0; r < 3; r += 1) {
    for (const actor of [p1, p2]) {
      const playable = actor.hand.find(c => c.targetType === 'self' || c.targetType === 'global');
      if (playable) {
        room.playCard(actor.id, playable.instanceId);
      }
    }
    room.startQuestionReadingPhase();
    room.startQuestionPhase();
    const q = room.currentQuestion;
    const correctIdx = q.correctIndex;
    const answers = {};
    for (const [idx, actor] of [p1, p2, b1, b2].entries()) {
      const choice = actor.isBot
        ? room.botManager.pickBotOption(actor, room.getPlayerEffects(actor.id), q, false)
        : (idx === 0 ? correctIdx : (correctIdx + 1) % 4);
      answers[actor.name] = choice;
      room.submitAnswer(actor.id, choice);
      if (room.answers.has(actor.id)) {
        room.answers.get(actor.id).elapsedMs = 1000 + idx * 500;
      }
    }
    roundsSnapshot.push({
      round: room.round,
      theme: room.currentTheme,
      question: q.question,
      answers,
      scores: [p1, p2, b1, b2].map(p => p.score)
    });
    if (room.phase === 'REVEAL' && r < 2) {
      room.startPreparationPhase();
    }
  }

  room.startMerchantPhase();
  const stockIds = room.merchantStock.map(s => `${s.stockId}:${s.card.id}:${s.card.instanceId}`);
  const tigrinhoTiers = room.miniGame.tigrinho.tiers.map(tier => ({
    id: tier.id,
    winChance: tier.winChance,
    multiplier: tier.multiplier
  }));

  return {
    matchSeed: room.matchSeed,
    publicSeed: room.getPublicState().settings.seed,
    botProfiles: [b1.avatar, b2.avatar],
    initialHands,
    roundsSnapshot,
    stockIds,
    tigrinhoTiers
  };
}

test('W4-T02: duas salas com seed 42 produzem estado idêntico e seed nunca vaza ao cliente', (t) => {
  const runA = runDeterministicMatch(42, t);
  const runB = runDeterministicMatch(42, t);
  const runC = runDeterministicMatch(99, t);

  assert.strictEqual(runA.publicSeed, undefined, 'Seed nunca pode ser exposto em getPublicState()');
  assert.strictEqual(runB.publicSeed, undefined);
  assert.strictEqual(runA.matchSeed, 42);
  assert.deepStrictEqual(runA, runB, 'Mesmo seed + mesma sequência de inputs devem produzir estado idêntico');
  assert.notDeepStrictEqual(runA.initialHands, runC.initialHands, 'Seeds diferentes devem divergir');
});

test('W4-T02: grep Math.random em server/game/ retorna exclusivamente RoomManager.js', () => {
  const filesWithMathRandom = [];
  for (const absPath of walkJsFiles(SERVER_GAME_DIR)) {
    const content = fs.readFileSync(absPath, 'utf8');
    if (content.includes('Math.random')) {
      filesWithMathRandom.push(path.relative(SERVER_GAME_DIR, absPath).replaceAll('\\', '/'));
    }
  }
  assert.deepStrictEqual(
    filesWithMathRandom,
    ['RoomManager.js'],
    `Math.random só pode existir em RoomManager.js, encontrado em: ${filesWithMathRandom.join(', ')}`
  );
});

test('W4-T02: teste qui-quadrado do shuffle com 20.000 amostras comprova uniformidade', () => {
  const N = 6;
  const SAMPLES = 20000;
  const deck = new CardDeck({ rng: createRng(12345) });
  const counts = Array.from({ length: N }, () => new Array(N).fill(0));
  const base = [0, 1, 2, 3, 4, 5];

  for (let s = 0; s < SAMPLES; s += 1) {
    const arr = [...base];
    deck.shuffle(arr);
    for (let pos = 0; pos < N; pos += 1) {
      counts[pos][arr[pos]] += 1;
    }
  }

  const expected = SAMPLES / N;
  let chiSquare = 0;
  for (let pos = 0; pos < N; pos += 1) {
    for (let item = 0; item < N; item += 1) {
      const diff = counts[pos][item] - expected;
      chiSquare += (diff * diff) / expected;
    }
  }

  assert.ok(
    chiSquare < 52.62,
    `Shuffle apresentou viés estatístico (chi2=${chiSquare.toFixed(2)} >= 52.62)`
  );

  const direct = rngShuffle([1, 2, 3, 4, 5, 6], createRng(42));
  assert.deepStrictEqual(direct, rngShuffle([1, 2, 3, 4, 5, 6], createRng(42)));
});
