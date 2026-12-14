export const SEEN_TIPS_STORAGE_KEY = 'qdc.seenTips.v1';

export const TIP_IDS = Object.freeze([
  'firstMerchant',
  'firstBoss',
  'firstTargetCard',
  'guideQUESTION_READING',
  'guideREVEAL',
  'firstDuel'
]);

export function loadSeenTips() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SEEN_TIPS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function hasSeenTip(tipId) {
  if (!tipId) return true;
  const seen = loadSeenTips();
  return Boolean(seen[tipId]);
}

export function markTipSeen(tipId) {
  if (!tipId || typeof window === 'undefined') return;
  try {
    const next = { ...loadSeenTips(), [tipId]: true };
    window.localStorage.setItem(SEEN_TIPS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore private browsing / storage quota errors
  }
}

export function resetSeenTips() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SEEN_TIPS_STORAGE_KEY);
  } catch {
    // ignore
  }
}
