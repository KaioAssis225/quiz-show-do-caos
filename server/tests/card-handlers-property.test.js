process.env.TELEMETRY = 'off';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CARD_HANDLERS } from '../game/cards/handlers.js';
import { createRng } from '../game/rng.js';
import { RoomManager } from '../game/RoomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARDS = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/cards.json'), 'utf8'));
const LEGENDARIES = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/legendaryCards.json'), 'utf8')
);

test('W4-T01: CARD_HANDLERS cobre 100% dos 63 IDs do catálogo (48 normais + 15 lendárias)', () => {
  const catalogIds = [...CARDS.map(c => c.id), ...LEGENDARIES.map(c => c.id)];
  assert.strictEqual(catalogIds.length, 63);
  for (const id of catalogIds) {
    assert.strictEqual(
      typeof CARD_HANDLERS[id],
      'function',
      `Handler ausente para a carta "${id}"`
    );
  }
});

test('W4-T01: playCard lança erro em ID desconhecido sem consumir a carta e zona limbo libera em try/finally sob exceção', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_limbo');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({ preset: 'standard', deckMode: 'chaos_total_63', bossInterval: 0, merchantInterval: 0, seed: 77 });
  const p1 = room.addPlayer({ socketId: 's1', name: 'A', avatar: 'supla' }).player;
  const p2 = room.addPlayer({ socketId: 's2', name: 'B', avatar: 'xuxu' }).player;
  room.startVetoPhase({ skipVeto: true });

  const ghost = { id: 'non_existent_card', name: 'Fantasma', targetType: 'self', instanceId: 'ghost_0001' };
  p1.hand.push(ghost);
  const handBefore = p1.hand.length;
  assert.throws(() => room.playCard(p1.id, ghost.instanceId), /non_existent_card|Handler|Unknown|desconhecid/i);
  assert.strictEqual(p1.hand.length, handBefore);
  assert.strictEqual(room.deck.limbo.length, 0);

  const def = room.deck.getCardDef('double_points');
  const inst = room.deck.createInstance(def);
  p1.hand = [inst];
  const origHandler = CARD_HANDLERS.double_points;
  let sawInLimbo = false;
  CARD_HANDLERS.double_points = (ctx) => {
    sawInLimbo = ctx.room.deck.limbo.some(c => c.instanceId === inst.instanceId);
    throw new Error('forced_handler_failure');
  };
  try {
    assert.throws(() => room.playCard(p1.id, inst.instanceId), /forced_handler_failure/);
  } finally {
    CARD_HANDLERS.double_points = origHandler;
  }
  assert.strictEqual(sawInLimbo, true, 'Carta deve estar no limbo durante execução do handler');
  assert.strictEqual(room.deck.limbo.length, 0, 'Limbo deve ficar vazio após exceção');
  assert.ok(
    room.deck.discardPile.some(c => c.instanceId === inst.instanceId),
    'Carta normal deve ir para discardPile mesmo sob exceção'
  );
  assert.ok(p2.id);
});

test('W4-T01: propriedade de conservação de instanceIds em 10.000 jogadas aleatórias', (t) => {
  const manager = new RoomManager(null);
  const room = manager.createRoom('host_prop');
  t.after(() => manager.destroyRoom(room.code));

  room.updateSettings({
    preset: 'standard',
    deckMode: 'chaos_total_63',
    bossInterval: 0,
    merchantInterval: 0,
    focusFireCap: 0,
    seed: 2026
  });
  const players = [
    room.addPlayer({ socketId: 'p1', name: 'P1', avatar: 'supla' }).player,
    room.addPlayer({ socketId: 'p2', name: 'P2', avatar: 'xuxu' }).player,
    room.addPlayer({ socketId: 'p3', name: 'P3', avatar: 'betao' }).player,
    room.addPlayer({ socketId: 'p4', name: 'P4', avatar: 'lulu' }).player
  ];
  room.startVetoPhase({ skipVeto: true });

  const collectAllNormalIds = () => {
    const ids = [];
    for (const c of room.deck.drawPile) if (!c.isLegendary) ids.push(c.instanceId);
    for (const c of room.deck.discardPile) if (!c.isLegendary) ids.push(c.instanceId);
    for (const c of room.deck.limbo) if (!c.isLegendary) ids.push(c.instanceId);
    for (const p of players) {
      for (const c of p.hand) if (!c.isLegendary) ids.push(c.instanceId);
    }
    for (const item of room.merchantStock) {
      if (!item.sold && item.card && !item.card.isLegendary) ids.push(item.card.instanceId);
    }
    return ids;
  };

  const baselineIds = collectAllNormalIds();
  const expectedSet = new Set(baselineIds);
  assert.strictEqual(baselineIds.length, expectedSet.size, 'Sem duplicatas no estado inicial');
  assert.strictEqual(expectedSet.size, 110, 'Baralho completo inicia com 110 cópias normais');

  const rng = createRng(9991);
  let successfulPlays = 0;
  let attempts = 0;

  while (successfulPlays < 10000 && attempts < 40000) {
    attempts += 1;

    if (successfulPlays > 0 && successfulPlays % 25 === 0) {
      room.roundEffects = room.createEmptyRoundEffects();
      room.inflationPending = false;
      for (const p of players) {
        p.merchantCouponActive = false;
        p.correctStreak = 2;
      }
    }

    const actor = players[Math.floor(rng() * players.length)];
    if (actor.hand.length === 0) {
      const drawn = room.deck.draw(5);
      actor.hand.push(...drawn);
    }

    const cardIdx = Math.floor(rng() * actor.hand.length);
    const card = actor.hand[cardIdx];
    const rivals = players.filter(p => p.id !== actor.id);
    const target = card.targetType === 'single' ? rivals[Math.floor(rng() * rivals.length)] : null;

    if (card.id === 'hot_streak' && (actor.correctStreak || 0) < 1) {
      actor.correctStreak = 1;
    }

    const res = room.playCard(actor.id, card.instanceId, target?.id ?? null);
    if (res?.ok) {
      successfulPlays += 1;
      assert.strictEqual(room.deck.limbo.length, 0, 'Limbo deve estar vazio após cada jogada');
      if (successfulPlays % 250 === 0 || successfulPlays === 10000) {
        const currentIds = collectAllNormalIds();
        const currentSet = new Set(currentIds);
        assert.strictEqual(
          currentIds.length,
          currentSet.size,
          `Duplicata de instanceId detectada na jogada #${successfulPlays}`
        );
        assert.strictEqual(
          currentSet.size,
          expectedSet.size,
          `Tamanho do conjunto de instanceIds alterou na jogada #${successfulPlays}: esperado ${expectedSet.size}, obtido ${currentSet.size}`
        );
        for (const id of expectedSet) {
          assert.ok(currentSet.has(id), `instanceId ${id} perdido na jogada #${successfulPlays}`);
        }
      }
    } else if (actor.hand.length > 0) {
      room.roundEffects = room.createEmptyRoundEffects();
      room.inflationPending = false;
      for (const p of players) p.merchantCouponActive = false;
    }
  }

  assert.strictEqual(successfulPlays, 10000, 'Deve completar exatamente 10.000 jogadas válidas');
});
