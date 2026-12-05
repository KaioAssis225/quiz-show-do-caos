/**
 * Manages the user "Reduzir efeitos" accessibility preference (`localStorage['qdc.reduceFx']`).
 * Pure module (Node ESM safe — no top-level window/document/localStorage access).
 */
export const REDUCE_FX_STORAGE_KEY = 'qdc.reduceFx';

/**
 * Reads the persisted reduceFx preference safely.
 * @returns {boolean}
 */
export function getReduceFx() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage?.getItem(REDUCE_FX_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Syncs `data-reduce-fx` on `document.documentElement`.
 * @param {boolean} enabled
 * @returns {boolean}
 */
export function applyReduceFxAttribute(enabled) {
  const active = Boolean(enabled);
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.reduceFx = active ? 'true' : 'false';
  }
  return active;
}

/**
 * Persists `qdc.reduceFx`, updates `document.documentElement.dataset.reduceFx`,
 * and notifies listeners.
 * @param {boolean} enabled
 * @returns {boolean}
 */
export function setReduceFx(enabled) {
  const active = Boolean(enabled);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(REDUCE_FX_STORAGE_KEY, active ? 'true' : 'false');
    } catch {
      // Ignore storage access errors in private/restricted browsers
    }
  }
  applyReduceFxAttribute(active);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('qdc:reduceFxChange', { detail: { enabled: active } }));
  }
  return active;
}

/**
 * Checks whether reduced motion is active via either the app's `reduceFx` toggle
 * or the OS/browser `(prefers-reduced-motion: reduce)` media query.
 * @returns {boolean}
 */
export function isReducedMotionActive() {
  if (getReduceFx()) return true;

  if (typeof document !== 'undefined' && document.documentElement?.dataset?.reduceFx === 'true') {
    return true;
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return true;
      }
    } catch {
      // Ignore matchMedia errors
    }
  }

  return false;
}
