import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const INDEX_CSS_PATH = path.join(REPO_ROOT, 'client', 'src', 'index.css');
const MENU_CSS_PATH = path.join(REPO_ROOT, 'client', 'src', 'components', 'menu', 'menu.css');
const INDEX_HTML_PATH = path.join(REPO_ROOT, 'client', 'index.html');

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function extractReducedMotionBlocks(css) {
  const blocks = [];
  const remaining = [];
  const regex = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/gi;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(css)) !== null) {
    remaining.push(css.slice(lastIdx, match.index));
    let depth = 1;
    let cursor = match.index + match[0].length;
    while (cursor < css.length && depth > 0) {
      if (css[cursor] === '{') depth += 1;
      else if (css[cursor] === '}') depth -= 1;
      cursor += 1;
    }
    const inner = css.slice(match.index + match[0].length, cursor - 1);
    blocks.push(inner);
    lastIdx = cursor;
    regex.lastIndex = cursor;
  }
  remaining.push(css.slice(lastIdx));

  return {
    reducedBlocks: blocks,
    outsideCss: remaining.join('\n')
  };
}

function extractRuleBlocks(css) {
  const cleaned = stripComments(css);
  const rules = [];
  let cursor = 0;

  while (cursor < cleaned.length) {
    const openBrace = cleaned.indexOf('{', cursor);
    if (openBrace === -1) break;
    const header = cleaned.slice(cursor, openBrace).trim();

    let depth = 1;
    let end = openBrace + 1;
    while (end < cleaned.length && depth > 0) {
      if (cleaned[end] === '{') depth += 1;
      else if (cleaned[end] === '}') depth -= 1;
      end += 1;
    }
    const body = cleaned.slice(openBrace + 1, end - 1);

    if (header.startsWith('@keyframes')) {
      cursor = end;
      continue;
    }
    if (header.startsWith('@media')) {
      rules.push(...extractRuleBlocks(body));
      cursor = end;
      continue;
    }

    rules.push({ selector: header, body });
    cursor = end;
  }
  return rules;
}

test('client/index.html configura viewport-fit=cover para safe areas móveis', () => {
  const html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
  assert.match(html, /<meta[^>]*name=["']viewport["'][^>]*viewport-fit=cover/i);
});

test('index.css e menu.css definem @media (prefers-reduced-motion: reduce) e cobrem animações infinite', () => {
  for (const [label, cssPath] of [
    ['client/src/index.css', INDEX_CSS_PATH],
    ['client/src/components/menu/menu.css', MENU_CSS_PATH]
  ]) {
    const raw = fs.readFileSync(cssPath, 'utf8');
    const { reducedBlocks, outsideCss } = extractReducedMotionBlocks(stripComments(raw));

    assert.ok(
      reducedBlocks.length > 0,
      `${label} deve conter bloco @media (prefers-reduced-motion: reduce)`
    );

    const reducedRules = reducedBlocks.flatMap(extractRuleBlocks);
    const overriddenSelectors = new Set();
    for (const rule of reducedRules) {
      const disablesMotion =
        /animation\s*:\s*none\b/i.test(rule.body) ||
        /animation-iteration-count\s*:\s*1\b/i.test(rule.body) ||
        /animation-duration\s*:\s*(0|1ms)\b/i.test(rule.body) ||
        /transition\s*:\s*none\b/i.test(rule.body);
      if (disablesMotion) {
        for (const sel of rule.selector.split(',')) {
          overriddenSelectors.add(sel.trim());
        }
      }
    }

    const outsideRules = extractRuleBlocks(outsideCss);
    for (const rule of outsideRules) {
      const hasInfinite = /\banimation(?:-iteration-count)?\s*:[^;]*\binfinite\b/i.test(rule.body);
      if (!hasInfinite) continue;

      for (const sel of rule.selector.split(',').map(s => s.trim()).filter(Boolean)) {
        assert.ok(
          overriddenSelectors.has(sel),
          `${label}: seletor "${sel}" usa animação infinite sem override em @media (prefers-reduced-motion: reduce)`
        );
      }
    }
  }
});

test('index.css limita .boss-bg a no máximo 3 ciclos e protege classes críticas em prefers-reduced-motion', () => {
  const raw = stripComments(fs.readFileSync(INDEX_CSS_PATH, 'utf8'));
  const { reducedBlocks, outsideCss } = extractReducedMotionBlocks(raw);
  const outsideRules = extractRuleBlocks(outsideCss);

  const bossRule = outsideRules.find(r => r.selector === '.boss-bg');
  assert.ok(bossRule, '.boss-bg deve existir em index.css');
  assert.ok(
    !/\binfinite\b/i.test(bossRule.body),
    '.boss-bg não pode usar animação infinite (risco WCAG 2.3.1)'
  );

  const animMatch = bossRule.body.match(/animation\s*:[^;]*\b(\d+)\s*;/i);
  assert.ok(animMatch, '.boss-bg deve declarar contagem finita de ciclos na animação');
  assert.ok(
    Number(animMatch[1]) <= 3,
    `.boss-bg deve ter no máximo 3 ciclos (encontrado: ${animMatch[1]})`
  );

  const raceRule = outsideRules.find(r => r.selector === '.race-bar');
  assert.ok(raceRule, '.race-bar deve existir em index.css');
  assert.match(raceRule.body, /transition\s*:\s*width\s+600ms\s+ease-out/i);

  const reducedRules = reducedBlocks.flatMap(extractRuleBlocks);
  const reducedText = reducedBlocks.join('\n');
  const requiredReducedClasses = [
    '.boss-bg',
    '.shake-hit',
    '.stamp-anim',
    '.race-bar',
    '.tv-static-overlay',
    '.chaos-siren-overlay',
    '.butter-slip',
    '.pop-in',
    '.animate-pulse',
    '.animate-bounce'
  ];

  for (const cls of requiredReducedClasses) {
    assert.ok(
      reducedRules.some(r => r.selector.split(',').map(s => s.trim()).includes(cls)),
      `${cls} deve ser explicitamente mitigada dentro de @media (prefers-reduced-motion: reduce)`
    );
  }
  assert.match(reducedText, /transition\s*:\s*none/i);
});
