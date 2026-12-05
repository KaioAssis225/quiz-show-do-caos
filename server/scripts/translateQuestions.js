import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const QUESTIONS_PATH = path.join(__dirname, '../data/questions.json');
const OUT_DIR = path.join(__dirname, '../data/i18n');

const LANG_MAP = {
  en: 'en',
  es: 'es',
  ru: 'ru',
  ja: 'ja',
  ko: 'ko',
  zh: 'zh-CN',
  fr: 'fr',
  de: 'de',
  tr: 'tr',
  ar: 'ar'
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

function sanitizeLine(str) {
  return String(str ?? '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ENDPOINTS = [
  {
    url: tl => `https://translate.google.com/translate_a/single?client=at&sl=pt&tl=${encodeURIComponent(tl)}&dt=t`,
    ua: 'AndroidTranslate/5.3.0.RC02.130475354-53000263 5.1 phone TRANSLATE_OPM5_TEST_1'
  },
  {
    url: tl => `https://translate.googleapis.com/translate_a/single?client=gtx&sl=pt&tl=${encodeURIComponent(tl)}&dt=t`,
    ua: 'Mozilla/5.0'
  }
];

async function translateRaw(lines, tl, attempt = 0) {
  const body = 'q=' + encodeURIComponent(lines.join('\n'));
  const ep = ENDPOINTS[attempt % ENDPOINTS.length];
  try {
    const res = await fetch(ep.url(tl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': ep.ua
      },
      body
    });
    if (res.status === 429 || res.status >= 500) {
      if (attempt < 10) {
        const waitMs = Math.min(60000, 1500 * Math.pow(1.8, attempt) + Math.random() * 500);
        await sleep(waitMs);
        return translateRaw(lines, tl, attempt + 1);
      }
      throw new Error(`HTTP ${res.status} for ${tl}`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${tl}`);
    const data = await res.json();
    const joined = (data[0] || []).map(seg => seg[0] || '').join('');
    return joined.split('\n').map(s => s.trim());
  } catch (err) {
    if (attempt < 8) {
      await sleep(1200 * Math.pow(1.7, attempt) + Math.random() * 400);
      return translateRaw(lines, tl, attempt + 1);
    }
    throw err;
  }
}

async function translateLinesSafe(lines, tl) {
  if (lines.length === 0) return [];
  const out = await translateRaw(lines, tl);
  if (out.length === lines.length && out.every(s => s.length > 0)) {
    return out;
  }
  // If line count shifted, recursively split in half until 1-by-1
  if (lines.length === 1) {
    const single = out.join(' ').trim();
    return [single || lines[0]];
  }
  const mid = Math.ceil(lines.length / 2);
  const left = await translateLinesSafe(lines.slice(0, mid), tl);
  const right = await translateLinesSafe(lines.slice(mid), tl);
  return [...left, ...right];
}

function buildBatches(questions, maxChars = 4600, maxQuestions = 22) {
  const batches = [];
  let current = [];
  let chars = 0;
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const lines = [sanitizeLine(q.question), ...q.options.map(sanitizeLine)];
    const len = lines.reduce((acc, s) => acc + s.length + 1, 0);
    if (current.length > 0 && (chars + len > maxChars || current.length >= maxQuestions)) {
      batches.push(current);
      current = [];
      chars = 0;
    }
    current.push({ index: i, q, lines });
    chars += len;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}

async function translateLanguage(langCode, questions, concurrency = 4) {
  const tl = LANG_MAP[langCode];
  if (!tl) throw new Error(`Unknown language: ${langCode}`);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, `questions.${langCode}.json`);
  const tmpPath = path.join(OUT_DIR, `.questions.${langCode}.partial.json`);

  // Resume support
  let result = new Array(questions.length).fill(null);
  if (fs.existsSync(outPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(outPath, 'utf8'));
      if (Array.isArray(existing) && existing.length === questions.length) {
        console.log(`[${langCode}] Already complete (${existing.length} questions). Skipping.`);
        return;
      }
    } catch {}
  }
  if (fs.existsSync(tmpPath)) {
    try {
      const partial = JSON.parse(fs.readFileSync(tmpPath, 'utf8'));
      if (Array.isArray(partial) && partial.length === questions.length) {
        result = partial;
      }
    } catch {}
  }

  const allBatches = buildBatches(questions);
  const pendingBatches = allBatches.filter(b => b.some(item => !result[item.index]));
  const totalBatches = allBatches.length;
  let completedBatches = totalBatches - pendingBatches.length;

  console.log(`[${langCode}] Starting: ${pendingBatches.length}/${totalBatches} batches remaining...`);

  let cursor = 0;
  let lastSave = Date.now();

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= pendingBatches.length) break;
      const batch = pendingBatches[idx];
      const flatLines = batch.flatMap(item => item.lines);
      const translated = await translateLinesSafe(flatLines, tl);

      let offset = 0;
      for (const item of batch) {
        const qText = translated[offset];
        const opts = translated.slice(offset + 1, offset + 5);
        offset += 5;
        result[item.index] = {
          theme: item.q.theme,
          difficulty: item.q.difficulty,
          question: qText,
          options: opts,
          correctIndex: item.q.correctIndex
        };
      }

      completedBatches++;
      if (completedBatches % 40 === 0 || completedBatches === totalBatches) {
        console.log(`[${langCode}] Progress: ${completedBatches}/${totalBatches} batches`);
      }
      if (Date.now() - lastSave > 15000) {
        lastSave = Date.now();
        fs.writeFileSync(tmpPath, JSON.stringify(result), 'utf8');
      }
      await sleep(220 + Math.random() * 120);
    }
  }

  const workers = Array.from({ length: concurrency }, () => worker());
  await Promise.all(workers);

  const missing = result.filter(x => !x).length;
  if (missing > 0) throw new Error(`[${langCode}] ${missing} questions missing after translation!`);

  fs.writeFileSync(outPath, JSON.stringify(result), 'utf8');
  if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  console.log(`[${langCode}] DONE! Saved ${result.length} questions -> ${outPath}`);
}

const args = process.argv.slice(2);
const targetLangs = args.length > 0 ? args : Object.keys(LANG_MAP);
const questions = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf8'));

for (const lang of targetLangs) {
  await translateLanguage(lang, questions, 3);
}
