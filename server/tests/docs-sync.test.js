import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CHARACTERS } from '../../shared/characters.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

function readText(relPath) {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8');
}

function readJson(relPath) {
  return JSON.parse(readText(relPath));
}

function countLeafStrings(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return 1;
  return Object.values(node).reduce((sum, value) => sum + countLeafStrings(value), 0);
}

function formatPtInt(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

test('fontes de dados reais mantêm integridade estrutural pós-Onda 1', () => {
  const normalCards = readJson('server/data/cards.json');
  const legendaryCards = readJson('server/data/legendaryCards.json');
  const cardTiers = readJson('server/data/cardTiers.json');
  const bosses = readJson('server/data/bosses.json');
  const languages = readJson('server/data/i18n/languages.json');
  const ui = readJson('server/data/i18n/ui.json');
  const questions = readJson('server/data/questions.json');
  const manifest = readJson('asset-manifest.json');

  assert.strictEqual(normalCards.length, 48, '48 cartas normais em cards.json');
  assert.strictEqual(
    normalCards.reduce((sum, c) => sum + (c.copies || 0), 0),
    110,
    '110 cópias totais em cards.json'
  );
  assert.strictEqual(legendaryCards.length, 15, '15 cartas lendárias em legendaryCards.json');
  assert.strictEqual(
    cardTiers.length,
    normalCards.length + legendaryCards.length,
    'cardTiers.json cobre todas as 63 cartas'
  );
  assert.strictEqual(bosses.length, 9, '9 chefões em bosses.json');
  assert.strictEqual(CHARACTERS.length, 12, '12 personagens em shared/characters.mjs');
  assert.strictEqual(languages.length, 11, '11 idiomas em languages.json');
  assert.strictEqual(Object.keys(ui).length, languages.length, 'ui.json cobre os 11 idiomas');
  assert.strictEqual(questions.length, 4657, '4.657 perguntas base em questions.json');
  assert.strictEqual(new Set(questions.map(q => q.theme)).size, 20, '20 temas em questions.json');
  assert.strictEqual(manifest.length, 151, '151 entradas em asset-manifest.json');
  assert.strictEqual(
    manifest.filter(entry => entry.path.endsWith('.webp')).length,
    150,
    '150 arquivos WebP no asset-manifest.json'
  );
});

test('README.md e docs/DOCUMENTACAO_PROJETO.md estão sincronizados com os dados reais e recursos da Onda 1', () => {
  const normalCards = readJson('server/data/cards.json');
  const legendaryCards = readJson('server/data/legendaryCards.json');
  const cardTiers = readJson('server/data/cardTiers.json');
  const bosses = readJson('server/data/bosses.json');
  const languages = readJson('server/data/i18n/languages.json');
  const ui = readJson('server/data/i18n/ui.json');
  const questions = readJson('server/data/questions.json');
  const manifest = readJson('asset-manifest.json');

  const normalCount = normalCards.length;
  const copiesCount = normalCards.reduce((sum, c) => sum + (c.copies || 0), 0);
  const legendaryCount = legendaryCards.length;
  const totalCardsCount = normalCount + legendaryCount;
  const tiersCount = cardTiers.length;
  const bossesCount = bosses.length;
  const charactersCount = CHARACTERS.length;
  const languagesCount = languages.length;
  const questionsCount = questions.length;
  const themesCount = new Set(questions.map(q => q.theme)).size;
  const localizedQuestionsCount = questionsCount * languagesCount;
  const uiKeysCount = countLeafStrings(ui.pt);
  const manifestCount = manifest.length;
  const webpCount = manifest.filter(entry => entry.path.endsWith('.webp')).length;

  const docs = [
    { file: 'README.md', content: readText('README.md') },
    { file: 'docs/DOCUMENTACAO_PROJETO.md', content: readText('docs/DOCUMENTACAO_PROJETO.md') }
  ];

  for (const { file, content } of docs) {
    // Contagens reais exatas extraídas dos arquivos de dados
    assert.match(content, new RegExp(`\\b${normalCount}\\b\\s+normais`, 'i'), `${file}: deve citar ${normalCount} normais`);
    assert.match(content, new RegExp(`\\b${copiesCount}\\b\\s+cópias`, 'i'), `${file}: deve citar ${copiesCount} cópias`);
    assert.match(content, new RegExp(`\\b${legendaryCount}\\b\\s+(?:cartas\\s+)?lendárias`, 'i'), `${file}: deve citar ${legendaryCount} lendárias`);
    assert.match(content, new RegExp(`\\b${totalCardsCount}\\b\\s+cartas`, 'i'), `${file}: deve citar ${totalCardsCount} cartas`);
    assert.match(content, new RegExp(`\\b${bossesCount}\\s+chefões\\b`, 'i'), `${file}: deve citar ${bossesCount} chefões`);
    assert.match(content, new RegExp(`\\b${charactersCount}\\s+personagens\\b`, 'i'), `${file}: deve citar ${charactersCount} personagens`);
    assert.match(content, new RegExp(`\\b${languagesCount}\\s+idiomas\\b`, 'i'), `${file}: deve citar ${languagesCount} idiomas`);
    assert.match(
      content,
      new RegExp(`(?:${formatPtInt(questionsCount).replace('.', '\\.')}|${questionsCount})\\s+perguntas\\s+base`, 'i'),
      `${file}: deve citar ${formatPtInt(questionsCount)} perguntas base`
    );
    assert.match(
      content,
      new RegExp(`${formatPtInt(localizedQuestionsCount).replace('.', '\\.')}\\s+perguntas\\s+localizadas`, 'i'),
      `${file}: deve citar ${formatPtInt(localizedQuestionsCount)} perguntas localizadas`
    );
    assert.match(content, new RegExp(`\\b${themesCount}\\s+temas\\b`, 'i'), `${file}: deve citar ${themesCount} temas`);
    assert.match(content, new RegExp(`\\b${uiKeysCount}\\s+chaves`, 'i'), `${file}: deve citar ${uiKeysCount} chaves de UI`);
    assert.match(content, new RegExp(`\\b${webpCount}\\b.*\\.webp|\\b${webpCount}\\s+WebPs`, 'i'), `${file}: deve citar ${webpCount} WebPs`);
    assert.match(content, new RegExp(`asset-manifest\\.json.*\\b${manifestCount}\\b|\\b${manifestCount}\\b.*asset-manifest\\.json`, 'i'), `${file}: deve citar ${manifestCount} entradas em asset-manifest.json`);

    // Seções e conceitos obrigatórios da Onda 1
    assert.match(content, /Escada/i, `${file}: deve mencionar Escada`);
    assert.ok(content.includes('ladder'), `${file}: deve mencionar modo ladder`);
    assert.ok(content.includes('classic_18'), `${file}: deve mencionar modo classic_18`);
    assert.ok(content.includes('chaos_total_63'), `${file}: deve mencionar modo chaos_total_63`);
    assert.match(content, /Copa da Noite/i, `${file}: deve mencionar Copa da Noite`);
    assert.match(content, /Telemetria/i, `${file}: deve mencionar Telemetria`);
    assert.ok(content.includes('TELEMETRY=off'), `${file}: deve documentar opt-out TELEMETRY=off`);
    assert.ok(content.includes('12 MB'), `${file}: deve mencionar orçamento de 12 MB`);
    assert.ok(content.includes('asset-manifest.json'), `${file}: deve mencionar asset-manifest.json`);
    assert.match(content, /Botão Pronto/i, `${file}: deve mencionar Botão Pronto`);
    assert.match(content, /Pausar/i, `${file}: deve mencionar Pausar`);
    assert.match(content, /Escaleta/i, `${file}: deve mencionar Escaleta`);
    assert.match(content, /Torcida Grátis/i, `${file}: deve mencionar Torcida Grátis`);
    assert.ok(content.includes('focusFireCap'), `${file}: deve mencionar focusFireCap`);

    // Comandos essenciais
    assert.ok(content.includes('npm test'), `${file}: deve documentar npm test`);
    assert.ok(content.includes('npm run build'), `${file}: deve documentar npm run build`);
    assert.ok(content.includes('npm start'), `${file}: deve documentar npm start`);
    assert.ok(content.includes('node tools/optimize-assets.mjs'), `${file}: deve documentar optimize-assets.mjs`);
    assert.ok(content.includes('node tools/check-dist-size.mjs'), `${file}: deve documentar check-dist-size.mjs`);

    // Evita regressão para contagens legadas
    assert.doesNotMatch(content, /\b19\s+normais\b/i, `${file}: não deve conter contagem antiga 19 normais`);
    assert.doesNotMatch(content, /\b5\s+suítes\b/i, `${file}: não deve conter contagem antiga 5 suítes`);
    assert.doesNotMatch(content, /\b555\s+chaves\b/i, `${file}: não deve conter contagem antiga 555 chaves`);
  }

  // Valida também cardTiers + Entrada #007 + sincronização completa das suítes em package.json e DOCUMENTACAO_PROJETO.md
  const docProjeto = docs[1].content;
  assert.ok(
    docProjeto.includes(`cardTiers.json`) && docProjeto.includes(`${tiersCount}`),
    'docs/DOCUMENTACAO_PROJETO.md deve citar cardTiers.json e suas 63 entradas'
  );

  const balanceDoc = readText('docs/CHEFE_DE_BALANCEAMENTO.md');
  assert.match(balanceDoc, /ENTRADA #007/i, 'docs/CHEFE_DE_BALANCEAMENTO.md deve conter a Entrada #007');

  const pkg = readJson('package.json');
  const testScript = pkg?.scripts?.test || '';
  const testFiles = fs
    .readdirSync(path.join(REPO_ROOT, 'server', 'tests'))
    .filter(name => name.endsWith('.test.js'))
    .sort();

  assert.ok(testFiles.includes('docs-sync.test.js'), 'docs-sync.test.js deve existir em server/tests/');
  for (const testFile of testFiles) {
    assert.ok(
      testScript.includes(`server/tests/${testFile}`),
      `package.json scripts.test deve incluir server/tests/${testFile}`
    );
    assert.ok(
      docProjeto.includes(`server/tests/${testFile}`),
      `docs/DOCUMENTACAO_PROJETO.md deve listar server/tests/${testFile}`
    );
  }
  assert.match(
    docs[0].content,
    new RegExp(`\\b${testFiles.length}\\s+suítes\\b`, 'i'),
    `README.md deve informar ${testFiles.length} suítes`
  );
  assert.match(
    docProjeto,
    new RegExp(`\\b${testFiles.length}\\s+suítes\\b`, 'i'),
    `docs/DOCUMENTACAO_PROJETO.md deve informar ${testFiles.length} suítes`
  );
});
