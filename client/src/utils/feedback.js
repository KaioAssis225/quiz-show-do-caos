import { isReducedMotionActive } from './reduceFx.js';

/**
 * Tactile feedback, cut-in pacing, and podium ordering utilities.
 * Pure module (Node ESM safe — DOM/navigator access is guarded inside functions).
 */
export const SHAKE_TIERS = Object.freeze({
  small: { className: 'shake-s', durationMs: 180 },
  medium: { className: 'shake-m', durationMs: 280 },
  large: { className: 'shake-l', durationMs: 380 }
});

const SHAKE_ALIASES = {
  s: 'small',
  small: 'small',
  m: 'medium',
  medium: 'medium',
  l: 'large',
  large: 'large'
};

const ALL_SHAKE_CLASSES = ['shake-s', 'shake-m', 'shake-l'];
const activeShakeTimers = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

/**
 * Triggers a decaying CSS shake class on a target element (defaults to `document.body`).
 * Respects `data-reduce-fx="true"` and `prefers-reduced-motion: reduce`.
 *
 * @param {'small'|'medium'|'large'} [tier='small']
 * @param {HTMLElement|null} [el=null]
 * @returns {boolean}
 */
export function triggerShake(tier = 'small', el = null) {
  if (typeof document === 'undefined') return false;
  if (isReducedMotionActive()) return false;

  const resolvedKey = SHAKE_ALIASES[tier] || 'small';
  const cfg = SHAKE_TIERS[resolvedKey];
  const target = el || document.body || document.documentElement;
  if (!target || !target.classList) return false;

  const prevTimer = activeShakeTimers?.get(target);
  if (prevTimer) {
    clearTimeout(prevTimer);
  }

  target.classList.remove(...ALL_SHAKE_CLASSES);
  // Force layout flush so consecutive shakes on the same tier replay cleanly
  void target.offsetWidth;
  target.classList.add(cfg.className);

  const timerId = setTimeout(() => {
    target.classList.remove(cfg.className);
    if (activeShakeTimers?.get(target) === timerId) {
      activeShakeTimers.delete(target);
    }
  }, cfg.durationMs);

  activeShakeTimers?.set(target, timerId);
  return true;
}

/**
 * Safely triggers short haptic vibration on coarse-pointer mobile devices.
 * No-ops on desktop, unsupported browsers, or when reduced motion / reduceFx is active.
 *
 * @param {number|number[]} [ms=30]
 * @returns {boolean}
 */
export function vibrateMobile(ms = 30) {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  if (isReducedMotionActive()) return false;

  const isCoarsePointer =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? Boolean(window.matchMedia('(pointer: coarse)')?.matches)
      : (navigator.maxTouchPoints || 0) > 0;

  if (!isCoarsePointer) return false;

  try {
    return Boolean(navigator.vibrate(ms));
  } catch {
    return false;
  }
}

/**
 * Computes the display duration (ms) for each card cut-in in the FIFO queue.
 * - Normal queue (< 3 items): 1200ms
 * - Saturated queue (>= 3 items): 600ms
 * - Reduced motion / reduceFx: 350ms
 *
 * @param {number} queueLength
 * @param {{ reducedMotion?: boolean }} [options]
 * @returns {number}
 */
export function compressCutInDuration(queueLength = 1, options = {}) {
  const reduced =
    typeof options.reducedMotion === 'boolean' ? options.reducedMotion : isReducedMotionActive();
  if (reduced) return 350;
  return Number(queueLength) >= 3 ? 600 : 1200;
}

/**
 * Sorts players descending by score (stable tie-breakers: winStreak desc, name asc, id asc)
 * and arranges the top 3 onto physical podium steps in visual `2nd — 1st — 3rd` order.
 *
 * Competition ranking (`1, 1, 3`) is preserved on `rank` when scores are equal, with `tied: true`.
 * Entrance delays follow ascending reveal order: 3rd = 0ms, 2nd = 400ms, 1st = 800ms.
 *
 * @param {Array<object>} [players=[]]
 * @returns {{ sorted: Array<object>, steps: Array<{ rank: number, slot: number, tied: boolean, player: object, heightClass: string, enterDelayMs: number }> }}
 */
export function orderPodium(players = []) {
  const list = Array.isArray(players) ? [...players] : [];
  const sorted = list.sort((a, b) => {
    const scoreDiff = (Number(b?.score) || 0) - (Number(a?.score) || 0);
    if (scoreDiff !== 0) return scoreDiff;

    const streakDiff = (Number(b?.winStreak) || 0) - (Number(a?.winStreak) || 0);
    if (streakDiff !== 0) return streakDiff;

    const nameDiff = String(a?.name || '').localeCompare(String(b?.name || ''));
    if (nameDiff !== 0) return nameDiff;

    return String(a?.id || '').localeCompare(String(b?.id || ''));
  });

  const scoreCounts = new Map();
  for (const player of sorted) {
    const s = Number(player?.score) || 0;
    scoreCounts.set(s, (scoreCounts.get(s) || 0) + 1);
  }

  const rankedTop = sorted.slice(0, 3).map((player, index, arr) => {
    const score = Number(player?.score) || 0;
    let rank = index + 1;
    if (index > 0 && score === (Number(arr[index - 1]?.score) || 0)) {
      // Share previous rank for exact score ties (1, 1, 3 or 1, 2, 2)
      let prevIdx = index - 1;
      while (prevIdx > 0 && (Number(arr[prevIdx - 1]?.score) || 0) === score) {
        prevIdx -= 1;
      }
      rank = prevIdx + 1;
    }
    return {
      rank,
      slot: index + 1,
      tied: (scoreCounts.get(score) || 0) > 1,
      player
    };
  });

  if (rankedTop.length === 0) {
    return { sorted, steps: [] };
  }

  const buildStep = (entry, fallbackSlot) => {
    const slot = entry.slot || fallbackSlot;
    if (slot === 1) {
      return {
        ...entry,
        heightClass: 'min-h-64 md:min-h-72',
        enterDelayMs: 800
      };
    }
    if (slot === 2) {
      return {
        ...entry,
        heightClass: 'min-h-52 md:min-h-60',
        enterDelayMs: 400
      };
    }
    return {
      ...entry,
      heightClass: 'min-h-44 md:min-h-52',
      enterDelayMs: 0
    };
  };

  let steps;
  if (rankedTop.length === 1) {
    steps = [buildStep(rankedTop[0], 1)];
  } else if (rankedTop.length === 2) {
    steps = [buildStep(rankedTop[1], 2), buildStep(rankedTop[0], 1)];
  } else {
    steps = [buildStep(rankedTop[1], 2), buildStep(rankedTop[0], 1), buildStep(rankedTop[2], 3)];
  }

  return { sorted, steps };
}
