import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CHARACTERS } from '../../shared/characters.mjs';
import { AVATARS } from '../../client/src/utils/avatars.js';
import { BOSS_VISUALS, getBossVisual } from '../../client/src/utils/bossVisuals.js';
import { compressCutInDuration, orderPodium } from '../../client/src/utils/feedback.js';
import { LIGHTING_MODES, phaseToLighting } from '../../client/src/utils/lighting.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const CLIENT_SRC_DIR = path.join(REPO_ROOT, 'client', 'src');

function readText(relPath) {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

function readJson(relPath) {
  return JSON.parse(readText(relPath));
}

function walkFiles(dir, extFilter = null) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, extFilter));
    } else if (entry.isFile()) {
      if (!extFilter || extFilter.has(path.extname(entry.name).toLowerCase())) {
        out.push(full);
      }
    }
  }
  return out;
}

test('W2-T05: bossVisuals.js cobre exatamente os 9 chefões de server/data/bosses.json', () => {
  const bosses = readJson('server/data/bosses.json');
  const bossIds = bosses.map((b) => b.id).sort();
  const visualIds = Object.keys(BOSS_VISUALS).sort();

  assert.equal(bossIds.length, 9);
  assert.deepStrictEqual(visualIds, bossIds);

  for (const id of bossIds) {
    const preset = getBossVisual(id);
    assert.ok(preset.spotA && preset.spotB && preset.border, `Preset completo para ${id}`);
    assert.ok(typeof preset.climate === 'string' && preset.climate.length > 0, `Clima definido para ${id}`);
    assert.ok(typeof preset.label === 'string' && preset.label.length > 0, `Label definido para ${id}`);
  }

  const fallback = getBossVisual('unknown_boss_id');
  assert.ok(fallback && fallback.climate && fallback.spotA);
});

test('W2-T01/T06: phaseToLighting cobre todas as 11 fases e modo boss', () => {
  const expectedByPhase = {
    LOBBY: 'studio',
    VETO: 'decision',
    PREPARATION: 'warm',
    QUESTION_READING: 'focus',
    QUESTION: 'focus',
    REVEAL: 'reveal',
    MERCHANT: 'backstage',
    MINIGAME_BET: 'arena',
    MINIGAME_PLAY: 'arena',
    MINIGAME_REVEAL: 'arena',
    GAME_OVER: 'apotheosis'
  };

  assert.equal(Object.keys(expectedByPhase).length, 11);

  for (const [phase, expected] of Object.entries(expectedByPhase)) {
    const mode = phaseToLighting(phase, false);
    assert.equal(mode, expected, `Fase ${phase} deve mapear para ${expected}`);
    assert.ok(LIGHTING_MODES.includes(mode));
  }

  for (const bossPhase of ['PREPARATION', 'QUESTION_READING', 'QUESTION', 'REVEAL']) {
    assert.equal(phaseToLighting(bossPhase, true), 'boss', `Boss ativo em ${bossPhase} mapeia para boss`);
  }
  assert.equal(phaseToLighting('MERCHANT', true), 'backstage');
  assert.equal(phaseToLighting('GAME_OVER', true), 'apotheosis');
});

test('W2-T07: compressCutInDuration retorna 1200 (< 3), 600 (>= 3) e 350 em reducedMotion', () => {
  assert.equal(compressCutInDuration(1, { reducedMotion: false }), 1200);
  assert.equal(compressCutInDuration(2, { reducedMotion: false }), 1200);
  assert.equal(compressCutInDuration(3, { reducedMotion: false }), 600);
  assert.equal(compressCutInDuration(5, { reducedMotion: false }), 600);
  assert.equal(compressCutInDuration(1, { reducedMotion: true }), 350);
  assert.equal(compressCutInDuration(4, { reducedMotion: true }), 350);
});

test('W2-T08: orderPodium ordena corretamente para 2, 3, 8 jogadores e empates', () => {
  const twoPlayers = [
    { id: 'a', name: 'Ana', score: 900, winStreak: 1 },
    { id: 'b', name: 'Beto', score: 1500, winStreak: 2 }
  ];
  const res2 = orderPodium(twoPlayers);
  assert.deepStrictEqual(res2.steps.map((s) => [s.rank, s.player.id]), [
    [2, 'a'],
    [1, 'b']
  ]);

  const threePlayers = [
    { id: 'a', name: 'Ana', score: 1100 },
    { id: 'b', name: 'Beto', score: 2100 },
    { id: 'c', name: 'Caio', score: 1600 }
  ];
  const res3 = orderPodium(threePlayers);
  assert.deepStrictEqual(res3.steps.map((s) => [s.rank, s.player.id, s.enterDelayMs]), [
    [2, 'c', 400],
    [1, 'b', 800],
    [3, 'a', 0]
  ]);

  const eightPlayers = Array.from({ length: 8 }, (_, idx) => ({
    id: `p${idx + 1}`,
    name: `P${idx + 1}`,
    score: (idx + 1) * 200
  }));
  const res8 = orderPodium(eightPlayers);
  assert.equal(res8.sorted.length, 8);
  assert.deepStrictEqual(res8.steps.map((s) => [s.rank, s.player.id]), [
    [2, 'p7'],
    [1, 'p8'],
    [3, 'p6']
  ]);

  const tiedPlayers = [
    { id: 'x', name: 'Xuxu', score: 2000, winStreak: 1 },
    { id: 'y', name: 'Yuri', score: 2000, winStreak: 3 },
    { id: 'z', name: 'Zeca', score: 1400, winStreak: 0 }
  ];
  const resTie = orderPodium(tiedPlayers);
  assert.deepStrictEqual(resTie.steps.map((s) => [s.rank, s.tied, s.player.id]), [
    [1, true, 'x'],
    [1, true, 'y'],
    [3, false, 'z']
  ]);
});

test('W2-T02: varredura estática em client/src/ garante 0 renderizações de .emoji de jogador/candidato/minigame e AVATARS = CHARACTERS', () => {
  assert.deepStrictEqual(AVATARS, CHARACTERS);
  assert.equal(AVATARS.length, 12);

  const allowedInternalEmojiFiles = new Set([
    path.normalize('client/src/components/common/AvatarArt.jsx'),
    path.normalize('client/src/components/common/CardArt.jsx'),
    path.normalize('client/src/components/common/BossRoundBanner.jsx'),
    path.normalize('client/src/components/common/TigrinhoPanel.jsx')
  ]);

  const disallowedPatterns = [
    /\bp\.emoji\b/,
    /\bcand\.emoji\b/,
    /\bb\.emoji\b/,
    /\bmg\.[^.\s]+\.emoji\b/,
    /\bm\.p[12]\??\.emoji\b/
  ];

  const violations = [];
  for (const absPath of walkFiles(CLIENT_SRC_DIR, new Set(['.js', '.jsx']))) {
    const rel = path.normalize(path.relative(REPO_ROOT, absPath));
    if (allowedInternalEmojiFiles.has(rel)) continue;
    const lines = fs.readFileSync(absPath, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      for (const rx of disallowedPatterns) {
        if (rx.test(line)) {
          violations.push(`${rel}:${idx + 1}: ${line.trim()}`);
        }
      }
    });
  }

  assert.deepStrictEqual(violations, [], 'Não deve haver renderização de .emoji de jogador/candidato/minigame');
});

test('W2-T09: varredura estática garante 0 ocorrências de text-[9px] ou text-[10px] nos .jsx de client/src/', () => {
  const findings = [];
  for (const absPath of walkFiles(CLIENT_SRC_DIR, new Set(['.jsx']))) {
    const rel = path.relative(REPO_ROOT, absPath).replaceAll('\\', '/');
    const lines = fs.readFileSync(absPath, 'utf8').split('\n');
    lines.forEach((line, idx) => {
      if (/\btext-\[(?:9|10)px\]/.test(line)) {
        findings.push(`${rel}:${idx + 1}: ${line.trim()}`);
      }
    });
  }
  assert.deepStrictEqual(findings, [], 'Nenhum arquivo .jsx deve usar text-[9px] ou text-[10px]');
});

test('W2-T01: HostView.jsx e PlayerView.jsx não introduzem hexes hardcoded acima do baseline (<= 5)', () => {
  for (const rel of [
    'client/src/components/host/HostView.jsx',
    'client/src/components/player/PlayerView.jsx'
  ]) {
    const src = readText(rel);
    const hexes = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    assert.ok(
      hexes.length <= 5,
      `${rel} tem ${hexes.length} hexes literais (limite <= 5): ${hexes.join(', ')}`
    );
  }
});

test('W2-T10: CardBack.jsx presente com #0B1033 e selo CAOS!', () => {
  const cardBack = readText('client/src/components/common/CardBack.jsx');
  assert.ok(cardBack.includes('#0B1033'), 'CardBack.jsx deve usar #0B1033');
  assert.ok(cardBack.includes('CAOS!'), 'CardBack.jsx deve exibir CAOS!');
});

test('W2-T09: cardHelpers.js alinha 100% das chaves effects.status* com server/data/i18n/ui.json', () => {
  const ui = readJson('server/data/i18n/ui.json');
  const cardHelpers = readText('client/src/components/player/cardHelpers.js');
  const referencedKeys = [...cardHelpers.matchAll(/tr\('([^']+)'/g)].map((m) => m[1]);

  assert.ok(referencedKeys.length >= 40);
  for (const key of referencedKeys) {
    for (const [lang, bundle] of Object.entries(ui)) {
      let cur = bundle;
      for (const part of key.split('.')) {
        cur = cur?.[part];
      }
      assert.ok(
        typeof cur === 'string' && cur.length > 0,
        `Chave "${key}" ausente em ui.json [${lang}]`
      );
    }
  }
});
