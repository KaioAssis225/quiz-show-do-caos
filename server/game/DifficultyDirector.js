import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BALANCE = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/balance.json'), 'utf-8')
);

const PRESET_BOUNDS = {
  fast: { min: 1, max: 4, start: 1.5 },
  standard: { min: 1, max: 5, start: 1.6 },
  marathon: { min: 2, max: 5, start: 2.0 }
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Engine de Dificuldade Dinâmica (Director de Pacing & Dificuldade).
 *
 * Observa o desempenho real dos jogadores (taxa de acerto da rodada,
 * sequência coletiva de acertos/erros e maior streak individual) para:
 *  - Subir o nível conforme acertos e sequências crescem;
 *  - Descer o nível quando a sala trava ou acumula erros;
 *  - Variar o ritmo com ondas naturais e rodadas de respiro para nunca ficar
 *    preso apenas em perguntas difíceis.
 *
 * 100% determinística quando recebe o PRNG da sala (`rng`).
 */
export class DifficultyDirector {
  constructor({ preset = 'standard', rng = null, config = null } = {}) {
    this.config = {
      windowRounds: 5,
      highAccuracyThreshold: 0.8,
      goodAccuracyThreshold: 0.6,
      lowAccuracyThreshold: 0.35,
      stepHighAccuracy: 0.65,
      stepGoodAccuracy: 0.3,
      stepLowAccuracy: -0.5,
      stepZeroAccuracy: -0.85,
      hitStreakBonus: 0.2,
      missStreakPenalty: -0.3,
      playerStreakThreshold: 3,
      playerStreakBonus: 0.2,
      maxConsecutiveHard: 2,
      hardDifficultyFloor: 4,
      ...(BALANCE.difficultyDirector || {}),
      ...(config || {})
    };
    this._rng = typeof rng === 'function' ? rng : () => 0.5;
    this.reset(preset);
  }

  setRng(rng) {
    if (typeof rng === 'function') {
      this._rng = rng;
    }
  }

  setPreset(preset = 'standard') {
    this.preset = PRESET_BOUNDS[preset] ? preset : 'standard';
    const b = PRESET_BOUNDS[this.preset];
    this.level = clamp(this.level, b.min, b.max);
  }

  reset(preset = this.preset || 'standard') {
    this.preset = PRESET_BOUNDS[preset] ? preset : 'standard';
    const b = PRESET_BOUNDS[this.preset];
    this.level = b.start;
    this.roomHitStreak = 0;
    this.roomMissStreak = 0;
    this.maxPlayerStreak = 0;
    this.hardRunCount = 0;
    this.lastTrend = 'steady';
    this.recentAccuracies = [];
    this.recentDifficulties = [];
  }

  getBounds() {
    return PRESET_BOUNDS[this.preset] || PRESET_BOUNDS.standard;
  }

  /**
   * Registra o resultado de uma rodada concluída e ajusta o nível alvo contínuo.
   */
  recordRound({
    correctRatio = 0.5,
    maxPlayerStreak = 0,
    questionDifficulty = null,
    isBoss = false
  } = {}) {
    const cfg = this.config;
    const ratio = clamp(Number(correctRatio) || 0, 0, 1);
    const prevLevel = this.level;

    this.recentAccuracies.push(ratio);
    if (this.recentAccuracies.length > cfg.windowRounds) {
      this.recentAccuracies.shift();
    }

    if (Number.isInteger(questionDifficulty)) {
      this.recentDifficulties.push(questionDifficulty);
      if (this.recentDifficulties.length > 4) {
        this.recentDifficulties.shift();
      }
      if (!isBoss && questionDifficulty >= cfg.hardDifficultyFloor) {
        this.hardRunCount += 1;
      } else if (!isBoss) {
        this.hardRunCount = 0;
      }
    }

    this.maxPlayerStreak = Math.max(0, Number(maxPlayerStreak) || 0);

    let delta = 0;
    if (ratio >= cfg.highAccuracyThreshold) {
      this.roomHitStreak += 1;
      this.roomMissStreak = 0;
      delta += cfg.stepHighAccuracy;
      if (this.roomHitStreak >= 2) {
        delta += cfg.hitStreakBonus * Math.min(2, this.roomHitStreak - 1);
      }
    } else if (ratio >= cfg.goodAccuracyThreshold) {
      this.roomHitStreak += 1;
      this.roomMissStreak = 0;
      delta += cfg.stepGoodAccuracy;
      if (this.roomHitStreak >= 3) {
        delta += cfg.hitStreakBonus * 0.75;
      }
    } else if (ratio === 0) {
      this.roomMissStreak += 1;
      this.roomHitStreak = 0;
      delta += cfg.stepZeroAccuracy;
      if (this.roomMissStreak >= 2) {
        delta += cfg.missStreakPenalty;
      }
    } else if (ratio <= cfg.lowAccuracyThreshold) {
      this.roomMissStreak += 1;
      this.roomHitStreak = 0;
      delta += cfg.stepLowAccuracy;
      if (this.roomMissStreak >= 2) {
        delta += cfg.missStreakPenalty;
      }
    } else {
      // Zona equilibrada (0.35 < ratio < 0.60): mantém o ritmo estável
      this.roomHitStreak = 0;
      this.roomMissStreak = 0;
    }

    // Sequência individual forte puxa levemente o desafio pra cima
    if (this.maxPlayerStreak >= cfg.playerStreakThreshold && ratio >= cfg.goodAccuracyThreshold) {
      delta += cfg.playerStreakBonus;
    }

    const bounds = this.getBounds();
    this.level = Number(clamp(this.level + delta, bounds.min, bounds.max).toFixed(2));
    if (this.level > prevLevel + 0.05) {
      this.lastTrend = 'up';
    } else if (this.level < prevLevel - 0.05) {
      this.lastTrend = 'down';
    } else {
      this.lastTrend = 'steady';
    }

    return this.getSnapshot();
  }

  /**
   * Decide a dificuldade alvo (1..5) da próxima pergunta combinando:
   *  - nível dinâmico atual;
   *  - regra de respiro (evita 3+ perguntas difíceis seguidas);
   *  - variação ponderada determinística ao redor do nível alvo;
   *  - respeito rigoroso a Chefão [4..5], bounds do preset e allowedDifficulties.
   */
  pickTargetDifficulty({
    round = 1,
    isBoss = false,
    allowedDifficulties = null
  } = {}) {
    const cfg = this.config;
    const bounds = this.getBounds();

    const allowed = Array.isArray(allowedDifficulties) && allowedDifficulties.length > 0
      ? [...new Set(allowedDifficulties.map((d) => Number.parseInt(d, 10)).filter((d) => Number.isInteger(d) && d >= 1 && d <= 5))].sort((a, b) => a - b)
      : [1, 2, 3, 4, 5];

    if (isBoss) {
      const bossPool = allowed.filter((d) => d >= 4);
      const pool = bossPool.length > 0 ? bossPool : allowed;
      const pick = pool[Math.floor(this._rng() * pool.length)];
      return {
        targetDifficulty: pick,
        minDifficulty: Math.min(...pool),
        maxDifficulty: Math.max(...pool),
        isBreather: false
      };
    }

    // Rodada 1 começa acessível (1 ou 2, dentro do preset)
    if (round <= 1) {
      const r1Pool = allowed.filter((d) => d >= bounds.min && d <= Math.min(bounds.max, 2));
      const pool = r1Pool.length > 0 ? r1Pool : allowed;
      const pick = pool[Math.floor(this._rng() * pool.length)];
      return {
        targetDifficulty: pick,
        minDifficulty: Math.min(...pool),
        maxDifficulty: Math.max(...pool),
        isBreather: false
      };
    }

    const center = clamp(Math.round(this.level), bounds.min, bounds.max);

    // Regra de respiro: após 2+ perguntas difíceis (>= 4) seguidas, injeta uma mais leve (2 ou 3)
    const needsBreather = this.hardRunCount >= cfg.maxConsecutiveHard;
    if (needsBreather) {
      const breatherTarget = clamp(center >= 5 ? 3 : center - 1, bounds.min, Math.min(bounds.max, 3));
      const breatherCandidates = allowed.filter((d) => d >= bounds.min && d <= breatherTarget);
      const pick = breatherCandidates.length > 0
        ? breatherCandidates[breatherCandidates.length - 1]
        : allowed[0];
      return {
        targetDifficulty: pick,
        minDifficulty: Math.max(bounds.min, pick - 1),
        maxDifficulty: pick,
        isBreather: true
      };
    }

    // Variação ponderada ao redor do nível alvo:
    //  - 55% no nível alvo (center)
    //  - 25% um nível abaixo (center - 1) para respirar e variar
    //  - 20% um nível acima (center + 1) para dar tempero
    const rawWeights = [
      { d: center, w: 0.55 },
      { d: clamp(center - 1, bounds.min, bounds.max), w: 0.25 },
      { d: clamp(center + 1, bounds.min, bounds.max), w: 0.20 }
    ];

    // Consolida pesos por nível e filtra pelos níveis permitidos na sala
    const weightMap = new Map();
    for (const { d, w } of rawWeights) {
      if (!allowed.includes(d)) continue;
      weightMap.set(d, (weightMap.get(d) || 0) + w);
    }

    // Se nada caiu nos permitidos, escolhe o permitido mais próximo do center
    if (weightMap.size === 0) {
      let closest = allowed[0];
      let bestDist = Math.abs(closest - center);
      for (const d of allowed) {
        const dist = Math.abs(d - center);
        if (dist < bestDist) {
          bestDist = dist;
          closest = d;
        }
      }
      return {
        targetDifficulty: closest,
        minDifficulty: closest,
        maxDifficulty: closest,
        isBreather: false
      };
    }

    // Anti-monotonia: se as últimas 2 rodadas tiveram exatamente o mesmo nível, reduz seu peso pela metade
    const lastTwo = this.recentDifficulties.slice(-2);
    if (lastTwo.length === 2 && lastTwo[0] === lastTwo[1] && weightMap.size > 1) {
      const repeated = lastTwo[0];
      if (weightMap.has(repeated)) {
        weightMap.set(repeated, weightMap.get(repeated) * 0.45);
      }
    }

    const entries = [...weightMap.entries()];
    const totalWeight = entries.reduce((sum, [, w]) => sum + w, 0);
    let roll = this._rng() * totalWeight;
    let chosen = entries[0][0];
    for (const [d, w] of entries) {
      roll -= w;
      if (roll <= 0) {
        chosen = d;
        break;
      }
    }

    return {
      targetDifficulty: chosen,
      minDifficulty: clamp(center - 1, bounds.min, bounds.max),
      maxDifficulty: clamp(center + 1, bounds.min, bounds.max),
      isBreather: false
    };
  }

  getSnapshot() {
    return {
      level: this.level,
      roundedLevel: Math.round(this.level),
      trend: this.lastTrend,
      roomHitStreak: this.roomHitStreak,
      roomMissStreak: this.roomMissStreak,
      maxPlayerStreak: this.maxPlayerStreak,
      hardRunCount: this.hardRunCount,
      breatherNext: this.hardRunCount >= this.config.maxConsecutiveHard
    };
  }
}
