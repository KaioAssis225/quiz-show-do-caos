import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CHARACTERS } from '../../shared/characters.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(REPO_ROOT, 'client', 'public');
const CLIENT_SRC_DIR = path.join(REPO_ROOT, 'client', 'src');
const MANIFEST_PATH = path.join(REPO_ROOT, 'asset-manifest.json');

const MOODS = ['neutro', 'feliz', 'triste', 'maldoso', 'implacavel'];

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8'));
}

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

test('asset-manifest.json existe e valida todos os WebPs de cartas, personagens e chefões', () => {
  assert.ok(fs.existsSync(MANIFEST_PATH), 'asset-manifest.json deve existir na raiz');
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  assert.ok(Array.isArray(manifest), 'asset-manifest.json deve ser um array');

  const manifestByPath = new Map();
  for (const entry of manifest) {
    assert.ok(typeof entry.path === 'string' && entry.path.length > 0, 'entry.path obrigatório');
    assert.ok(typeof entry.source === 'string' && entry.source.length > 0, `entry.source obrigatório em ${entry.path}`);
    assert.ok(typeof entry.tool === 'string' && entry.tool.length > 0, `entry.tool obrigatório em ${entry.path}`);
    assert.ok(typeof entry.license === 'string' && entry.license.length > 0, `entry.license obrigatório em ${entry.path}`);
    assert.ok(Number.isInteger(entry.width) && entry.width > 0, `entry.width válido em ${entry.path}`);
    assert.ok(Number.isInteger(entry.height) && entry.height > 0, `entry.height válido em ${entry.path}`);
    assert.ok(Number.isInteger(entry.bytes) && entry.bytes > 0, `entry.bytes válido em ${entry.path}`);
    assert.strictEqual(entry.qa_status, 'passed', `entry.qa_status === "passed" em ${entry.path}`);

    const absPath = path.join(REPO_ROOT, entry.path);
    assert.ok(fs.existsSync(absPath), `Arquivo listado no manifest deve existir: ${entry.path}`);
    assert.strictEqual(fs.statSync(absPath).size, entry.bytes, `Tamanho em disco bate com manifest: ${entry.path}`);
    manifestByPath.set(entry.path, entry);
  }

  // 48 cartas normais + 15 lendárias = 63 WebPs
  const normalCards = readJson('server/data/cards.json');
  const legendaryCards = readJson('server/data/legendaryCards.json');
  assert.strictEqual(normalCards.length, 48, '48 cartas normais');
  assert.strictEqual(legendaryCards.length, 15, '15 cartas lendárias');

  const cardArtDir = path.join(PUBLIC_DIR, 'card-art');
  const leftoverJpgs = fs.readdirSync(cardArtDir).filter(f => f.toLowerCase().endsWith('.jpg'));
  assert.deepStrictEqual(leftoverJpgs, [], 'Nenhum .jpg antigo deve permanecer em client/public/card-art/');

  for (const card of [...normalCards, ...legendaryCards]) {
    const rel = `client/public/card-art/${card.id}.webp`;
    const abs = path.join(REPO_ROOT, rel);
    assert.ok(fs.existsSync(abs), `Carta WebP ausente: ${rel}`);
    const entry = manifestByPath.get(rel);
    assert.ok(entry, `Carta ausente no asset-manifest.json: ${rel}`);
    assert.strictEqual(entry.width, 480, `Largura 480 em ${rel}`);
    assert.strictEqual(entry.height, 672, `Altura 672 em ${rel}`);
  }

  // 12 personagens × 5 humores = 60 WebPs
  assert.strictEqual(CHARACTERS.length, 12, '12 personagens em shared/characters.mjs');
  const charsDir = path.join(PUBLIC_DIR, 'assets', 'characters');
  const leftoverCharPngs = walkFiles(charsDir).filter(f => f.toLowerCase().endsWith('.png'));
  assert.deepStrictEqual(leftoverCharPngs, [], 'Nenhum .png antigo deve permanecer em client/public/assets/characters/');

  for (const character of CHARACTERS) {
    for (const mood of MOODS) {
      const rel = `client/public/assets/characters/${character.id}/${mood}.webp`;
      const abs = path.join(REPO_ROOT, rel);
      assert.ok(fs.existsSync(abs), `Personagem WebP ausente: ${rel}`);
      const entry = manifestByPath.get(rel);
      assert.ok(entry, `Personagem ausente no asset-manifest.json: ${rel}`);
      assert.strictEqual(entry.width, 384, `Largura 384 em ${rel}`);
      assert.strictEqual(entry.height, 384, `Altura 384 em ${rel}`);
    }
  }

  // 9 chefões × 2 resoluções (1254 e @627) = 18 WebPs
  const bosses = readJson('server/data/bosses.json');
  assert.strictEqual(bosses.length, 9, '9 chefões em server/data/bosses.json');
  for (const boss of bosses) {
    const fullRel = `client/public/assets/bosses/${boss.id}.webp`;
    const halfRel = `client/public/assets/bosses/${boss.id}@627.webp`;
    for (const [rel, expectedSize] of [[fullRel, 1254], [halfRel, 627]]) {
      const abs = path.join(REPO_ROOT, rel);
      assert.ok(fs.existsSync(abs), `Chefão WebP ausente: ${rel}`);
      const entry = manifestByPath.get(rel);
      assert.ok(entry, `Chefão ausente no asset-manifest.json: ${rel}`);
      assert.strictEqual(entry.width, expectedSize, `Largura ${expectedSize} em ${rel}`);
      assert.strictEqual(entry.height, expectedSize, `Altura ${expectedSize} em ${rel}`);
    }

    const portrait = manifestByPath.get(`client/public/assets/boss-portraits/${boss.id}.webp`);
    assert.ok(portrait, `Retrato do catálogo ausente: ${boss.id}`);
    assert.strictEqual(portrait.width, 384);
    assert.strictEqual(portrait.height, 384);
  }

  // Hero do menu preservado intacto
  const menuHeroRel = 'client/public/assets/menu/quiz-buzzer.jpg';
  assert.ok(fs.existsSync(path.join(REPO_ROOT, menuHeroRel)), 'quiz-buzzer.jpg deve permanecer intacto');
  assert.ok(manifestByPath.has(menuHeroRel), 'quiz-buzzer.jpg registrado no asset-manifest.json');
});

test('nenhum import.meta.glob em client/src/ utiliza eager: true', () => {
  const sourceExts = new Set(['.js', '.jsx', '.mjs', '.ts', '.tsx']);
  const eagerMatches = [];

  for (const filePath of walkFiles(CLIENT_SRC_DIR)) {
    if (!sourceExts.has(path.extname(filePath).toLowerCase())) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    const globPattern = /import\.meta\.glob\s*\(/g;
    let match;
    while ((match = globPattern.exec(content)) !== null) {
      let depth = 1;
      let cursor = match.index + match[0].length;
      while (cursor < content.length && depth > 0) {
        if (content[cursor] === '(') depth += 1;
        else if (content[cursor] === ')') depth -= 1;
        cursor += 1;
      }
      const callSnippet = content.slice(match.index, cursor);
      if (/\beager\s*:\s*true\b/.test(callSnippet)) {
        eagerMatches.push(path.relative(REPO_ROOT, filePath));
      }
    }
  }

  assert.deepStrictEqual(eagerMatches, [], 'Nenhum import.meta.glob deve usar eager: true em client/src/');
});
