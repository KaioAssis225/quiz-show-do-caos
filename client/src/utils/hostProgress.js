export const HOST_DEVICE_ID_KEY = 'qdc.hostDeviceId';
export const HOST_PROGRESS_KEY = 'qdc.hostProgress.v1';

const UUID_RE = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{32})$/i;

export const PACKAGE_ORDER = [
  'starter_core',
  'tactical_sabotage',
  'corporate_chaos',
  'full_chaos'
];

function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function getOrCreateHostDeviceId() {
  if (typeof window === 'undefined') return generateUuid();
  try {
    const existing = window.localStorage.getItem(HOST_DEVICE_ID_KEY);
    if (existing && UUID_RE.test(existing.trim())) {
      return existing.trim();
    }
    const created = generateUuid();
    window.localStorage.setItem(HOST_DEVICE_ID_KEY, created);
    return created;
  } catch {
    return generateUuid();
  }
}

export function computeUnlockedPackages(progress = {}) {
  const matches = Number(progress?.matchesCompleted) || 0;
  const bossesIdsCount = Array.isArray(progress?.bossesDefeatedIds)
    ? progress.bossesDefeatedIds.length
    : 0;
  const bossesCount = Math.max(bossesIdsCount, Number(progress?.bossesDefeatedCount) || 0);
  const cups = Number(progress?.cupsWon) || 0;

  const unlocked = ['starter_core'];
  if (matches >= 1) {
    unlocked.push('tactical_sabotage');
  }
  if (matches >= 3 || bossesCount >= 3) {
    unlocked.push('corporate_chaos');
  }
  if (matches >= 5 || cups >= 1) {
    unlocked.push('full_chaos');
  }
  return unlocked;
}

export function getNextPendingPackage(progress = {}) {
  const unlocked = new Set(computeUnlockedPackages(progress));
  const matches = Number(progress?.matchesCompleted) || 0;
  const bossesIdsCount = Array.isArray(progress?.bossesDefeatedIds)
    ? progress.bossesDefeatedIds.length
    : 0;
  const bossesCount = Math.max(bossesIdsCount, Number(progress?.bossesDefeatedCount) || 0);

  if (!unlocked.has('tactical_sabotage')) {
    return {
      id: 'tactical_sabotage',
      reqKey: 'packages.reqMatches',
      reqFallback: '1 partida concluída',
      current: matches,
      target: 1
    };
  }
  if (!unlocked.has('corporate_chaos')) {
    return {
      id: 'corporate_chaos',
      reqKey: 'packages.reqBosses',
      reqFallback: '3 chefões vencidos',
      current: Math.min(3, Math.max(bossesCount, matches)),
      target: 3
    };
  }
  if (!unlocked.has('full_chaos')) {
    return {
      id: 'full_chaos',
      reqKey: 'packages.reqCups',
      reqFallback: '5 partidas ou 1 Copa vencida',
      current: Math.min(5, matches),
      target: 5
    };
  }
  return null;
}

function normalizeProgress(raw) {
  const hostDeviceId = getOrCreateHostDeviceId();
  const base = raw && typeof raw === 'object' ? raw : {};
  const bossesDefeatedIds = Array.isArray(base.bossesDefeatedIds)
    ? [...new Set(base.bossesDefeatedIds.filter((id) => typeof id === 'string' && id.trim()))]
    : [];
  const cardsSeen = Array.isArray(base.cardsSeen)
    ? [...new Set(base.cardsSeen.filter((id) => typeof id === 'string' && id.trim()))]
    : [];
  const titles = Array.isArray(base.titles)
    ? [...new Set(base.titles.filter((id) => typeof id === 'string' && id.trim()))]
    : [];
  const matchesCompleted = Math.max(0, Number(base.matchesCompleted) || 0);
  const bossesDefeatedCount = Math.max(
    bossesDefeatedIds.length,
    Number(base.bossesDefeatedCount) || 0
  );
  const cupsWon = Math.max(0, Number(base.cupsWon) || 0);

  const normalized = {
    version: 1,
    hostDeviceId:
      typeof base.hostDeviceId === 'string' && UUID_RE.test(base.hostDeviceId.trim())
        ? base.hostDeviceId.trim()
        : hostDeviceId,
    matchesCompleted,
    bossesDefeatedIds,
    bossesDefeatedCount,
    cupsWon,
    cardsSeen,
    unlockedPackages: [],
    titles
  };
  normalized.unlockedPackages = computeUnlockedPackages(normalized);
  return normalized;
}

export function loadHostProgress() {
  if (typeof window === 'undefined') return normalizeProgress({});
  try {
    const raw = window.localStorage.getItem(HOST_PROGRESS_KEY);
    return normalizeProgress(raw ? JSON.parse(raw) : {});
  } catch {
    return normalizeProgress({});
  }
}

export function saveHostProgress(progress) {
  const normalized = normalizeProgress(progress);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HOST_PROGRESS_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }
  return normalized;
}

export function applyMatchResult(publicState, extra = {}) {
  const current = loadHostProgress();
  const prevUnlocked = new Set(computeUnlockedPackages(current));

  const bossSet = new Set(current.bossesDefeatedIds);
  const candidateBossIds = [
    ...(Array.isArray(extra?.defeatedBossIds) ? extra.defeatedBossIds : []),
    ...(Array.isArray(publicState?.defeatedBossIds) ? publicState.defeatedBossIds : [])
  ];
  if (
    publicState?.isBossRound &&
    publicState?.currentBoss?.id &&
    publicState?.lastReveal?.breakdown?.some((r) => r.isCorrect)
  ) {
    candidateBossIds.push(publicState.currentBoss.id);
  }
  for (const id of candidateBossIds) {
    if (typeof id === 'string' && id.trim()) bossSet.add(id.trim());
  }

  const cardSet = new Set(current.cardsSeen);
  for (const id of Array.isArray(extra?.seenCardIds) ? extra.seenCardIds : []) {
    if (typeof id === 'string' && id.trim()) cardSet.add(id.trim());
  }
  for (const item of Array.isArray(publicState?.merchantStock) ? publicState.merchantStock : []) {
    if (item?.card?.id) cardSet.add(item.card.id);
  }

  const cupWonInMatch = Boolean(
    publicState?.series?.enabled &&
      publicState?.series?.finished &&
      publicState?.series?.champion
  );

  const extraBossCount = Number(extra?.bossesDefeatedCount ?? publicState?.bossesDefeatedCount ?? 0);
  const nextBossesDefeatedIds = [...bossSet];
  const nextBossesDefeatedCount = Math.max(
    nextBossesDefeatedIds.length,
    current.bossesDefeatedCount + (Number.isFinite(extraBossCount) && extraBossCount > 0 ? extraBossCount : 0)
  );

  const next = saveHostProgress({
    ...current,
    matchesCompleted: current.matchesCompleted + 1,
    bossesDefeatedIds: nextBossesDefeatedIds,
    bossesDefeatedCount: nextBossesDefeatedCount,
    cupsWon: current.cupsWon + (cupWonInMatch ? 1 : 0),
    cardsSeen: [...cardSet]
  });

  const newlyUnlockedPackages = next.unlockedPackages.filter((pkg) => !prevUnlocked.has(pkg));
  return {
    ...next,
    newlyUnlockedPackages
  };
}
