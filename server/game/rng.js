import crypto from 'crypto';

/**
 * Normaliza qualquer seed (número finito, string ou ausente) para inteiro uint32.
 */
export function normalizeSeed(seed) {
  if (typeof seed === 'number') {
    if (Number.isFinite(seed)) {
      return seed >>> 0;
    }
    return crypto.randomBytes(4).readUInt32BE(0);
  }
  if (typeof seed === 'string') {
    const trimmed = seed.trim();
    if (trimmed === '') {
      return crypto.randomBytes(4).readUInt32BE(0);
    }
    if (/^-?\d+$/.test(trimmed)) {
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed) && Math.abs(parsed) <= 0xFFFFFFFF) {
        return parsed >>> 0;
      }
    }
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }
  if (typeof seed === 'bigint') {
    return Number(seed & 0xFFFFFFFFn) >>> 0;
  }
  return crypto.randomBytes(4).readUInt32BE(0);
}

/**
 * Cria um PRNG Mulberry32 retornando floats determinísticos em [0, 1).
 */
export function createRng(seed) {
  const normalizedSeed = normalizeSeed(seed);
  let state = normalizedSeed >>> 0;
  const rng = () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.seed = normalizedSeed;
  return rng;
}

/**
 * Retorna inteiro inclusivo entre min e max usando o PRNG fornecido.
 */
export function rngInt(rng, min, max) {
  const rand = typeof rng === 'function' ? rng : createRng();
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return Math.floor(rand() * (hi - lo + 1)) + lo;
}

/**
 * Embaralha um array in-place via Fisher-Yates imparcial usando o PRNG fornecido.
 */
export function rngShuffle(arr, rng) {
  const rand = typeof rng === 'function' ? rng : createRng();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
