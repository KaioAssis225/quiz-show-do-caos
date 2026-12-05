/**
 * Pure audio mixing math, dual-screen role matrix, phase-to-music state mapper,
 * crowd event mapping, and dubbing script parser.
 *
 * 100% pure ESM with zero DOM/Web Audio dependencies so it runs directly in Node tests.
 */

export const AUDIO_BUSES = Object.freeze(['master', 'bgm', 'sfx', 'crowd', 'voice']);

export const AUDIO_ROLES = Object.freeze(['tv', 'phone', 'remote']);

export const AUDIO_CATEGORIES = Object.freeze(['bgm', 'crowd', 'voice', 'sfx', 'micro_sfx']);

export const CROWD_CATEGORIES = Object.freeze(['applause', 'cheer', 'oooh', 'boo', 'laugh']);

export const TRACK_PHASES = Object.freeze([
  'LOBBY',
  'VETO',
  'PREPARATION',
  'QUESTION_READING',
  'QUESTION',
  'REVEAL',
  'MERCHANT',
  'MINIGAME_BET',
  'MINIGAME_PLAY',
  'MINIGAME_REVEAL',
  'GAME_OVER'
]);

/**
 * Balanced default slider positions (0..1) that map via quadratic curve
 * (`sliderToGain`) close to reference levels:
 * master ~0.90, bgm ~0.38, sfx ~0.77, crowd ~0.48, voice ~0.90.
 */
export const DEFAULT_MIX = Object.freeze({
  master: 0.95,
  bgm: 0.62,
  sfx: 0.88,
  crowd: 0.69,
  voice: 0.95
});

export function clamp01(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (n >= 1) return 1;
  return n;
}

/**
 * Quadratic perceptual slider curve: `v <= 0 ? 0 : Math.min(1, v * v)`.
 */
export function sliderToGain(value01) {
  const v = Number(value01);
  if (!Number.isFinite(v) || v <= 0) return 0;
  if (v >= 1) return 1;
  return Math.min(1, v * v);
}

/**
 * Convert decibels to linear gain (`10^(db/20)`).
 */
export function dbToGain(db) {
  const n = Number(db);
  if (n === -Infinity) return 0;
  if (!Number.isFinite(n)) return 1;
  return Math.pow(10, n / 20);
}

/**
 * Dual-screen responsibility matrix:
 * - `tv` (alias `host`): allows every bus/category on the shared stage screen.
 * - `phone` (alias `player`): mutes `bgm`, `crowd`, and `voice` to avoid echo/cacophony,
 *   while allowing local tactile `sfx` and `micro_sfx`.
 * - `remote`: solo / Discord remote mode — enables `bgm` (attenuated to 0.65x in SoundEngine),
 *   `crowd`, `voice`, `sfx`, and `micro_sfx` locally when the player has no TV audio in the room.
 */
export const ROLE_CATEGORY_MATRIX = Object.freeze({
  tv: Object.freeze({
    bgm: true,
    crowd: true,
    voice: true,
    sfx: true,
    micro_sfx: true
  }),
  phone: Object.freeze({
    bgm: false,
    crowd: false,
    voice: false,
    sfx: true,
    micro_sfx: true
  }),
  remote: Object.freeze({
    bgm: true,
    crowd: true,
    voice: true,
    sfx: true,
    micro_sfx: true
  })
});

export function normalizeAudioRole(role) {
  if (role === 'tv' || role === 'host') return 'tv';
  if (role === 'remote') return 'remote';
  if (role === 'phone' || role === 'player') return 'phone';
  return 'phone';
}

export function canPlayOnRole(role, category) {
  const normalizedRole = normalizeAudioRole(role);
  const row = ROLE_CATEGORY_MATRIX[normalizedRole];
  if (!row) return false;
  return row[category] === true;
}

const BASE_PHASE_TRACKS = Object.freeze({
  LOBBY: { state: 'lobby_groove', tempoBpm: 116, intensity: 0.55, lowpassHz: 16000, muted: false },
  VETO: { state: 'veto_panel', tempoBpm: 104, intensity: 0.45, lowpassHz: 12000, muted: false },
  PREPARATION: { state: 'prep_heist', tempoBpm: 132, intensity: 0.72, lowpassHz: 18000, muted: false },
  QUESTION_READING: { state: 'question_reading_drone', tempoBpm: 90, intensity: 0.35, lowpassHz: 650, muted: false },
  QUESTION: { state: 'question_tension', tempoBpm: 124, intensity: 0.78, lowpassHz: 18000, muted: false },
  REVEAL: { state: 'reveal_climax', tempoBpm: 120, intensity: 0.65, lowpassHz: 18000, muted: false },
  MERCHANT: { state: 'merchant_casino', tempoBpm: 118, intensity: 0.60, lowpassHz: 14000, muted: false },
  MINIGAME_BET: { state: 'minigame_bet', tempoBpm: 128, intensity: 0.68, lowpassHz: 16000, muted: false },
  MINIGAME_PLAY: { state: 'minigame_arcade', tempoBpm: 145, intensity: 0.90, lowpassHz: 20000, muted: false },
  MINIGAME_REVEAL: { state: 'minigame_reveal', tempoBpm: 124, intensity: 0.70, lowpassHz: 16000, muted: false },
  GAME_OVER: { state: 'game_over_fanfare', tempoBpm: 122, intensity: 0.85, lowpassHz: 20000, muted: false }
});

/**
 * Map any of the 11 game phases (+ boss round / blind_clock / remaining question seconds)
 * to a deterministic adaptive BGM state descriptor.
 */
export function mapPhaseToTrackState(phase, opts = {}) {
  const {
    isBossRound = false,
    minigameId = null,
    secondsLeft = null,
    totalSeconds = null
  } = opts || {};

  if (phase === 'MINIGAME_PLAY' && minigameId === 'blind_clock') {
    return {
      state: 'silent_clock',
      tempoBpm: 0,
      intensity: 0,
      lowpassHz: 650,
      muted: true
    };
  }

  if (isBossRound) {
    if (phase === 'PREPARATION') {
      return {
        state: 'boss_invasion',
        tempoBpm: 150,
        intensity: 0.92,
        lowpassHz: 18000,
        muted: false
      };
    }
    if (phase === 'QUESTION_READING') {
      return {
        state: 'boss_reading_drone',
        tempoBpm: 110,
        intensity: 0.50,
        lowpassHz: 700,
        muted: false
      };
    }
    if (phase === 'QUESTION') {
      const hasTimer = Number.isFinite(Number(secondsLeft)) && Number.isFinite(Number(totalSeconds)) && Number(totalSeconds) > 0;
      const progress = hasTimer ? clamp01(1 - Number(secondsLeft) / Number(totalSeconds)) : 0;
      return {
        state: 'boss_question',
        tempoBpm: Math.round(150 + progress * 50),
        intensity: Number((0.92 + progress * 0.08).toFixed(2)),
        lowpassHz: 20000,
        muted: false
      };
    }
    if (phase === 'REVEAL') {
      return {
        state: 'boss_reveal',
        tempoBpm: 130,
        intensity: 0.75,
        lowpassHz: 18000,
        muted: false
      };
    }
  }

  if (phase === 'QUESTION') {
    const base = BASE_PHASE_TRACKS.QUESTION;
    const hasTimer = Number.isFinite(Number(secondsLeft)) && Number.isFinite(Number(totalSeconds)) && Number(totalSeconds) > 0;
    if (hasTimer) {
      const progress = clamp01(1 - Number(secondsLeft) / Number(totalSeconds));
      const tempoBpm = Math.round(112 + progress * (220 - 112));
      const intensity = Number((0.72 + progress * 0.28).toFixed(2));
      return {
        ...base,
        tempoBpm,
        intensity
      };
    }
    return { ...base };
  }

  const preset = BASE_PHASE_TRACKS[phase];
  if (preset) {
    return { ...preset };
  }

  return {
    state: 'menu_opening',
    tempoBpm: 112,
    intensity: 0.45,
    lowpassHz: 14000,
    muted: false
  };
}

export const CROWD_EVENT_MAP = Object.freeze({
  applause: 'applause',
  cheer: 'cheer',
  oooh: 'oooh',
  boo: 'boo',
  laugh: 'laugh',
  correct: 'applause',
  podium: 'cheer',
  boss_defeated: 'cheer',
  tigrinho_win: 'cheer',
  win_streak: 'cheer',
  victory: 'cheer',
  sabotage_heavy: 'oooh',
  mirror: 'oooh',
  sudden_death: 'oooh',
  legendary: 'oooh',
  all_wrong: 'boo',
  zero_correct: 'boo',
  no_answers: 'boo',
  tigrinho_loss: 'laugh',
  funny_fail: 'laugh',
  in_debt: 'laugh'
});

/**
 * Map a game event type to one of the 5 real crowd audio categories:
 * `'applause' | 'cheer' | 'oooh' | 'boo' | 'laugh'` (or `null` if unmapped).
 */
export function mapEventToCrowdCategory(eventType) {
  if (typeof eventType !== 'string' || !eventType.trim()) return null;
  const normalized = eventType.trim().toLowerCase();
  return CROWD_EVENT_MAP[normalized] || null;
}

/**
 * Extract cue/take IDs (`| \`id-01\` | ...`) from dubbing script markdown files (06 and 07).
 */
export function parseScriptLineIds(markdownText, { unique = false } = {}) {
  if (typeof markdownText !== 'string' || markdownText.length === 0) return [];
  const ids = [];
  const lines = markdownText.split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\|\s*`([a-z0-9_-]+)`\s*\|/i);
    if (match) {
      ids.push(match[1]);
    }
  }
  if (unique) {
    return [...new Set(ids)];
  }
  return ids;
}
