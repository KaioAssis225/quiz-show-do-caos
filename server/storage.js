import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BALANCE = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data/balance.json'), 'utf8')
);
const LEAGUES_CFG = BALANCE.leagues || {
  enabled: true,
  maxLeagueSize: 20,
  promoteCount: 5,
  relegateCount: 5,
  tiers: ['bronze', 'silver', 'gold', 'platinum', 'diamond'],
  pointsPerMatch: 100,
  pointsPerRematch: 50,
  pointsPerBossDefeated: 25
};

let DatabaseSync = null;
try {
  ({ DatabaseSync } = await import('node:sqlite'));
} catch {
  DatabaseSync = null;
}

const DEFAULT_DB_PATH = path.join(__dirname, 'storage/leagues.sqlite');
const HASH_RE = /^[0-9a-f]{16,64}$/i;

export function isLeaguesEnabled() {
  if (LEAGUES_CFG.enabled === false) return false;
  const flag = String(process.env.LEAGUES_ENABLED || '').trim().toLowerCase();
  return flag !== '0' && flag !== 'off' && flag !== 'false';
}

export function normalizeHostHash(hashOrUuid) {
  if (typeof hashOrUuid !== 'string') return null;
  const trimmed = hashOrUuid.trim();
  if (HASH_RE.test(trimmed)) return trimmed.toLowerCase();
  return null;
}

/**
 * Retorna identificador de semana ISO em UTC (ex: '2026-W49'), virando na segunda-feira 00:00 UTC.
 */
export function getSeasonWeek(dateInput = new Date()) {
  const src = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const d = new Date(Date.UTC(src.getUTCFullYear(), src.getUTCMonth(), src.getUTCDate()));
  const dayNum = d.getUTCDay() || 7; // Segunda=1 .. Domingo=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // Quinta-feira da semana ISO
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getSeasonWeekStartDate(weekStr) {
  const m = /^(\d{4})-W(\d{2})$/.exec(String(weekStr || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const week = Number(m[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4.getTime() - (jan4Day - 1) * 86400000);
  return new Date(week1Monday.getTime() + (week - 1) * 7 * 86400000);
}

export function getPreviousSeasonWeek(weekStr = getSeasonWeek()) {
  const monday = getSeasonWeekStartDate(weekStr);
  if (!monday) return null;
  const prev = new Date(monday.getTime() - 7 * 86400000);
  return getSeasonWeek(prev);
}

function stepTier(tier, delta) {
  const tiers = LEAGUES_CFG.tiers || ['bronze', 'silver', 'gold', 'platinum', 'diamond'];
  const idx = tiers.indexOf(tier);
  const baseIdx = idx === -1 ? 0 : idx;
  const nextIdx = Math.min(tiers.length - 1, Math.max(0, baseIdx + delta));
  return tiers[nextIdx];
}

function sanitizeJsonState(raw) {
  const base = raw && typeof raw === 'object' ? raw : {};
  return {
    hosts: base.hosts && typeof base.hosts === 'object' ? base.hosts : {},
    tableSeasons: base.tableSeasons && typeof base.tableSeasons === 'object' ? base.tableSeasons : {},
    leagues: Array.isArray(base.leagues) ? base.leagues : []
  };
}

class SqliteBackend {
  constructor(dbPath) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS hosts (
        host_device_hash TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        current_tier TEXT NOT NULL DEFAULT 'bronze'
      );
      CREATE TABLE IF NOT EXISTS table_seasons (
        host_device_hash TEXT NOT NULL,
        season_week TEXT NOT NULL,
        points INTEGER NOT NULL DEFAULT 0,
        matches INTEGER NOT NULL DEFAULT 0,
        rematches INTEGER NOT NULL DEFAULT 0,
        bosses_defeated INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (host_device_hash, season_week)
      );
      CREATE TABLE IF NOT EXISTS leagues (
        id TEXT PRIMARY KEY,
        season_week TEXT NOT NULL,
        tier TEXT NOT NULL,
        members_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_leagues_week ON leagues (season_week, tier);
      CREATE INDEX IF NOT EXISTS idx_seasons_week ON table_seasons (season_week);
    `);
  }

  getHost(hash) {
    return this.db
      .prepare('SELECT host_device_hash, created_at, current_tier FROM hosts WHERE host_device_hash = ?')
      .get(hash) || null;
  }

  upsertHost(hash, tier = 'bronze', nowIso = new Date().toISOString()) {
    const existing = this.getHost(hash);
    if (!existing) {
      this.db
        .prepare('INSERT INTO hosts (host_device_hash, created_at, current_tier) VALUES (?, ?, ?)')
        .run(hash, nowIso, tier);
      return { host_device_hash: hash, created_at: nowIso, current_tier: tier };
    }
    return existing;
  }

  setHostTier(hash, tier) {
    this.db
      .prepare('UPDATE hosts SET current_tier = ? WHERE host_device_hash = ?')
      .run(tier, hash);
  }

  getSeasonRow(hash, week) {
    return this.db
      .prepare(
        'SELECT host_device_hash, season_week, points, matches, rematches, bosses_defeated, updated_at FROM table_seasons WHERE host_device_hash = ? AND season_week = ?'
      )
      .get(hash, week) || null;
  }

  getActiveSeasonRows(week) {
    return this.db
      .prepare(
        'SELECT host_device_hash, season_week, points, matches, rematches, bosses_defeated, updated_at FROM table_seasons WHERE season_week = ? AND matches > 0'
      )
      .all(week);
  }

  upsertSeasonRow(hash, week, deltaPoints, deltaMatches, deltaRematches, deltaBosses, nowIso) {
    const existing = this.getSeasonRow(hash, week);
    if (!existing) {
      this.db
        .prepare(
          'INSERT INTO table_seasons (host_device_hash, season_week, points, matches, rematches, bosses_defeated, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(hash, week, deltaPoints, deltaMatches, deltaRematches, deltaBosses, nowIso);
    } else {
      this.db
        .prepare(
          'UPDATE table_seasons SET points = points + ?, matches = matches + ?, rematches = rematches + ?, bosses_defeated = bosses_defeated + ?, updated_at = ? WHERE host_device_hash = ? AND season_week = ?'
        )
        .run(deltaPoints, deltaMatches, deltaRematches, deltaBosses, nowIso, hash, week);
    }
    return this.getSeasonRow(hash, week);
  }

  getLeaguesByWeek(week, tier = null) {
    const rows = tier
      ? this.db
          .prepare('SELECT id, season_week, tier, members_json, created_at FROM leagues WHERE season_week = ? AND tier = ?')
          .all(week, tier)
      : this.db
          .prepare('SELECT id, season_week, tier, members_json, created_at FROM leagues WHERE season_week = ?')
          .all(week);
    return rows.map(r => ({
      id: r.id,
      season_week: r.season_week,
      tier: r.tier,
      members: JSON.parse(r.members_json),
      created_at: r.created_at
    }));
  }

  insertLeague(league) {
    this.db
      .prepare('INSERT INTO leagues (id, season_week, tier, members_json, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(league.id, league.season_week, league.tier, JSON.stringify(league.members), league.created_at);
  }

  updateLeagueMembers(id, members) {
    this.db
      .prepare('UPDATE leagues SET members_json = ? WHERE id = ?')
      .run(JSON.stringify(members), id);
  }

  close() {
    try {
      this.db.close();
    } catch {
      // ignore
    }
  }
}

class JsonBackend {
  constructor(jsonPath, inMemory = false) {
    this.jsonPath = jsonPath;
    this.inMemory = inMemory;
    this.state = { hosts: {}, tableSeasons: {}, leagues: [] };
    if (!this.inMemory && this.jsonPath && fs.existsSync(this.jsonPath)) {
      try {
        this.state = sanitizeJsonState(JSON.parse(fs.readFileSync(this.jsonPath, 'utf8')));
      } catch {
        this.state = { hosts: {}, tableSeasons: {}, leagues: [] };
      }
    }
  }

  flush() {
    if (this.inMemory || !this.jsonPath) return;
    fs.mkdirSync(path.dirname(this.jsonPath), { recursive: true });
    const tmp = `${this.jsonPath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.state), 'utf8');
    fs.renameSync(tmp, this.jsonPath);
  }

  getHost(hash) {
    return this.state.hosts[hash] || null;
  }

  upsertHost(hash, tier = 'bronze', nowIso = new Date().toISOString()) {
    if (!this.state.hosts[hash]) {
      this.state.hosts[hash] = { host_device_hash: hash, created_at: nowIso, current_tier: tier };
      this.flush();
    }
    return this.state.hosts[hash];
  }

  setHostTier(hash, tier) {
    if (this.state.hosts[hash]) {
      this.state.hosts[hash].current_tier = tier;
      this.flush();
    }
  }

  _seasonKey(hash, week) {
    return `${week}::${hash}`;
  }

  getSeasonRow(hash, week) {
    return this.state.tableSeasons[this._seasonKey(hash, week)] || null;
  }

  getActiveSeasonRows(week) {
    return Object.values(this.state.tableSeasons).filter(
      r => r.season_week === week && r.matches > 0
    );
  }

  upsertSeasonRow(hash, week, deltaPoints, deltaMatches, deltaRematches, deltaBosses, nowIso) {
    const key = this._seasonKey(hash, week);
    const cur = this.state.tableSeasons[key] || {
      host_device_hash: hash,
      season_week: week,
      points: 0,
      matches: 0,
      rematches: 0,
      bosses_defeated: 0,
      updated_at: nowIso
    };
    cur.points += deltaPoints;
    cur.matches += deltaMatches;
    cur.rematches += deltaRematches;
    cur.bosses_defeated += deltaBosses;
    cur.updated_at = nowIso;
    this.state.tableSeasons[key] = cur;
    this.flush();
    return cur;
  }

  getLeaguesByWeek(week, tier = null) {
    return this.state.leagues
      .filter(l => l.season_week === week && (!tier || l.tier === tier))
      .map(l => ({ ...l, members: [...l.members] }));
  }

  insertLeague(league) {
    this.state.leagues.push({
      id: league.id,
      season_week: league.season_week,
      tier: league.tier,
      members: [...league.members],
      created_at: league.created_at
    });
    this.flush();
  }

  updateLeagueMembers(id, members) {
    const found = this.state.leagues.find(l => l.id === id);
    if (found) {
      found.members = [...members];
      this.flush();
    }
  }

  close() {}
}

export function createLeagueStorage({ mode = null, dbPath = null, forceJson = false } = {}) {
  const envMode = mode ?? String(process.env.LEAGUES_STORAGE || '').trim().toLowerCase();
  const targetDbPath = dbPath ?? process.env.LEAGUES_DB_PATH ?? DEFAULT_DB_PATH;
  let backend;
  let driver = 'sqlite';

  if (forceJson || !DatabaseSync) {
    driver = 'json';
    const jsonFile = envMode === 'memory' ? null : `${targetDbPath}.json`;
    backend = new JsonBackend(jsonFile, envMode === 'memory');
  } else {
    try {
      const sqliteTarget = envMode === 'memory' ? ':memory:' : targetDbPath;
      backend = new SqliteBackend(sqliteTarget);
    } catch {
      driver = 'json';
      const jsonFile = envMode === 'memory' ? null : `${targetDbPath}.json`;
      backend = new JsonBackend(jsonFile, envMode === 'memory');
    }
  }

  const maxSize = LEAGUES_CFG.maxLeagueSize || 20;
  const promoteCount = LEAGUES_CFG.promoteCount || 5;
  const relegateCount = LEAGUES_CFG.relegateCount || 5;

  const ensureHostInWeekLeague = (hash, week, matchesThisWeek = 0, nowIso = new Date().toISOString()) => {
    const host = backend.upsertHost(hash, 'bronze', nowIso);
    const tier = host.current_tier || 'bronze';
    const weekLeagues = backend.getLeaguesByWeek(week);
    const alreadyIn = weekLeagues.find(l => l.members.includes(hash));
    if (alreadyIn) return alreadyIn;

    const candidates = weekLeagues.filter(l => l.tier === tier && l.members.length < maxSize);
    if (candidates.length > 0) {
      // Escolhe a liga no tier com engajamento médio mais próximo
      let bestLeague = candidates[0];
      let bestDiff = Infinity;
      for (const cand of candidates) {
        if (cand.members.length === 0) {
          bestLeague = cand;
          break;
        }
        const avgMatches =
          cand.members.reduce((sum, memberHash) => {
            const row = backend.getSeasonRow(memberHash, week);
            return sum + (row?.matches || 0);
          }, 0) / cand.members.length;
        const diff = Math.abs(avgMatches - matchesThisWeek);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestLeague = cand;
        }
      }
      const nextMembers = [...bestLeague.members, hash];
      backend.updateLeagueMembers(bestLeague.id, nextMembers);
      return { ...bestLeague, members: nextMembers };
    }

    const created = {
      id: `lg_${week}_${tier}_${crypto.randomBytes(4).toString('hex')}`,
      season_week: week,
      tier,
      members: [hash],
      created_at: nowIso
    };
    backend.insertLeague(created);
    return created;
  };

  const rolloverWeeklyLeagues = (
    targetWeek = getSeasonWeek(),
    prevWeek = getPreviousSeasonWeek(targetWeek)
  ) => {
    if (!targetWeek || !prevWeek) return { ok: false, leaguesCreated: 0 };
    const existingTarget = backend.getLeaguesByWeek(targetWeek);
    if (existingTarget.length > 0) {
      return { ok: true, skipped: true, targetWeek, leaguesCreated: existingTarget.length };
    }

    const nowIso = new Date().toISOString();
    const prevLeagues = backend.getLeaguesByWeek(prevWeek);
    const promoted = [];
    const relegated = [];

    // 1. Avalia ligas da semana anterior (top 5 sobem, bottom 5 descem, sem sobreposição)
    for (const lg of prevLeagues) {
      const scored = lg.members
        .map(memberHash => {
          const row = backend.getSeasonRow(memberHash, prevWeek);
          return {
            hash: memberHash,
            points: row?.points || 0,
            matches: row?.matches || 0
          };
        })
        .sort((a, b) => b.points - a.points || b.matches - a.matches || (a.hash < b.hash ? -1 : 1));

      const len = scored.length;
      if (len < 2) continue;

      const upLimit = len >= promoteCount + relegateCount ? promoteCount : Math.floor(len / 3);
      const downLimit = len >= promoteCount + relegateCount ? relegateCount : Math.floor(len / 3);

      for (let i = 0; i < upLimit; i += 1) {
        const nextTier = stepTier(lg.tier, +1);
        if (nextTier !== lg.tier) {
          backend.setHostTier(scored[i].hash, nextTier);
          promoted.push(scored[i].hash);
        }
      }
      for (let i = Math.max(upLimit, len - downLimit); i < len; i += 1) {
        const nextTier = stepTier(lg.tier, -1);
        if (nextTier !== lg.tier) {
          backend.setHostTier(scored[i].hash, nextTier);
          relegated.push(scored[i].hash);
        }
      }
    }

    // 2. Agrupa Hosts ativos na semana anterior em ligas de até 20 por faixa de engajamento (matches DESC)
    const activePrev = backend.getActiveSeasonRows(prevWeek);
    if (activePrev.length === 0) {
      return { ok: true, targetWeek, prevWeek, leaguesCreated: 0, promoted, relegated };
    }

    const byTier = new Map();
    for (const row of activePrev) {
      const host = backend.upsertHost(row.host_device_hash, 'bronze', nowIso);
      const tier = host.current_tier || 'bronze';
      if (!byTier.has(tier)) byTier.set(tier, []);
      byTier.get(tier).push({
        hash: row.host_device_hash,
        prevMatches: row.matches || 0,
        prevPoints: row.points || 0
      });
    }

    let leaguesCreated = 0;
    for (const [tier, entries] of byTier.entries()) {
      entries.sort(
        (a, b) =>
          b.prevMatches - a.prevMatches ||
          b.prevPoints - a.prevPoints ||
          (a.hash < b.hash ? -1 : 1)
      );
      for (let i = 0; i < entries.length; i += maxSize) {
        const chunk = entries.slice(i, i + maxSize).map(e => e.hash);
        backend.insertLeague({
          id: `lg_${targetWeek}_${tier}_${crypto.randomBytes(4).toString('hex')}`,
          season_week: targetWeek,
          tier,
          members: chunk,
          created_at: nowIso
        });
        leaguesCreated += 1;
      }
    }

    return { ok: true, targetWeek, prevWeek, leaguesCreated, promoted, relegated };
  };

  const recordMatchResult = ({
    hostDeviceHash,
    isRematch = false,
    bossesDefeated = 0,
    date = new Date()
  } = {}) => {
    if (!isLeaguesEnabled()) return null;
    const hash = normalizeHostHash(hostDeviceHash);
    if (!hash) return null;

    const week = getSeasonWeek(date);
    const nowIso = (date instanceof Date ? date : new Date(date)).toISOString();

    const basePts = LEAGUES_CFG.pointsPerMatch ?? 100;
    const rematchPts = isRematch ? LEAGUES_CFG.pointsPerRematch ?? 50 : 0;
    const bossPts = Math.max(0, Number(bossesDefeated) || 0) * (LEAGUES_CFG.pointsPerBossDefeated ?? 25);
    const deltaPoints = basePts + rematchPts + bossPts;

    backend.upsertHost(hash, 'bronze', nowIso);
    const seasonRow = backend.upsertSeasonRow(
      hash,
      week,
      deltaPoints,
      1,
      isRematch ? 1 : 0,
      Math.max(0, Number(bossesDefeated) || 0),
      nowIso
    );

    const league = ensureHostInWeekLeague(hash, week, seasonRow.matches, nowIso);
    return { week, points: seasonRow.points, matches: seasonRow.matches, tier: league.tier };
  };

  const getHostSeason = (hostDeviceHash, date = new Date()) => {
    if (!isLeaguesEnabled()) return null;
    const hash = normalizeHostHash(hostDeviceHash);
    if (!hash) return null;

    const week = getSeasonWeek(date);
    const host = backend.getHost(hash);
    if (!host) return null;

    const myRow = backend.getSeasonRow(hash, week);
    const weekLeagues = backend.getLeaguesByWeek(week);
    const myLeague = weekLeagues.find(l => l.members.includes(hash)) || null;

    if (!myRow && !myLeague) return null;

    if (!myLeague) {
      return {
        week,
        points: myRow?.points || 0,
        matches: myRow?.matches || 0,
        league: host.current_tier || 'bronze',
        rank: 1,
        totalInLeague: 1,
        promoteCutoff: 0,
        relegateCutoff: 0
      };
    }

    const standings = myLeague.members
      .map(memberHash => {
        const row = backend.getSeasonRow(memberHash, week);
        return {
          hash: memberHash,
          points: row?.points || 0,
          matches: row?.matches || 0
        };
      })
      .sort((a, b) => b.points - a.points || b.matches - a.matches || (a.hash < b.hash ? -1 : 1));

    const rankIdx = standings.findIndex(s => s.hash === hash);
    const len = standings.length;
    const upLimit = len >= promoteCount + relegateCount ? promoteCount : Math.floor(len / 3);
    const downLimit = len >= promoteCount + relegateCount ? relegateCount : Math.floor(len / 3);

    return {
      week,
      points: myRow?.points || 0,
      matches: myRow?.matches || 0,
      league: myLeague.tier,
      rank: rankIdx === -1 ? 1 : rankIdx + 1,
      totalInLeague: len,
      promoteCutoff: upLimit,
      relegateCutoff: downLimit
    };
  };

  return {
    driver,
    getSeasonWeek,
    getPreviousSeasonWeek,
    recordMatchResult,
    rolloverWeeklyLeagues,
    getHostSeason,
    _backend: backend,
    close: () => backend.close()
  };
}

let defaultStorage = null;
let defaultStorageKey = null;

export function getLeagueStorage() {
  const key = `${process.env.LEAGUES_STORAGE || ''}|${process.env.LEAGUES_DB_PATH || ''}`;
  if (!defaultStorage || defaultStorageKey !== key) {
    defaultStorage?.close?.();
    defaultStorage = createLeagueStorage();
    defaultStorageKey = key;
  }
  return defaultStorage;
}
