/**
 * Studio lighting modes mapped from authoritative game phases.
 * Pure module (Node ESM safe — zero DOM/browser access).
 */
export const LIGHTING_MODES = Object.freeze([
  'studio',
  'decision',
  'warm',
  'focus',
  'reveal',
  'backstage',
  'arena',
  'boss',
  'apotheosis'
]);

const BOSS_ACTIVE_PHASES = new Set(['PREPARATION', 'QUESTION_READING', 'QUESTION', 'REVEAL']);

/**
 * Maps a Quiz do Caos! phase (and optional boss round flag) to the active
 * StudioStage `[data-lighting]` preset.
 *
 * Minigame phases (`MINIGAME_BET`, `MINIGAME_PLAY`, `MINIGAME_REVEAL`) map to
 * `'arena'` so duel/legendary rounds get dedicated competitive arena lighting.
 *
 * @param {string} phase
 * @param {boolean} [isBossRound=false]
 * @returns {string}
 */
export function phaseToLighting(phase, isBossRound = false) {
  if (isBossRound && BOSS_ACTIVE_PHASES.has(phase)) {
    return 'boss';
  }

  switch (phase) {
    case 'VETO':
      return 'decision';
    case 'PREPARATION':
      return 'warm';
    case 'QUESTION_READING':
    case 'QUESTION':
      return 'focus';
    case 'REVEAL':
      return 'reveal';
    case 'MERCHANT':
      return 'backstage';
    case 'MINIGAME_BET':
    case 'MINIGAME_PLAY':
    case 'MINIGAME_REVEAL':
      return 'arena';
    case 'GAME_OVER':
      return 'apotheosis';
    case 'LOBBY':
    default:
      return 'studio';
  }
}
