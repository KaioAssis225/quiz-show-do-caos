import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORAGE_DIR = path.resolve(__dirname, '../storage');
const DEFAULT_DB_PATH = path.join(STORAGE_DIR, 'accounts.sqlite');
const SECRET_FILE_PATH = path.join(STORAGE_DIR, '.auth-secret');
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

let DatabaseSync = null;
try {
  ({ DatabaseSync } = await import('node:sqlite'));
} catch {
  DatabaseSync = null;
}

function getAuthSecret() {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim().length >= 16) {
    return process.env.AUTH_SECRET.trim();
  }
  if (process.env.LEAGUES_STORAGE === 'memory') {
    return 'qdc-test-ephemeral-secret-key-0000';
  }
  try {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
    if (fs.existsSync(SECRET_FILE_PATH)) {
      const saved = fs.readFileSync(SECRET_FILE_PATH, 'utf8').trim();
      if (saved.length >= 32) return saved;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE_PATH, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const AUTH_SECRET = getAuthSecret();

export function sanitizeDisplayName(raw, fallback = 'Jogador') {
  const clean = String(raw || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 18);
  return clean || fallback;
}

export function signSessionToken(accountId) {
  if (!accountId) return null;
  const payload = Buffer.from(
    JSON.stringify({ sub: String(accountId), exp: Date.now() + TOKEN_TTL_MS })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed?.sub || !parsed?.exp || Date.now() > parsed.exp) return null;
    return String(parsed.sub);
  } catch {
    return null;
  }
}

export async function verifyGoogleIdToken(credential) {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  if (!clientId) {
    throw new Error('GOOGLE_NOT_CONFIGURED');
  }
  if (typeof credential !== 'string' || credential.trim().length < 20) {
    throw new Error('INVALID_CREDENTIAL');
  }
  const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential.trim())}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('INVALID_GOOGLE_TOKEN');
  }
  const data = await res.json();
  if (!data?.sub || data.aud !== clientId) {
    throw new Error('GOOGLE_AUDIENCE_MISMATCH');
  }
  return {
    sub: String(data.sub),
    name: sanitizeDisplayName(data.given_name || data.name || 'Jogador'),
    picture: typeof data.picture === 'string' ? data.picture : null
  };
}

function formatAccountRow(row) {
  if (!row) return null;
  const totalAnswers = Number(row.total_answers) || 0;
  const correctAnswers = Number(row.correct_answers) || 0;
  return {
    id: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url || null,
    provider: 'google',
    wins: Number(row.wins) || 0,
    gamesPlayed: Number(row.games_played) || 0,
    totalScore: Number(row.total_score) || 0,
    correctAnswers,
    totalAnswers,
    accuracyPct: totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0,
    cardsPlayed: Number(row.cards_played) || 0,
    nightCups: Number(row.night_cups) || 0,
    bestStreak: Number(row.best_streak) || 0,
    updatedAt: row.updated_at
  };
}

class MemoryAccountStore {
  constructor() {
    this.byId = new Map();
    this.bySub = new Map();
  }
  getById(id) {
    return this.byId.get(id) || null;
  }
  upsertGoogle({ sub, name, picture, nowIso }) {
    const existingId = this.bySub.get(sub);
    if (existingId && this.byId.has(existingId)) {
      const row = this.byId.get(existingId);
      row.avatar_url = picture || row.avatar_url;
      row.updated_at = nowIso;
      return { ...row };
    }
    const id = crypto.createHash('sha256').update(`google:${sub}`).digest('hex').slice(0, 24);
    const row = {
      id,
      google_sub: sub,
      display_name: sanitizeDisplayName(name),
      avatar_url: picture || null,
      wins: 0,
      games_played: 0,
      total_score: 0,
      correct_answers: 0,
      total_answers: 0,
      cards_played: 0,
      night_cups: 0,
      best_streak: 0,
      created_at: nowIso,
      updated_at: nowIso
    };
    this.byId.set(id, row);
    this.bySub.set(sub, id);
    return { ...row };
  }
  updateDisplayName(id, displayName, nowIso) {
    const row = this.byId.get(id);
    if (!row) return null;
    row.display_name = sanitizeDisplayName(displayName, row.display_name);
    row.updated_at = nowIso;
    return { ...row };
  }
  applyStats(id, delta, nowIso) {
    const row = this.byId.get(id);
    if (!row) return;
    row.wins += delta.win ? 1 : 0;
    row.games_played += 1;
    row.total_score += Math.max(0, Math.round(delta.score || 0));
    row.correct_answers += Math.max(0, Math.round(delta.correctAnswers || 0));
    row.total_answers += Math.max(0, Math.round(delta.totalAnswers || 0));
    row.cards_played += Math.max(0, Math.round(delta.cardsPlayed || 0));
    row.night_cups += delta.nightCup ? 1 : 0;
    row.best_streak = Math.max(row.best_streak, Math.max(0, Math.round(delta.bestStreak || 0)));
    row.updated_at = nowIso;
  }
  listAll() {
    return Array.from(this.byId.values()).map((r) => ({ ...r }));
  }
}

class SqliteAccountStore {
  constructor(dbPath) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        google_sub TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        avatar_url TEXT,
        wins INTEGER NOT NULL DEFAULT 0,
        games_played INTEGER NOT NULL DEFAULT 0,
        total_score INTEGER NOT NULL DEFAULT 0,
        correct_answers INTEGER NOT NULL DEFAULT 0,
        total_answers INTEGER NOT NULL DEFAULT 0,
        cards_played INTEGER NOT NULL DEFAULT 0,
        night_cups INTEGER NOT NULL DEFAULT 0,
        best_streak INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_accounts_wins ON accounts (wins DESC, total_score DESC);
    `);
  }
  getById(id) {
    return this.db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) || null;
  }
  upsertGoogle({ sub, name, picture, nowIso }) {
    const existing = this.db.prepare('SELECT * FROM accounts WHERE google_sub = ?').get(sub);
    if (existing) {
      this.db
        .prepare('UPDATE accounts SET avatar_url = COALESCE(?, avatar_url), updated_at = ? WHERE id = ?')
        .run(picture || null, nowIso, existing.id);
      return this.getById(existing.id);
    }
    const id = crypto.createHash('sha256').update(`google:${sub}`).digest('hex').slice(0, 24);
    const cleanName = sanitizeDisplayName(name);
    this.db
      .prepare(`
        INSERT INTO accounts (id, google_sub, display_name, avatar_url, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(id, sub, cleanName, picture || null, nowIso, nowIso);
    return this.getById(id);
  }
  updateDisplayName(id, displayName, nowIso) {
    const existing = this.getById(id);
    if (!existing) return null;
    const cleanName = sanitizeDisplayName(displayName, existing.display_name);
    this.db
      .prepare('UPDATE accounts SET display_name = ?, updated_at = ? WHERE id = ?')
      .run(cleanName, nowIso, id);
    return this.getById(id);
  }
  applyStats(id, delta, nowIso) {
    this.db
      .prepare(`
        UPDATE accounts
        SET wins = wins + ?,
            games_played = games_played + 1,
            total_score = total_score + ?,
            correct_answers = correct_answers + ?,
            total_answers = total_answers + ?,
            cards_played = cards_played + ?,
            night_cups = night_cups + ?,
            best_streak = MAX(best_streak, ?),
            updated_at = ?
        WHERE id = ?
      `)
      .run(
        delta.win ? 1 : 0,
        Math.max(0, Math.round(delta.score || 0)),
        Math.max(0, Math.round(delta.correctAnswers || 0)),
        Math.max(0, Math.round(delta.totalAnswers || 0)),
        Math.max(0, Math.round(delta.cardsPlayed || 0)),
        delta.nightCup ? 1 : 0,
        Math.max(0, Math.round(delta.bestStreak || 0)),
        nowIso,
        id
      );
  }
  listAll() {
    return this.db.prepare('SELECT * FROM accounts').all();
  }
}

export class AccountService {
  constructor(store) {
    this.store = store;
  }

  getAccount(accountId) {
    if (!accountId) return null;
    return formatAccountRow(this.store.getById(accountId));
  }

  upsertGoogleAccount({ sub, name, picture }) {
    const row = this.store.upsertGoogle({
      sub,
      name,
      picture,
      nowIso: new Date().toISOString()
    });
    return formatAccountRow(row);
  }

  updateDisplayName(accountId, displayName) {
    const row = this.store.updateDisplayName(accountId, displayName, new Date().toISOString());
    return formatAccountRow(row);
  }

  /**
   * Records match results for authenticated players.
   * Anti-farm rule: requires at least 2 human players in the match (unless DEBUG=1).
   */
  recordMatchResults({ players = [], winnerId = null, winnerIds = [], cupWinnerId = null } = {}) {
    const humans = players.filter((p) => p && !p.isBot);
    const allowSoloDebug = process.env.DEBUG === '1';
    if (humans.length < 2 && !allowSoloDebug) return false;

    const nowIso = new Date().toISOString();
    let updatedAny = false;
    for (const p of humans) {
      if (!p.accountId) continue;
      this.store.applyStats(
        p.accountId,
        {
          win: p.id === winnerId || winnerIds.includes(p.id),
          score: p.score || 0,
          correctAnswers: p.stats?.correctAnswers || 0,
          totalAnswers: p.stats?.totalAnswers || 0,
          cardsPlayed: p.stats?.cardsPlayed || 0,
          nightCup: Boolean(cupWinnerId && p.id === cupWinnerId),
          bestStreak: p.stats?.bestStreak || p.winStreak || 0
        },
        nowIso
      );
      updatedAny = true;
    }
    return updatedAny;
  }

  getLeaderboard({ sort = 'wins', limit = 50 } = {}) {
    const maxRows = Math.max(1, Math.min(100, Number(limit) || 50));
    const all = this.store
      .listAll()
      .map(formatAccountRow)
      .filter((a) => a && a.gamesPlayed > 0);

    all.sort((a, b) => {
      if (sort === 'score') {
        return b.totalScore - a.totalScore || b.wins - a.wins || a.displayName.localeCompare(b.displayName);
      }
      if (sort === 'accuracy') {
        return b.accuracyPct - a.accuracyPct || b.correctAnswers - a.correctAnswers || b.wins - a.wins;
      }
      if (sort === 'cups') {
        return b.nightCups - a.nightCups || b.wins - a.wins || b.totalScore - a.totalScore;
      }
      return b.wins - a.wins || b.totalScore - a.totalScore || b.accuracyPct - a.accuracyPct;
    });

    return all.slice(0, maxRows).map((entry, idx) => ({
      rank: idx + 1,
      ...entry
    }));
  }
}

let singleton = null;

export function getAccountService() {
  if (singleton) return singleton;
  const useMemory = process.env.LEAGUES_STORAGE === 'memory';
  if (useMemory || !DatabaseSync) {
    singleton = new AccountService(new MemoryAccountStore());
  } else {
    singleton = new AccountService(new SqliteAccountStore(DEFAULT_DB_PATH));
  }
  return singleton;
}
