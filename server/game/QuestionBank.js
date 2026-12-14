import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRng } from './rng.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BALANCE = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/balance.json'), 'utf-8')
);
const ADAPTIVE_CFG = BALANCE.adaptiveDifficulty || {
  highAccuracyThreshold: 0.8,
  lowAccuracyThreshold: 0.35,
  maxDelta: 1
};
const PRESET_DIFFICULTY_BOUNDS = {
  fast: { min: 1, max: 4 },
  standard: { min: 1, max: 5 },
  marathon: { min: 2, max: 5 }
};
const I18N_DIR = path.join(__dirname, '../data/i18n');
const rawDefaultQuestions = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/questions.json'), 'utf-8')
);

// Carrega metadados dos idiomas e todas as traduções disponíveis no disco (com cache em memória)
let LANGUAGES_META = [
  { code: 'pt', name: 'Português', nativeName: 'Português (BR)', flag: '🇧🇷', speechLang: 'pt-BR', dir: 'ltr' }
];
let UI_TRANSLATIONS = {};
let THEME_TRANSLATIONS = {};
let CARD_TRANSLATIONS = {};
const TRANSLATIONS_BY_LANG = {}; // langCode -> array alinhado 1-para-1 com questions.json

try {
  const langsPath = path.join(I18N_DIR, 'languages.json');
  if (fs.existsSync(langsPath)) {
    LANGUAGES_META = JSON.parse(fs.readFileSync(langsPath, 'utf-8'));
  }
  const uiPath = path.join(I18N_DIR, 'ui.json');
  if (fs.existsSync(uiPath)) {
    UI_TRANSLATIONS = JSON.parse(fs.readFileSync(uiPath, 'utf-8'));
  }
  const themesPath = path.join(I18N_DIR, 'themes.json');
  if (fs.existsSync(themesPath)) {
    THEME_TRANSLATIONS = JSON.parse(fs.readFileSync(themesPath, 'utf-8'));
  }
  const cardsPath = path.join(I18N_DIR, 'cards.json');
  if (fs.existsSync(cardsPath)) {
    CARD_TRANSLATIONS = JSON.parse(fs.readFileSync(cardsPath, 'utf-8'));
  }
  if (fs.existsSync(I18N_DIR)) {
    for (const file of fs.readdirSync(I18N_DIR)) {
      const m = /^questions\.([a-z]{2})\.json$/i.exec(file);
      if (!m) continue;
      const lang = m[1].toLowerCase();
      if (lang === 'pt') continue;
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(I18N_DIR, file), 'utf-8'));
        if (Array.isArray(parsed) && parsed.length === rawDefaultQuestions.length) {
          TRANSLATIONS_BY_LANG[lang] = parsed;
        }
      } catch {
        // Ignora arquivo em escrita parcial ou corrompido (carregamento resiliente)
      }
    }
  }
} catch {
  // Fallback silencioso para apenas PT-BR se pasta i18n não existir
}

const VALID_LANG_CODES = new Set(LANGUAGES_META.map(l => l.code));

function normalizeLangCode(langCode) {
  const code = typeof langCode === 'string' ? langCode.trim().toLowerCase() : '';
  return VALID_LANG_CODES.has(code) ? code : 'pt';
}

const I18N_BUNDLES_BY_LANG = Object.fromEntries(
  LANGUAGES_META.map(langMeta => {
    const code = langMeta.code;
    const themes = {};
    for (const [themeKey, byLang] of Object.entries(THEME_TRANSLATIONS)) {
      themes[themeKey] = byLang?.[code] || byLang?.pt || themeKey;
    }
    const cards = {};
    for (const [cardId, byLang] of Object.entries(CARD_TRANSLATIONS)) {
      const entry = byLang?.[code] || byLang?.pt;
      if (entry) {
        cards[cardId] = entry;
      }
    }
    return [
      code,
      {
        langMeta,
        ui: UI_TRANSLATIONS[code] || UI_TRANSLATIONS.pt || {},
        themes,
        cards
      }
    ];
  })
);

export function getLanguagesList() {
  return LANGUAGES_META;
}

export function getI18nBundle(langCode = 'pt') {
  const code = normalizeLangCode(langCode);
  return (
    I18N_BUNDLES_BY_LANG[code] ||
    I18N_BUNDLES_BY_LANG.pt || {
      langMeta: LANGUAGES_META[0],
      ui: {},
      themes: {},
      cards: {}
    }
  );
}

export function localizeCardData(card, langCode = 'pt') {
  if (!card || !card.id) return card;
  const code = normalizeLangCode(langCode);
  const trans = CARD_TRANSLATIONS[card.id]?.[code] || CARD_TRANSLATIONS[card.id]?.pt;
  if (!trans) return card;
  return {
    ...card,
    name: trans.name || card.name,
    attributeLabel: trans.attributeLabel || card.attributeLabel,
    description: trans.description || card.description
  };
}

export function localizeThemeName(theme, langCode = 'pt') {
  if (!theme) return theme;
  const code = normalizeLangCode(langCode);
  return THEME_TRANSLATIONS[theme]?.[code] || THEME_TRANSLATIONS[theme]?.pt || theme;
}

function normalizeDifficulty(val) {
  if (typeof val === 'number' && !isNaN(val)) {
    return Math.min(Math.max(Math.round(val), 1), 5);
  }
  const parsed = parseInt(val, 10);
  if (!isNaN(parsed)) {
    return Math.min(Math.max(parsed, 1), 5);
  }
  return 3;
}

const DEFAULT_QUESTIONS = rawDefaultQuestions.map((q, idx) => ({
  ...q,
  baseIndex: idx,
  difficulty: normalizeDifficulty(q.difficulty)
}));

const PACKS = new Map([
  ['pop', new Set(['Cinema', 'Música', 'Cultura Pop & TV', 'Animes & Mangás', 'Games & Mundo Geek'])],
  ['world', new Set(['Geografia', 'História', 'História do Brasil', 'Mitologia & Religião', 'Literatura & Arte'])],
  ['science', new Set(['Ciência & Tecnologia', 'Biologia & Natureza', 'Física & Astronomia', 'Matemática & Lógica', 'Invenções & Negócios'])],
  ['weekend', new Set(['Futebol', 'Esportes', 'Gastronomia & Culinária', 'Curiosidades'])]
]);

export class QuestionBank {
  constructor(rng = null) {
    this.allQuestions = [...DEFAULT_QUESTIONS];
    this.bannedThemes = new Set();
    this.usedIndices = new Set();
    this._rng = typeof rng === 'function' ? rng : createRng();
  }

  setRng(rng) {
    this._rng = typeof rng === 'function' ? rng : createRng();
  }

  setPack(id) {
    this.pack = PACKS.get(id);
    return this.pack ? id : 'all';
  }

  getThemes() {
    const themes = [...new Set(this.allQuestions.map(q => q.theme))];
    return this.pack ? themes.filter(theme => this.pack.has(theme)) : themes;
  }

  getAllowedThemes() {
    return this.getThemes().filter(t => !this.bannedThemes.has(t));
  }

  setBannedThemes(themes = []) {
    this.bannedThemes = new Set(themes);
  }

  addCustomQuestions(questions = []) {
    const valid = questions.filter(
      q =>
        q &&
        typeof q.question === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3
    ).map(q => ({
      theme: q.theme || 'Personalizado',
      question: q.question.trim(),
      options: q.options.map(o => String(o).trim()),
      correctIndex: q.correctIndex,
      difficulty: normalizeDifficulty(q.difficulty)
    }));

    if (valid.length > 0) {
      this.allQuestions = [...valid, ...this.allQuestions];
    }
    return valid.length;
  }

  pickNextTheme() {
    const allowed = this.getAllowedThemes();
    const pool = allowed.length > 0 ? allowed : this.getThemes();
    return pool[Math.floor(this._rng() * pool.length)];
  }

  static getDifficultyRangeForRound(
    round = 1,
    isBoss = false,
    recentAccuracy = null,
    preset = 'standard',
    progressRatio = null
  ) {
    if (isBoss) return { minDifficulty: 4, maxDifficulty: 5 };

    let baseMin = 4;
    let baseMax = 5;
    if (round <= 2) {
      baseMin = 1;
      baseMax = 2;
    } else if (round <= 5) {
      baseMin = 2;
      baseMax = 3;
    } else if (round <= 8) {
      baseMin = 3;
      baseMax = 4;
    } else if (typeof progressRatio === 'number' && Number.isFinite(progressRatio)) {
      // A partir da R9, evita platô fixo [4..5] em partidas longas acompanhando o progresso real rumo à meta
      if (progressRatio < 0.55) {
        baseMin = 2;
        baseMax = 3;
      } else if (progressRatio < 0.8) {
        baseMin = 3;
        baseMax = 4;
      }
    }

    const bounds = PRESET_DIFFICULTY_BOUNDS[preset] || PRESET_DIFFICULTY_BOUNDS.standard;
    const maxDelta = Number.isFinite(ADAPTIVE_CFG.maxDelta) ? ADAPTIVE_CFG.maxDelta : 1;
    let bias = 0;
    if (typeof recentAccuracy === 'number' && Number.isFinite(recentAccuracy)) {
      if (recentAccuracy >= (ADAPTIVE_CFG.highAccuracyThreshold ?? 0.8)) {
        bias = maxDelta;
      } else if (recentAccuracy <= (ADAPTIVE_CFG.lowAccuracyThreshold ?? 0.35)) {
        bias = -maxDelta;
      }
    }

    const clampedMin = Math.min(bounds.max, Math.max(bounds.min, baseMin + bias));
    const clampedMax = Math.min(bounds.max, Math.max(clampedMin, baseMax + bias));
    return {
      minDifficulty: clampedMin,
      maxDifficulty: clampedMax
    };
  }

  getDifficultyRangeForRound(
    round = 1,
    isBoss = false,
    recentAccuracy = null,
    preset = 'standard',
    progressRatio = null
  ) {
    return QuestionBank.getDifficultyRangeForRound(
      round,
      isBoss,
      recentAccuracy,
      preset,
      progressRatio
    );
  }

  getStats() {
    const total = this.allQuestions.length;
    const byTheme = {};
    const byDifficulty = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    for (const q of this.allQuestions) {
      const theme = q.theme || 'Outros';
      const diff = normalizeDifficulty(q.difficulty);

      byTheme[theme] = (byTheme[theme] || 0) + 1;
      byDifficulty[diff] = (byDifficulty[diff] || 0) + 1;
    }

    return {
      total,
      byTheme,
      byDifficulty
    };
  }

  drawQuestion(preferredTheme = null, options = {}) {
    let candidates = this.allQuestions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q, idx }) => (!this.pack || this.pack.has(q.theme)) && !this.bannedThemes.has(q.theme) && !this.usedIndices.has(idx));

    if (candidates.length === 0) {
      this.usedIndices.clear();
      candidates = this.allQuestions
        .map((q, idx) => ({ q, idx }))
        .filter(({ q }) => (!this.pack || this.pack.has(q.theme)) && !this.bannedThemes.has(q.theme));
    }

    if (candidates.length === 0) {
      candidates = this.allQuestions.map((q, idx) => ({ q, idx })).filter(({ q }) => !this.pack || this.pack.has(q.theme));
    }

    // Em salas estrangeiras, prioriza apenas perguntas com tradução válida (4 opções distintas)
    const reqLang = options.language ? this.normalizeLanguage(options.language) : 'pt';
    if (reqLang !== 'pt') {
      const validInLang = candidates.filter(({ q }) => Boolean(this.getQuestionInLanguage(q, reqLang)));
      if (validInLang.length > 0) {
        candidates = validInLang;
      }
    }

    // Restrição prévia pelos níveis de dificuldade permitidos na sala
    const allowedSet = Array.isArray(options.allowedDifficulties)
      ? new Set(
          options.allowedDifficulties
            .map((d) => Number.parseInt(d, 10))
            .filter((d) => Number.isInteger(d) && d >= 1 && d <= 5)
        )
      : null;
    const hasAllowedFilter = Boolean(allowedSet && allowedSet.size > 0 && allowedSet.size < 5);
    const allowedCandidates = hasAllowedFilter
      ? candidates.filter(({ q }) => allowedSet.has(normalizeDifficulty(q.difficulty)))
      : candidates;
    const basePool = allowedCandidates.length > 0 ? allowedCandidates : candidates;

    // Filtragem por tema (dentro dos níveis permitidos quando houver seleção)
    let themeFiltered = basePool;
    if (preferredTheme) {
      const byTheme = basePool.filter(({ q }) => q.theme === preferredTheme);
      if (byTheme.length > 0) {
        themeFiltered = byTheme;
      }
    }

    // Filtragem por faixa de dificuldade da rodada com fallback dentro do pool permitido
    let diffFiltered = themeFiltered;
    const { minDifficulty, maxDifficulty, targetDifficulty } = options;

    if (targetDifficulty !== undefined && targetDifficulty !== null) {
      const target = normalizeDifficulty(targetDifficulty);
      const match = themeFiltered.filter(({ q }) => normalizeDifficulty(q.difficulty) === target);
      if (match.length > 0) {
        diffFiltered = match;
      }
    } else if (minDifficulty !== undefined || maxDifficulty !== undefined) {
      const min = minDifficulty !== undefined ? normalizeDifficulty(minDifficulty) : 1;
      const max = maxDifficulty !== undefined ? normalizeDifficulty(maxDifficulty) : 5;
      const match = themeFiltered.filter(({ q }) => {
        const d = normalizeDifficulty(q.difficulty);
        return d >= min && d <= max;
      });
      if (match.length > 0) {
        diffFiltered = match;
      }
    }

    const picked = diffFiltered[Math.floor(this._rng() * diffFiltered.length)];
    this.usedIndices.add(picked.idx);
    return {
      ...picked.q,
      difficulty: normalizeDifficulty(picked.q.difficulty),
      source: 'local'
    };
  }

  getSupportedLanguages() {
    return LANGUAGES_META;
  }

  isValidLanguage(langCode) {
    return typeof langCode === 'string' && VALID_LANG_CODES.has(langCode.trim().toLowerCase());
  }

  normalizeLanguage(langCode) {
    return normalizeLangCode(langCode);
  }

  getAvailableForeignLanguages(excludeLang = 'pt') {
    const excluded = this.normalizeLanguage(excludeLang);
    const loadedForeign = Object.keys(TRANSLATIONS_BY_LANG);
    if (excluded === 'pt') return loadedForeign;
    return ['pt', ...loadedForeign.filter(lang => lang !== excluded)];
  }

  getLanguageMeta(langCode = 'pt') {
    const code = typeof langCode === 'string' ? langCode.trim().toLowerCase() : 'pt';
    return (
      LANGUAGES_META.find(l => l.code === code) || {
        code: code || 'pt',
        name: (code || 'PT').toUpperCase(),
        nativeName: (code || 'PT').toUpperCase(),
        flag: '🌍',
        speechLang: code || 'pt-BR',
        dir: code === 'ar' ? 'rtl' : 'ltr'
      }
    );
  }

  pickRandomForeignLanguage(questionObj, excludeLang = 'pt') {
    const excluded = this.normalizeLanguage(excludeLang);
    const langs = this.getAvailableForeignLanguages(excluded).filter(lang => {
      if (questionObj === undefined) return true;
      if (lang === 'pt' && typeof questionObj?.baseIndex !== 'number') {
        return false;
      }
      return Boolean(this.getQuestionInLanguage(questionObj, lang));
    });
    if (langs.length === 0) return null;
    return langs[Math.floor(this._rng() * langs.length)];
  }

  // Lookup O(1) via baseIndex (mantém correctIndex 100% sincronizado entre idiomas!)
  getQuestionInLanguage(questionObj, langCode) {
    if (!questionObj || !langCode) return null;
    const code = String(langCode).trim().toLowerCase();
    if (code === 'pt') {
      if (
        typeof questionObj.question !== 'string' ||
        !questionObj.question.trim() ||
        !Array.isArray(questionObj.options) ||
        questionObj.options.length !== 4 ||
        !questionObj.options.every(option => typeof option === 'string' && option.trim())
      ) {
        return null;
      }
      return {
        question: questionObj.question,
        options: questionObj.options,
        langMeta: this.getLanguageMeta('pt')
      };
    }

    if (typeof questionObj.baseIndex !== 'number') return null;
    const bank = TRANSLATIONS_BY_LANG[code];
    if (!bank) return null;
    const item = bank[questionObj.baseIndex];
    if (typeof item?.question !== 'string' || !item.question.trim() ||
        !Array.isArray(item.options) || item.options.length !== 4 ||
        !item.options.every(option => typeof option === 'string' && option.trim()) ||
        item.correctIndex !== questionObj.correctIndex) {
      return null;
    }
    const normalizedOptions = item.options.map(option =>
      option.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
    );
    if (new Set(normalizedOptions).size !== 4) return null;

    return {
      question: item.question,
      options: item.options,
      langMeta: this.getLanguageMeta(code)
    };
  }

  resolveQuestionForLanguage(questionObj, langCode = 'pt') {
    if (!questionObj) return null;
    const targetLang = this.normalizeLanguage(langCode);
    const translated = this.getQuestionInLanguage(questionObj, targetLang);
    if (translated) return translated;
    const fallbackPt = this.getQuestionInLanguage(questionObj, 'pt');
    if (fallbackPt) return fallbackPt;
    return {
      question: String(questionObj.question || ''),
      options: Array.isArray(questionObj.options) ? questionObj.options : [],
      langMeta: this.getLanguageMeta('pt')
    };
  }
}
