import { newShow, recordAttack, recordRound, teamTable, assignTeams, winningTeam, startFinal, settleFinal } from './Show.js';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CHARACTERS, CHARACTERS_BY_ID } from '../../shared/characters.mjs';
import { CardDeck } from './CardDeck.js';
import { CARD_HANDLERS, isSingleDebuffAlreadyActive } from './cards/handlers.js';
import { DifficultyDirector } from './DifficultyDirector.js';
import { QuestionBank, localizeCardData } from './QuestionBank.js';
import { AIQuestionService } from './AIQuestionService.js';
import { BotManager } from './BotManager.js';
import { MiniGameEngine } from './MiniGameEngine.js';
import { createRng, normalizeSeed, rngShuffle } from './rng.js';
import { getLeagueStorage } from '../storage.js';
import { getAccountService } from './AccountService.js';
import { track } from '../telemetry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BALANCE = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/balance.json'), 'utf-8')
);
const MAX_ROOM_PLAYERS = 8;
const NON_LATIN_LANGS = new Set(['ar', 'ja', 'ko', 'zh', 'ru']);
const EXCLUSIVE_MULTIPLIER_CARDS = new Set([
  'double_points',
  'hot_streak',
  'legend_triple_or_nothing'
]);

export const BOSS_MONSTERS = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/bosses.json'), 'utf-8')
);

export const CARD_TIERS = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/cardTiers.json'), 'utf-8')
);

const TIER_1_IDS = CARD_TIERS.filter(c => c.tier === 'tier_1_starter').map(c => c.id);
const LEGENDARY_CORE_IDS = CARD_TIERS.filter(c => c.unlock_package === 'legendary_core').map(c => c.id);
const LEGENDARY_CHAOS_IDS = CARD_TIERS.filter(c => c.unlock_package === 'legendary_chaos').map(c => c.id);

const VALID_DECK_MODES = new Set(['ladder', 'classic_18', 'chaos_total_63']);
const VALID_PACKAGE_IDS = new Set([
  'starter_core',
  'tactical_sabotage',
  'corporate_chaos',
  'full_chaos',
  'classic_core',
  'tactile_sabotage',
  'corporate_finance',
  'chaos_total',
  'legendary_core',
  'legendary_chaos'
]);
const PACKAGE_ALIASES = {
  starter_core: ['starter_core', 'classic_core'],
  classic_core: ['classic_core', 'starter_core'],
  tactical_sabotage: ['tactical_sabotage', 'tactile_sabotage'],
  tactile_sabotage: ['tactile_sabotage', 'tactical_sabotage'],
  corporate_chaos: ['corporate_chaos', 'corporate_finance'],
  corporate_finance: ['corporate_finance', 'corporate_chaos'],
  full_chaos: ['full_chaos', 'chaos_total', 'legendary_chaos'],
  chaos_total: ['chaos_total', 'full_chaos'],
  legendary_core: ['legendary_core'],
  legendary_chaos: ['legendary_chaos', 'full_chaos']
};

export function normalizeUnlockedPackages(packages) {
  const cleaned = [];
  const seen = new Set();
  for (const pkg of Array.isArray(packages) ? packages : []) {
    if (typeof pkg !== 'string') continue;
    const trimmed = pkg.trim();
    if (VALID_PACKAGE_IDS.has(trimmed) && !seen.has(trimmed)) {
      seen.add(trimmed);
      cleaned.push(trimmed);
    }
  }
  if (!seen.has('starter_core') && !seen.has('classic_core')) {
    cleaned.unshift('starter_core');
  }
  return cleaned;
}

export function normalizeAllowedDifficulties(input) {
  if (!Array.isArray(input)) return [1, 2, 3, 4, 5];
  const unique = new Set();
  for (const item of input) {
    const num = Number.parseInt(item, 10);
    if (Number.isInteger(num) && num >= 1 && num <= 5) {
      unique.add(num);
    }
  }
  if (unique.size === 0) return [1, 2, 3, 4, 5];
  return Array.from(unique).sort((a, b) => a - b);
}

function isTierPackageUnlocked(unlockPackage, settings) {
  if (settings?.partyModeUnlockAll) return true;
  const expanded = new Set(['classic_core', 'starter_core']);
  for (const pkg of normalizeUnlockedPackages(settings?.unlockedPackages)) {
    for (const alias of PACKAGE_ALIASES[pkg] || [pkg]) {
      expanded.add(alias);
    }
  }
  return expanded.has(unlockPackage);
}

export const PRESETS = BALANCE.presets;

export function computeNightAwards(seriesStats = {}, players = null, options = {}) {
  if (options?.audienceAwards === false) return [];

  let candidateIds = [];
  const playerScoreMap = new Map();
  if (players instanceof Map) {
    for (const [id, p] of players.entries()) {
      candidateIds.push(id);
      if (p && typeof p.score === 'number') playerScoreMap.set(id, p.score);
    }
  } else if (Array.isArray(players)) {
    for (const p of players) {
      const id = typeof p === 'string' ? p : p?.id;
      if (!id) continue;
      candidateIds.push(id);
      if (p && typeof p === 'object' && typeof p.score === 'number') {
        playerScoreMap.set(id, p.score);
      }
    }
  } else {
    candidateIds = Object.keys(seriesStats || {});
  }

  if (candidateIds.length === 0) return [];

  const uniqueInputIds = [...new Set(candidateIds)];
  const sortedIds = [...uniqueInputIds].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const awardSpecs = [
    { awardId: 'top_saboteur', field: 'sabotages' },
    { awardId: 'speed_king', field: 'speedWins' },
    { awardId: 'official_debtor', field: 'debtRounds' },
    { awardId: 'boss_survivor', field: 'bossKills' }
  ];

  const awards = [];
  for (const { awardId, field } of awardSpecs) {
    let bestId = null;
    let bestVal = 0;
    for (const id of sortedIds) {
      const val = Number(seriesStats?.[id]?.[field] || 0);
      if (val > bestVal) {
        bestVal = val;
        bestId = id;
      }
    }
    if (bestId && bestVal > 0) {
      awards.push({ awardId, playerId: bestId });
    }
  }

  const winnerId = options?.winnerId ?? null;
  let top3Set;
  if (options?.top3Ids) {
    top3Set = new Set(options.top3Ids);
  } else {
    const rankedIds = [...uniqueInputIds].sort((a, b) => {
      const scoreDiff = (playerScoreMap.get(b) ?? 0) - (playerScoreMap.get(a) ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      if (winnerId) {
        const aWin = a === winnerId ? 1 : 0;
        const bWin = b === winnerId ? 1 : 0;
        if (bWin !== aWin) return bWin - aWin;
      }
      return 0;
    });
    top3Set = new Set(rankedIds.slice(0, 3));
  }

  const nonTop3SortedIds = sortedIds.filter(id => !top3Set.has(id));
  const top3SortedIds = sortedIds.filter(id => top3Set.has(id));
  const awardedIds = new Set(awards.map(a => a.playerId));

  if (sortedIds.length >= 4 || nonTop3SortedIds.some(id => !awardedIds.has(id))) {
    const audienceSpecs = [
      { awardId: 'iron_shield', field: 'defenses', nonTop3Only: false },
      { awardId: 'card_shark', field: 'cardsPlayed', nonTop3Only: false },
      { awardId: 'crowd_favorite', field: 'totalCorrect', nonTop3Only: true }
    ];

    const sortGroupByStat = (ids, field) =>
      ids
        .filter(id => Number(seriesStats?.[id]?.[field] || 0) > 0)
        .sort((a, b) => {
          const diff = Number(seriesStats?.[b]?.[field] || 0) - Number(seriesStats?.[a]?.[field] || 0);
          if (diff !== 0) return diff;
          return a < b ? -1 : a > b ? 1 : 0;
        });

    const unawardedNonTop3BySpec = audienceSpecs.map(spec =>
      sortGroupByStat(
        nonTop3SortedIds.filter(id => !awardedIds.has(id)),
        spec.field
      )
    );

    const maxCover = (specIdx, usedSet) => {
      if (specIdx >= audienceSpecs.length) return 0;
      let best = maxCover(specIdx + 1, usedSet);
      const cands = unawardedNonTop3BySpec[specIdx].filter(id => !usedSet.has(id)).slice(0, 3);
      for (const id of cands) {
        usedSet.add(id);
        const total = 1 + maxCover(specIdx + 1, usedSet);
        if (total > best) best = total;
        usedSet.delete(id);
      }
      return best;
    };

    const usedNonTop3 = new Set();
    for (let i = 0; i < audienceSpecs.length; i++) {
      const spec = audienceSpecs[i];
      let pickedId = null;

      const candsGroup1 = unawardedNonTop3BySpec[i].filter(id => !usedNonTop3.has(id));
      if (candsGroup1.length > 0) {
        const targetCover = maxCover(i, usedNonTop3);
        for (const cand of candsGroup1) {
          usedNonTop3.add(cand);
          const withCand = 1 + maxCover(i + 1, usedNonTop3);
          usedNonTop3.delete(cand);
          if (withCand === targetCover) {
            pickedId = cand;
            usedNonTop3.add(cand);
            break;
          }
        }
      }

      if (!pickedId) {
        const candsGroup2 = sortGroupByStat(nonTop3SortedIds, spec.field);
        if (candsGroup2.length > 0) pickedId = candsGroup2[0];
      }

      if (!pickedId && !spec.nonTop3Only) {
        const candsGroup3 = sortGroupByStat(
          top3SortedIds.filter(id => !awardedIds.has(id)),
          spec.field
        );
        if (candsGroup3.length > 0) {
          pickedId = candsGroup3[0];
        } else {
          const candsGroup4 = sortGroupByStat(top3SortedIds, spec.field);
          if (candsGroup4.length > 0) pickedId = candsGroup4[0];
        }
      }

      if (pickedId) {
        awards.push({ awardId: spec.awardId, playerId: pickedId });
        awardedIds.add(pickedId);
      }
    }
  }

  return awards;
}

export function getActRoundThresholds(presetKey = 'standard') {
  const byPreset = BALANCE.actThresholds?.byPreset?.[presetKey];
  return {
    act2Round: byPreset?.act2Round ?? BALANCE.actThresholds.act2Round,
    act3Round: byPreset?.act3Round ?? BALANCE.actThresholds.act3Round
  };
}

export function stepRoundSegment(state, round) {
  const presetKey = state.preset || 'standard';
  const presetCfg = PRESETS[presetKey] || PRESETS.standard;
  const bossInterval = state.bossInterval ?? presetCfg.bossInterval ?? 0;
  const merchantInterval = state.merchantInterval ?? presetCfg.merchantInterval ?? 0;
  const duelInterval = state.duelInterval ?? presetCfg.duelInterval ?? 3;
  const deckMode = state.deckMode || 'ladder';
  const activePlayerCount = state.activePlayerCount ?? 2;

  let act = state.currentAct ?? 1;
  if (deckMode === 'ladder') {
    const actRounds = getActRoundThresholds(presetKey);
    if (act < 2 && round >= actRounds.act2Round) act = 2;
    if (act < 3 && round >= actRounds.act3Round) act = 3;
  }

  const pending = Array.isArray(state.pendingSegments) ? [...state.pendingSegments] : [];
  let nextLegendaryEventRound = state.nextLegendaryEventRound;
  let nextDuelMomentRound = state.nextDuelMomentRound;

  const isBoss =
    state.isBossRoundOverride !== undefined
      ? Boolean(state.isBossRoundOverride)
      : bossInterval > 0 && round % bossInterval === 0;

  const legendaryAllowed = presetKey !== 'fast' && (deckMode !== 'ladder' || act >= 2);
  const duelAllowed = activePlayerCount >= 2;

  // Prioridade estrita: boss > legendary > duel > merchant
  const wants = [];
  if (
    legendaryAllowed &&
    ((nextLegendaryEventRound !== null && round >= nextLegendaryEventRound) ||
      pending.includes('legendary'))
  ) {
    wants.push('legendary');
  }
  if (
    duelAllowed &&
    ((nextDuelMomentRound !== null && round >= nextDuelMomentRound) ||
      pending.includes('duel'))
  ) {
    wants.push('duel');
  }
  if (
    (merchantInterval > 0 && round % merchantInterval === 0) ||
    pending.includes('merchant')
  ) {
    wants.push('merchant');
  }

  const addUniquePending = (list, seg) => {
    if (!list.includes(seg)) list.push(seg);
  };

  let kind = 'normal';
  let postRevealSegment = 'none';
  const nextPending = [...pending];

  if (isBoss) {
    kind = 'boss';
    postRevealSegment = 'none';
    for (const seg of wants) {
      addUniquePending(nextPending, seg);
    }
  } else if (wants.length > 0) {
    const winner = wants[0];
    kind = winner;
    postRevealSegment = winner;
    const idx = nextPending.indexOf(winner);
    if (idx !== -1) nextPending.splice(idx, 1);
    for (const loser of wants.slice(1)) {
      addUniquePending(nextPending, loser);
    }
    if (winner === 'legendary') {
      nextLegendaryEventRound = round + (presetKey === 'marathon' ? 5 : 4);
    } else if (winner === 'duel') {
      nextDuelMomentRound = round + duelInterval;
    }
  }

  return {
    kind,
    postRevealSegment,
    nextState: {
      ...state,
      currentAct: act,
      pendingSegments: nextPending,
      nextLegendaryEventRound,
      nextDuelMomentRound,
      isBossRoundOverride: undefined
    }
  };
}

export function nextSegments(round = 0, config = {}, horizon = 3) {
  const cfg = typeof config === 'string' ? { preset: config } : { ...(config || {}) };
  if (!cfg.preset) {
    if (cfg.bossInterval === 4 || cfg.duelInitial === 3) cfg.preset = 'fast';
    else if (cfg.bossInterval === 6 || cfg.duelInterval === 4) cfg.preset = 'marathon';
    else cfg.preset = 'standard';
  }
  const presetCfg = PRESETS[cfg.preset] || PRESETS.standard;
  let simState = {
    preset: cfg.preset,
    bossInterval: cfg.bossInterval ?? presetCfg.bossInterval,
    merchantInterval: cfg.merchantInterval ?? presetCfg.merchantInterval,
    duelInterval: cfg.duelInterval ?? presetCfg.duelInterval,
    deckMode: cfg.deckMode ?? 'ladder',
    currentAct: cfg.currentAct ?? 1,
    nextLegendaryEventRound:
      cfg.nextLegendaryEventRound !== undefined
        ? cfg.nextLegendaryEventRound
        : cfg.preset === 'fast'
          ? null
          : cfg.preset === 'marathon'
            ? 5
            : 4,
    nextDuelMomentRound:
      cfg.nextDuelMomentRound !== undefined
        ? cfg.nextDuelMomentRound
        : cfg.duelInitial ?? presetCfg.duelInitial ?? 2,
    pendingSegments: Array.isArray(cfg.pendingSegments) ? [...cfg.pendingSegments] : [],
    activePlayerCount: cfg.activePlayerCount ?? 2
  };

  const result = [];
  for (let step = 1; step <= horizon; step++) {
    const targetRound = round + step;
    const out = stepRoundSegment(simState, targetRound);
    result.push({ round: targetRound, kind: out.kind });
    simState = out.nextState;
  }
  return result;
}

export class GameRoom {
  constructor(code, hostSocketId, io, options = {}) {
    this.code = code;
    this.roomId = crypto.randomUUID();
    this.createdAt = Date.now();
    this.hostDeviceHash = null;
    this.hostSocketId = hostSocketId;
    this.hostToken = crypto.randomBytes(12).toString('hex');
    this.hostDisconnectedAt = null;
    this.lastActivityAt = Date.now();
    this.destroyed = false;
    this.io = io;

    this.phase = 'LOBBY'; // LOBBY, VETO, PREPARATION, QUESTION_READING, QUESTION, REVEAL, MERCHANT, MINIGAME_*, GAME_OVER
    this.round = 0;
    this.matchIndex = 0;
    this.completedMatches = 0;
    this.matchStartAt = null;
    this.gameOverAt = null;
    this.humansAtMatchStart = 0;

    this.settings = {
      ...PRESETS.standard,
      history: false, teams: false, grandFinal: false, reactions: true, intensity: 'normal',
      showName: '',
      streamer: false,
      pack: 'all',
      preset: 'standard',
      language: 'pt',
      geminiApiKey: '',
      deckMode: 'ladder',
      partyModeUnlockAll: false,
      unlockedPackages: ['starter_core'],
      nightCup: true,
      audienceAwards: true,
      rematchSkipVeto: false,
      focusFireCap: BALANCE.focusFireCap.default,
      underdogAssist: BALANCE.underdog?.defaultEnabled !== false,
      vetoPoolSize: BALANCE.veto?.defaultPoolSize ?? 8,
      allowedDifficulties: [1, 2, 3, 4, 5],
      ...(options?.seed !== undefined && options?.seed !== null && options?.seed !== ''
        ? { seed: options.seed }
        : {})
    };

    this.matchSeed = normalizeSeed(this.settings.seed);
    this.rng = createRng(this.matchSeed);
    this._feedSeq = 0;

    this.players = new Map(); // playerId -> playerObj
    this.tokenToPlayerId = new Map(); // reconnectToken -> playerId

    this.deck = new CardDeck({ allowedIds: TIER_1_IDS, allowedLegendaryIds: [], rng: this.rng });
    this.questionBank = new QuestionBank(this.rng);
    this.difficultyDirector = new DifficultyDirector({
      preset: this.settings.preset || 'standard',
      rng: this.rng
    });
    this.botManager = new BotManager(this);
    this.miniGame = new MiniGameEngine(this);

    this.vetoVotes = new Map(); // playerId -> [theme1, theme2]
    this.vetoThemes = [];
    this.bannedThemes = [];
    this.lastThemes = [];

    this.currentTheme = null;
    this.currentQuestion = null;
    this.questionFetchSeq = 0;
    this.isBossRound = false;
    this.currentBoss = null;
    this._chaosJokerSwappedRound = 0;
    this.usedBossIds = [];
    this.questionHistory = [];
    this.recentRoundAccuracies = [];
    this._matchWasRematch = false;

    this.roundEffects = this.createEmptyRoundEffects();
    this.battleFeed = [];
    this.answers = new Map(); // playerId -> { optionIndex, elapsedMs }
    this.lastReveal = null;

    this.merchantStock = [];
    this.inflationPending = false;
    this.merchantInflation = 1;
    this.merchantAutoClosing = false;

    this.nextLegendaryEventRound = null;
    this.lastLegendaryEvent = null;
    this.nextDuelMomentRound = null;
    this.lastDuelMomentType = null;
    this.lastDuelMoment = null;

    this.readySet = new Set();
    this.paused = false;
    this.pausedRemainingMs = 0;
    this.pausedAt = null;
    this.pausedTttRemainingMs = 0;
    this._activeTimerCallback = null;
    this.revealContinuation = null;
    this.pendingSegments = [];
    this.roundResolvedForSegment = 0;

    this.currentAct = 1;
    this.actUnlocked = null;
    this.maxActReached = 1;
    this.bossesDefeatedCount = 0;
    this._lastHandProgressionRound = 0;

    this.roundCardsPlayed = 0;
    this.prepStartAt = null;
    this.readingStartAt = null;
    this.prepEndedByReady = false;
    this.roundPhaseDurationsMs = { preparation: 0, reading: 0, question: 0, reveal: 0 };

    this.series = {
      id: crypto.randomUUID(),
      enabled: this.settings.nightCup !== false,
      bestOf: 3,
      matchIndex: 0,
      wins: {},
      finished: false,
      champion: null
    };
    this.seriesStats = {};
    this.nightAwards = [];

    this.phaseEndTime = null;
    this.phaseTimer = null;
    this.questionStartTime = null;
    this.winner = null;
    this.show = newShow();
    this.challenges = new Map();
  }

  createEmptyRoundEffects() {
    return {
      suddenDeath: false,
      bossLanguage: null,
      studioBlackout: false,
      studioBlackoutUntilMs: 0,
      moneyRain: false,
      musicalChairs: false,
      mirrorRoom: false,
      mirrorRoomUntilMs: 0,
      timeBomb: false,
      privateShowOwnerId: null,
      directorRemoteUsed: false,
      activeChaosCardIds: [],
      incomingSingleCount: {},
      byPlayer: {}
    };
  }

  getPlayerEffects(playerId) {
    if (!this.roundEffects.byPlayer[playerId]) {
      this.roundEffects.byPlayer[playerId] = {
        // Defenses
        shields: 0,
        mirrors: 0,
        divineArmor: false,
        diplomaticImmunity: false,
        lightningRod: 0,
        shadyLawyer: false,
        vipBunker: false,
        decoyArmed: false,
        handLock: false,
        cleanWipePending: false,
        cleanWipeUsed: false,
        bossLanguageCleansed: false,

        // Buffs
        doublePoints: false,
        hotStreak: false,
        tripleOrNothing: false,
        errorInsurance: false,
        quickBonus: 0,
        highRoller: false,
        extraTime: false,
        timeFreeze: false,
        oracle5050: false,
        xrayScan: false,
        supremeOracle: false,
        nerdPeek: false,
        secondChance: false,
        secondChanceUsed: false,
        secondChanceWrongIndex: null,
        hostWhisper: false,
        hostWhisperHint: null,
        riggedJudge: false,
        directorBonus: 0,

        // Sabotages
        ink: false,
        inkCleared: false,
        ice: false,
        iceHits: 0,
        lastIceHitAt: 0,
        iceCleared: false,
        pigeon: false,
        pigeonHits: 0,
        lastPigeonHitAt: 0,
        pigeonCleared: false,
        fakePopups: false,
        popupsClosed: 0,
        lastPopupCloseAt: 0,
        popupsCleared: false,
        shaky: false,
        shakyOrder: null,
        eliminatedOptions: [],
        halfTime: false,
        babelLang: null,
        babelFallback: false,
        runaway: false,
        runawayUntilMs: 0,
        cracked: false,
        tinyText: false,
        tvStatic: false,
        flashlight: false,
        flashlightUntilMs: 0,
        slowMotion: false,
        slowChargeIndex: null,
        slowChargeStartedAt: 0,
        butterFingers: false,
        butterSlipped: false,
        fakeHint: false,
        fakeHintIndex: null,
        chaosSiren: false,
        mirrorRoomUntilMs: 0,
        mirrorRoomDegraded: false,
        mirrorRoomOrder: null,
        pointTax: false,
        pointThieves: [],
        royalLeeches: [],

        // Telemetry & mood
        lastNormalCardPlayed: null,
        defended: false,
        lostPointsToSabotage: false,
        attackedBy: []
      };
    }
    return this.roundEffects.byPlayer[playerId];
  }

  touch() {
    this.lastActivityAt = Date.now();
  }

  destroy(reason = 'manual') {
    if (this.destroyed) return;
    this.destroyed = true;
    this.questionFetchSeq += 1;
    this.clearPhaseTimer();
    this.botManager.clearTimers();
    this.miniGame.reset();
    if (!this.demo) track('room_closed', {
      room_id: this.roomId,
      reason: reason || 'manual',
      matches_played: this.completedMatches,
      series_completed: Boolean(this.series?.finished),
      lifetime_s: Math.max(0, Math.round((Date.now() - this.createdAt) / 1000))
    });
  }

  clearPhaseTimer() {
    if (this.phaseTimer) {
      clearTimeout(this.phaseTimer);
      this.phaseTimer = null;
    }
  }

  setPhaseTimer(seconds, callback, { preserveReady = false } = {}) {
    this.clearPhaseTimer();
    if (!preserveReady) {
      this.readySet.clear();
    }
    this._activeTimerCallback = callback || null;
    this.paused = false;
    this.pausedRemainingMs = 0;
    this.pausedAt = null;
    if (this.destroyed) return;
    const ms = Math.max(0, seconds * 1000);
    this.phaseEndTime = Date.now() + ms;
    this.phaseTimer = setTimeout(() => {
      if (!this.destroyed && typeof callback === 'function') callback();
    }, ms);
  }

  pause() {
    if (this.destroyed) return { error: 'Sala encerrada.' };
    if (this.paused) return { error: 'A partida já está pausada.' };
    if (this.phase === 'LOBBY' || this.phase === 'GAME_OVER') {
      return { error: 'Não é possível pausar nesta fase.' };
    }
    const hasPhaseTimer = Boolean(
      this.phaseTimer && this.phaseEndTime && typeof this._activeTimerCallback === 'function'
    );
    const isTttWithTurnTimer = Boolean(
      this.phase === 'MINIGAME_PLAY' &&
      this.miniGame.active?.type === 'tic_tac_toe' &&
      this.miniGame.active.turnEndTime
    );
    if (!hasPhaseTimer && !isTttWithTurnTimer) {
      return { error: 'Nenhum cronômetro ativo para pausar.' };
    }

    const now = Date.now();
    this.pausedAt = now;
    if (hasPhaseTimer) {
      this.pausedRemainingMs = Math.max(200, this.phaseEndTime - now);
      this.clearPhaseTimer();
    } else {
      this.pausedRemainingMs = 0;
    }
    this.botManager.pauseTimers(now);

    if (isTttWithTurnTimer) {
      this.pausedTttRemainingMs = Math.max(200, this.miniGame.active.turnEndTime - now);
      this.miniGame.clearTimers();
      this.miniGame.active.turnEndTime = null;
    } else {
      this.pausedTttRemainingMs = 0;
    }

    this.paused = true;
    this.phaseEndTime = null;
    this.broadcastState();
    return {
      ok: true,
      paused: true,
      pausedRemainingMs: this.pausedRemainingMs || this.pausedTttRemainingMs
    };
  }

  resume() {
    if (this.destroyed) return { error: 'Sala encerrada.' };
    if (!this.paused) return { error: 'A partida não está pausada.' };

    const now = Date.now();
    const pausedDurationMs = this.pausedAt ? Math.max(0, now - this.pausedAt) : 0;
    const remainingMs = this.pausedRemainingMs > 0 ? Math.max(200, this.pausedRemainingMs) : 0;
    const savedCallback = this._activeTimerCallback;
    const turnRemainingMs = this.pausedTttRemainingMs;

    if (this.prepStartAt) this.prepStartAt += pausedDurationMs;
    if (this.show.revealAt) this.show.revealAt += pausedDurationMs;
    if (this.readingStartAt) this.readingStartAt += pausedDurationMs;
    if (this.questionStartTime) {
      this.questionStartTime += pausedDurationMs;
      for (const fx of Object.values(this.roundEffects.byPlayer || {})) {
        if (fx.slowChargeStartedAt > 0) fx.slowChargeStartedAt += pausedDurationMs;
      }
    }
    if (this.phase === 'MINIGAME_PLAY' && this.miniGame.active?.startedAt) {
      this.miniGame.active.startedAt += pausedDurationMs;
    }

    this.paused = false;
    this.pausedRemainingMs = 0;
    this.pausedAt = null;
    this.pausedTttRemainingMs = 0;
    if (remainingMs > 0 && typeof savedCallback === 'function') {
      this.setPhaseTimer(remainingMs / 1000, savedCallback, { preserveReady: true });
    }

    // Reavalia encerramentos que foram adiados durante a pausa (ex.: desconexões)
    if (this.phase === 'VETO') {
      this.checkVetoComplete();
    } else if (this.phase === 'QUESTION') {
      this.finishQuestionIfEveryoneAnswered();
    } else if (this.phase === 'PREPARATION' || this.phase === 'MERCHANT') {
      this.checkAllHumansReady();
    } else if (this.phase === 'MINIGAME_BET') {
      this.miniGame.checkDuelBetAutoAdvance();
    }

    if (turnRemainingMs > 0 && this.phase === 'MINIGAME_PLAY') {
      this.miniGame.startTttTurnTimer(turnRemainingMs);
    }
    this.botManager.resumeTimers();

    this.broadcastState();
    return { ok: true, paused: false };
  }

  checkAllHumansReady() {
    if (this.destroyed || this.paused) return false;
    if (this.phase !== 'PREPARATION' && this.phase !== 'MERCHANT') return false;
    const activeHumans = Array.from(this.players.values()).filter(p => !p.isBot && p.connected);
    if (activeHumans.length === 0) return false;
    if (!activeHumans.every(p => this.readySet.has(p.id))) return false;

    if (this.phase === 'PREPARATION') {
      this.prepEndedByReady = true;
    }
    this.clearPhaseTimer();
    const cb = this._activeTimerCallback;
    this._activeTimerCallback = null;
    if (typeof cb === 'function') cb();
    return true;
  }

  markReady(playerId) {
    if (this.paused) return { error: 'paused' };
    if (this.phase !== 'PREPARATION' && this.phase !== 'MERCHANT') {
      return { error: 'Botão Pronto disponível apenas na Preparação ou no Mercador.' };
    }
    const player = this.players.get(playerId);
    if (!player || player.isBot || !player.connected) {
      return { error: 'Apenas jogadores humanos conectados podem marcar pronto.' };
    }

    if (this.phase === 'PREPARATION' && !this.readySet.has(playerId)) {
      this.show.stats.readyMs += Math.max(0, Date.now() - this.prepStartAt);
      this.show.stats.readyCount++;
    }
    this.readySet.add(playerId);
    const activeHumans = Array.from(this.players.values()).filter(p => !p.isBot && p.connected);
    const readyCount = activeHumans.filter(p => this.readySet.has(p.id)).length;
    const readyTotal = activeHumans.length;

    if (!this.checkAllHumansReady()) {
      this.broadcastState();
    }
    return { ok: true, readyCount, readyTotal };
  }

  configureDeckForMatch() {
    const mode = this.settings.deckMode || 'ladder';
    if (mode === 'chaos_total_63') {
      this.deck.buildAndShuffle(null, null);
    } else if (mode === 'classic_18') {
      this.deck.buildAndShuffle(TIER_1_IDS, LEGENDARY_CORE_IDS);
    } else {
      // ladder começa no Ato 1 apenas com tier_1_starter e sem Eventos Lendários
      this.deck.buildAndShuffle(TIER_1_IDS, []);
    }
  }

  updateSettings(newSettings = {}) {
    if (this.phase !== 'LOBBY') return;
    if (typeof newSettings.showName === 'string') {
      this.settings.showName = Array.from(newSettings.showName.replace(/[\u0000-\u001f\u007f]/g, '').trim()).slice(0, 32).join('');
    }
    if (typeof newSettings.streamer === 'boolean') this.settings.streamer = newSettings.streamer;
    if (typeof newSettings.pack === 'string') this.settings.pack = this.questionBank.setPack(newSettings.pack);
    if (newSettings.preset && PRESETS[newSettings.preset]) {
      this.settings = {
        ...this.settings,
        ...PRESETS[newSettings.preset],
        preset: newSettings.preset
      };
      this.difficultyDirector.reset(newSettings.preset);
    }
    const clamp = (val, min, max, fallback) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, Math.round(n)));
    };
    if (newSettings.targetScore !== undefined) this.settings.targetScore = clamp(newSettings.targetScore, 500, 5000, this.settings.targetScore);
    if (newSettings.questionTime !== undefined) this.settings.questionTime = clamp(newSettings.questionTime, 10, 40, this.settings.questionTime);
    if (newSettings.prepTime !== undefined) this.settings.prepTime = clamp(newSettings.prepTime, BALANCE.prepTime.min, BALANCE.prepTime.max, this.settings.prepTime);
    if (newSettings.merchantInterval !== undefined) this.settings.merchantInterval = clamp(newSettings.merchantInterval, 0, 10, this.settings.merchantInterval);
    if (newSettings.bossInterval !== undefined) this.settings.bossInterval = clamp(newSettings.bossInterval, 0, 10, this.settings.bossInterval);
    if (newSettings.language !== undefined) this.settings.language = this.questionBank.normalizeLanguage(newSettings.language);
    if (newSettings.geminiApiKey !== undefined) this.settings.geminiApiKey = String(newSettings.geminiApiKey).trim();
    if (newSettings.deckMode !== undefined && VALID_DECK_MODES.has(newSettings.deckMode)) {
      this.settings.deckMode = newSettings.deckMode;
    }
    if (newSettings.partyModeUnlockAll !== undefined) {
      this.settings.partyModeUnlockAll = Boolean(newSettings.partyModeUnlockAll);
    }
    if (newSettings.unlockedPackages !== undefined) {
      this.settings.unlockedPackages = normalizeUnlockedPackages(newSettings.unlockedPackages);
    }
    if (newSettings.nightCup !== undefined) {
      this.settings.nightCup = Boolean(newSettings.nightCup);
      this.series.enabled = this.settings.nightCup;
    }
    if (newSettings.audienceAwards !== undefined) {
      this.settings.audienceAwards = Boolean(newSettings.audienceAwards);
    }
    if (newSettings.rematchSkipVeto !== undefined) {
      this.settings.rematchSkipVeto = Boolean(newSettings.rematchSkipVeto);
    }
    if (newSettings.focusFireCap !== undefined) {
      this.settings.focusFireCap = clamp(
        newSettings.focusFireCap,
        BALANCE.focusFireCap.min,
        BALANCE.focusFireCap.max,
        this.settings.focusFireCap
      );
    }
    if (newSettings.underdogAssist !== undefined) {
      this.settings.underdogAssist = Boolean(newSettings.underdogAssist);
    }
    if (newSettings.vetoPoolSize !== undefined) {
      this.settings.vetoPoolSize = clamp(
        newSettings.vetoPoolSize,
        BALANCE.veto?.minPoolSize ?? 0,
        BALANCE.veto?.maxPoolSize ?? 20,
        this.settings.vetoPoolSize
      );
    }
    if (newSettings.allowedDifficulties !== undefined) {
      this.settings.allowedDifficulties = normalizeAllowedDifficulties(
        newSettings.allowedDifficulties
      );
    }
    if (newSettings.seed !== undefined) {
      if (newSettings.seed === null || newSettings.seed === '') {
        delete this.settings.seed;
      } else {
        this.settings.seed = newSettings.seed;
      }
      this.matchSeed = normalizeSeed(this.settings.seed);
      this.rng = createRng(this.matchSeed);
      this.deck.setRng(this.rng);
      this.questionBank.setRng(this.rng);
      this.difficultyDirector.setRng(this.rng);
    }
    if (typeof newSettings.history === 'boolean') this.settings.history = newSettings.history;
    if (typeof newSettings.teams === 'boolean') this.settings.teams = newSettings.teams;
    if (typeof newSettings.reactions === 'boolean') this.settings.reactions = newSettings.reactions;
    if (typeof newSettings.grandFinal === 'boolean') this.settings.grandFinal = newSettings.grandFinal;
    if (this.settings.teams) this.settings.grandFinal = false;
    if (['low', 'normal', 'high'].includes(newSettings.intensity)) {
      this.settings.intensity = newSettings.intensity;
      this.settings.focusFireCap = { low: 1, normal: 2, high: 4 }[newSettings.intensity];
    }
    this.configureDeckForMatch();
    this.broadcastState();
  }

  getRoomLanguage() {
    return this.questionBank.normalizeLanguage(this.settings.language);
  }

  addPlayer({ socketId, name, avatar, emoji, color, token = null, accountId = null }) {
    if (token) {
      const existingId = this.tokenToPlayerId.get(token);
      const existing = this.players.get(existingId);
      if (!existing) return { error: 'A sessão expirou. Entre na sala novamente.', errorKey: 'lobby.sessionExpired' };

      const oldSocketId = existing.socketId;
      existing.socketId = socketId;
      existing.connected = true;
      if (accountId && !existing.accountId) {
        existing.accountId = accountId;
      }
      if (oldSocketId && oldSocketId !== socketId && oldSocketId !== this.hostSocketId && this.io) {
        this.io.sockets.sockets.get(oldSocketId)?.disconnect(true);
      }
      this.reconcilePlayerActivity();
      return { player: existing, reconnected: true };
    }

    if (this.phase !== 'LOBBY') {
      return { error: 'A partida já começou! Aguarde a próxima rodada.', errorKey: 'menu.playerEntry.gameStarted' };
    }
    if (this.players.size >= MAX_ROOM_PLAYERS) {
      return { error: 'A sala está cheia! O limite é de oito participantes.', errorKey: 'lobby.roomFull' };
    }

    let picked = CHARACTERS_BY_ID.get(avatar);
    if (picked && Array.from(this.players.values()).some(p => p.avatar === picked.id)) {
      return { error: `${picked.label} já está no palco. Escolha outro personagem.`, errorKey: 'menu.playerEntry.characterTaken', errorParams: { character: picked.label } };
    }
    if (!picked) {
      const usedAvatars = new Set(Array.from(this.players.values(), p => p.avatar));
      const available = CHARACTERS.filter(character => !usedAvatars.has(character.id));
      const pool = available.length > 0 ? available : CHARACTERS;
      picked = pool[Math.floor(this.rng() * pool.length)];
    }

    const cleanName = String(name || 'Jogador').trim().slice(0, 18) || 'Jogador';
    const playerId = crypto.randomBytes(6).toString('hex');
    const reconnectToken = crypto.randomBytes(12).toString('hex');

    const player = {
      id: playerId,
      socketId,
      token: reconnectToken,
      name: cleanName,
      avatar: picked.id,
      characterId: picked.id,
      emoji: picked.emoji,
      color: picked.color,
      score: 0,
      inDebt: false,
      winStreak: 0,
      correctStreak: 0,
      targetCardRounds: [],
      missStreak: 0,
      sabotageCount: 0,
      duelCount: 0,
      merchantCouponActive: false,
      midasFreeBuys: 0,
      hand: [],
      accountId: accountId || null,
      matchCorrect: 0,
      matchAnswered: 0,
      matchBestStreak: 0,
      isBot: false,
      connected: true
    };

    this.players.set(playerId, player);
    this.tokenToPlayerId.set(reconnectToken, playerId);
    const humansInRoom = Array.from(this.players.values()).filter(p => !p.isBot && p.connected).length;
    if (!this.demo) track('player_joined', {
      room_id: this.roomId,
      is_bot: false,
      is_host_player: Boolean(socketId && socketId === this.hostSocketId),
      phase_at_join: this.phase,
      humans_in_room: humansInRoom
    });
    this.broadcastState();
    return { player, reconnected: false };
  }

  addBot() {
    if (this.phase !== 'LOBBY') return null;
    if (this.players.size >= MAX_ROOM_PLAYERS) return null;

    const profile = this.botManager.getNextBotProfile();
    const botId = `bot_${crypto.randomBytes(4).toString('hex')}`;
    const bot = {
      id: botId,
      socketId: null,
      token: null,
      name: profile.name,
      avatar: profile.avatar,
      characterId: profile.avatar,
      botArchetype: profile.botArchetype,
      emoji: profile.emoji,
      color: profile.color,
      score: 0,
      inDebt: false,
      winStreak: 0,
      correctStreak: 0,
      targetCardRounds: [],
      missStreak: 0,
      sabotageCount: 0,
      duelCount: 0,
      merchantCouponActive: false,
      midasFreeBuys: 0,
      hand: [],
      isBot: true,
      connected: true
    };
    this.players.set(botId, bot);
    const humansInRoom = Array.from(this.players.values()).filter(p => !p.isBot && p.connected).length;
    if (!this.demo) track('player_joined', {
      room_id: this.roomId,
      is_bot: true,
      is_host_player: false,
      phase_at_join: this.phase,
      humans_in_room: humansInRoom
    });
    this.broadcastState();
    return bot;
  }

  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (!player) return;
    if (player.token) this.tokenToPlayerId.delete(player.token);

    if (this.phase === 'LOBBY' || (player.isBot && !this.show.final?.includes(playerId))) {
      this.players.delete(playerId);
    } else {
      // Preserva o histórico da partida, mas encerra a sessão do participante removido.
      player.connected = false;
      player.socketId = null;
      player.token = null;
    }
    this.reconcilePlayerActivity();
  }

  handleDisconnect(socketId) {
    const player = [...this.players.values()].find(p => p.connected && p.socketId === socketId);
    if (!player) return;
    player.connected = false;
    this.reconcilePlayerActivity();
  }

  reconcilePlayerActivity() {
    this.checkVetoComplete();
    this.finishQuestionIfEveryoneAnswered();
    this.checkAllHumansReady();
    this.miniGame.checkDuelBetAutoAdvance();
    this.broadcastState();
  }

  playerActionError(playerId) {
    if (this.paused) return 'paused';
    const player = this.players.get(playerId);
    return player?.connected || player?.isBot ? null : 'Jogador indisponível.';
  }

  ensureSeriesPlayerStats(playerId) {
    if (!this.seriesStats[playerId]) {
      this.seriesStats[playerId] = {
        sabotages: 0,
        speedWins: 0,
        debtRounds: 0,
        bossKills: 0,
        defenses: 0,
        cardsPlayed: 0,
        totalCorrect: 0
      };
    }
    return this.seriesStats[playerId];
  }

  hasPlayableCardInPrep(player) {
    if (!player || !Array.isArray(player.hand) || player.hand.length === 0) return false;
    const activeCount = Array.from(this.players.values()).filter(p => p.connected || p.isBot).length;
    const cap = this.settings.focusFireCap ?? BALANCE.focusFireCap.default;
    const myFx = this.getPlayerEffects(player.id);
    return player.hand.some(card => {
      if (card.id === 'hot_streak' && (player.correctStreak || 0) < 1) return false;
      if (card.id === 'merchant_coupon' && player.merchantCouponActive) return false;
      if (card.id === 'hyper_inflation' && this.inflationPending) return false;
      if (card.targetType === 'single') {
        if (activeCount < 2 || myFx.vipBunker) return false;
        if (cap > 0) {
          const hasOpenTarget = Array.from(this.players.values()).some(
            p =>
              p.id !== player.id && (!player.team || player.team !== p.team) &&
              (p.connected || p.isBot) &&
              (this.roundEffects.incomingSingleCount?.[p.id] || 0) < cap
          );
          if (!hasOpenTarget) return false;
        }
      }
      return true;
    });
  }

  /**
   * Retorna a progressão de mão adaptada ao tipo de baralho (deckMode) e ritmo (preset).
   */
  getHandProgressionConfig() {
    const mode = VALID_DECK_MODES.has(this.settings.deckMode) ? this.settings.deckMode : 'ladder';
    const preset = PRESETS[this.settings.preset] ? this.settings.preset : 'standard';
    const byMode = BALANCE.handProgression?.[mode] || BALANCE.handProgression?.ladder || {};
    const cfg = byMode[preset] || byMode.standard;
    return {
      initialHandSize: cfg?.initialHandSize ?? 1,
      cardsPerRound: cfg?.cardsPerRound ?? 1,
      freeHandCap: cfg?.freeHandCap ?? 4,
      maxNormalHandSize: cfg?.maxNormalHandSize ?? 5,
      emergencyRefillThreshold: cfg?.emergencyRefillThreshold ?? 0,
      emergencyRefillInterval: cfg?.emergencyRefillInterval ?? 2
    };
  }

  // ==================== FASE 1: VETO DE TEMAS ====================
  startDemo(socketId, language) {
    this.demo = true;
    this.updateSettings({ preset: 'fast', language, nightCup: false, bossInterval: 0,
      merchantInterval: 0, prepTime: 15, questionTime: 15, allowedDifficulties: [1, 2] });
    const { player } = this.addPlayer({ socketId, name: 'Player 1', avatar: 'supla' });
    this.addBot();
    this.addBot();
    this.startVetoPhase({ skipVeto: true });
    return player;
  }

  startVetoPhase({ skipVeto = false, lastThemes = [] } = {}) {
    if (this.phase !== 'LOBBY') {
      return { error: 'A partida já está em andamento!' };
    }
    const activePlayers = Array.from(this.players.values()).filter(p => p.connected || p.isBot);
    if (activePlayers.length < 2) {
      return { error: 'Adicione pelo menos 2 jogadores (ou 1 Bot Meme) para iniciar!' };
    }

    if (this.settings.teams && (activePlayers.length < 4 || activePlayers.length % 2)) {
      return { error: 'Equipes precisam de 4, 6 ou 8 participantes.' };
    }
    assignTeams(this);
    if (this.series.finished) {
      this.series = {
        id: crypto.randomUUID(),
        enabled: this.settings.nightCup !== false,
        bestOf: 3,
        matchIndex: 0,
        wins: {},
        finished: false,
        champion: null
      };
      this.seriesStats = {};
    }

    this.matchIndex += 1;
    this.matchStartAt = Date.now();
    this.gameOverAt = null;
    this.series.enabled = !this.settings.teams && this.settings.nightCup !== false;
    this.series.matchIndex += 1;

    this.vetoVotes.clear();
    this.vetoThemes = [];
    this.bannedThemes = [];
    this.recentRoundAccuracies = [];
    this.round = 0;
    this.winner = null;
    this.show = newShow();
    this.challenges = new Map();
    this._chaosJokerSwappedRound = 0;
    this.usedBossIds = [];
    this.inflationPending = false;
    this.merchantInflation = 1;
    this.merchantAutoClosing = false;
    this.lastLegendaryEvent = null;
    this.lastDuelMomentType = null;
    this.lastDuelMoment = null;
    this.pendingSegments = [];
    this.roundResolvedForSegment = 0;
    this.revealContinuation = null;
    this.currentAct = 1;
    this.actUnlocked = null;
    this.maxActReached = 1;
    this.bossesDefeatedCount = 0;
    this._lastHandProgressionRound = 0;
    this.nightAwards = [];

    this.nextLegendaryEventRound =
      this.settings.preset === 'fast'
        ? null
        : this.settings.preset === 'marathon'
          ? 5
          : 4;

    const presetCfg = PRESETS[this.settings.preset];
    this.nextDuelMomentRound = presetCfg ? presetCfg.duelInitial : 2;

    this.matchSeed = normalizeSeed(this.settings.seed);
    this.rng = createRng(this.matchSeed);
    this.deck.setRng(this.rng);
    if (typeof this.deck.resetSequences === 'function') this.deck.resetSequences();
    this.questionBank.setRng(this.rng);
    this.difficultyDirector.setRng(this.rng);
    this.difficultyDirector.reset(this.settings.preset || 'standard');
    this._feedSeq = 0;
    this.miniGame.reset();

    this.configureDeckForMatch();
    const initialHandSize = this.demo ? 1 : this.getHandProgressionConfig().initialHandSize;
    const openingHands = this.deck.dealOpeningHands(this.players.size, initialHandSize, this.demo);
    let seat = 0;
    for (const p of this.players.values()) {
      p.score = 0;
      p.inDebt = false;
      p.winStreak = 0;
      p.correctStreak = 0;
      p.targetCardRounds = [];
      p.missStreak = 0;
      p.sabotageCount = 0;
      p.matchTargets = {};
      p.duelCount = 0;
      p.merchantCouponActive = false;
      p.midasFreeBuys = 0;
      p.hand = openingHands[seat++];
      this.ensureSeriesPlayerStats(p.id);
    }

    const humans = activePlayers.filter(p => !p.isBot && p.connected).length;
    const bots = activePlayers.filter(p => p.isBot).length;
    this.humansAtMatchStart = humans;

    if (!this.demo) track('match_started', {
      room_id: this.roomId,
      match_index: this.matchIndex,
      series_id: this.series?.enabled ? this.series.id : null,
      preset: this.settings.preset,
      rematch: Boolean(this._matchWasRematch),
      deck_mode: this.settings.deckMode,
      party_mode_unlock_all: Boolean(this.settings.partyModeUnlockAll),
      seed: this.matchSeed,
      humans,
      bots,
      room_lang: this.getRoomLanguage(),
      host_device_hash: this.hostDeviceHash
    });

    const configuredPoolSize = Number.isInteger(this.settings.vetoPoolSize)
      ? this.settings.vetoPoolSize
      : BALANCE.veto?.defaultPoolSize ?? 8;

    if (skipVeto || configuredPoolSize === 0) {
      const validThemes = new Set(this.questionBank.getThemes());
      this.bannedThemes = (Array.isArray(lastThemes) ? lastThemes : [])
        .filter(t => validThemes.has(t))
        .slice(0, 2);
      this.lastThemes = [...this.bannedThemes];
      this.questionBank.setBannedThemes(this.bannedThemes);
      this.startPreparationPhase();
      return { ok: true, skippedVeto: true };
    }

    const allThemes = this.questionBank.getThemes();
    const poolCount = Math.min(allThemes.length, Math.max(1, configuredPoolSize));
    this.vetoThemes = rngShuffle([...allThemes], this.rng).slice(0, poolCount);

    this.phase = 'VETO';
    this.vetoDrafts = new Map();
    this.questionBank.setBannedThemes([]);
    this.setPhaseTimer(BALANCE.veto.durationSeconds, () => this.finishVetoPhase());
    this.broadcastState();
    this.botManager.scheduleVetoVotes();
    return { ok: true };
  }

  setVetoDraft(playerId, themes = []) {
    if (this.phase !== 'VETO' || this.playerActionError(playerId) || this.vetoVotes.has(playerId)) return;
    if (!this.vetoDrafts) this.vetoDrafts = new Map();
    const validThemes = this.questionBank.getThemes();
    const cleaned = [...new Set(Array.isArray(themes) ? themes : [])]
      .filter(t => validThemes.includes(t))
      .slice(0, 2);
    this.vetoDrafts.set(playerId, cleaned);
  }

  submitVetoVote(playerId, themes = []) {
    if (this.phase !== 'VETO' || this.playerActionError(playerId)) return;
    const validThemes = this.questionBank.getThemes();
    const cleaned = [...new Set(themes)].filter(t => validThemes.includes(t)).slice(0, 2);
    this.vetoDrafts?.delete(playerId);
    this.vetoVotes.set(playerId, cleaned);
    if (!this.checkVetoComplete()) this.broadcastState();
  }

  checkVetoComplete() {
    if (this.paused || this.phase !== 'VETO') return false;
    const activePlayers = Array.from(this.players.values()).filter(p => p.connected || p.isBot);
    if (activePlayers.length === 0 || !activePlayers.every(p => this.vetoVotes.has(p.id))) return false;
    this.finishVetoPhase();
    return true;
  }

  finishVetoPhase() {
    if (this.phase !== 'VETO') return;
    this.clearPhaseTimer();
    this.botManager.clearTimers();

    const tally = new Map();
    for (const votes of this.vetoVotes.values()) {
      for (const theme of votes) {
        tally.set(theme, (tally.get(theme) || 0) + 1);
      }
    }
    if (this.vetoDrafts?.size) {
      for (const [playerId, draftThemes] of this.vetoDrafts.entries()) {
        if (this.vetoVotes.has(playerId)) continue;
        const p = this.players.get(playerId);
        if (!p || (!p.connected && !p.isBot)) continue;
        for (const theme of draftThemes) {
          tally.set(theme, (tally.get(theme) || 0) + 1);
        }
      }
      this.vetoDrafts.clear();
    }

    const sorted = [...tally.entries()].sort((a, b) => b[1] - a[1]);
    const totalThemes = this.questionBank.getThemes().length;
    const maxBans = Math.min(2, Math.max(0, totalThemes - 2));
    this.bannedThemes = sorted.slice(0, maxBans).map(([t]) => t);
    this.lastThemes = [...this.bannedThemes];
    this.questionBank.setBannedThemes(this.bannedThemes);

    this.startPreparationPhase();
  }

  // ==================== FASE 2: PREPARAÇÃO / SABOTAGEM ====================
  startPreparationPhase() {
    this.clearPhaseTimer();
    this.botManager.clearTimers();

    // Consome cupom de desconto ao sair da loja do Mercador
    if (this.phase === 'MERCHANT') {
      for (const p of this.players.values()) {
        p.merchantCouponActive = false;
      }
      this.merchantInflation = 1;
      this.merchantAutoClosing = false;
    }

    this.round += 1;
    this.phase = 'PREPARATION';
    this.roundEffects = this.createEmptyRoundEffects();
    this.battleFeed = [];
    this.answers.clear();
    this.lastReveal = null;
    this.revealContinuation = null;
    this.actUnlocked = null;
    this.roundCardsPlayed = 0;
    this.prepEndedByReady = false;
    this.prepStartAt = Date.now();
    this.readingStartAt = null;
    this.roundPhaseDurationsMs = { preparation: 0, reading: 0, question: 0, reveal: 0 };

    this.isBossRound =
      this.settings.bossInterval > 0 && this.round % this.settings.bossInterval === 0;
    this.currentBoss = this.isBossRound ? this.pickNextBoss() : null;

    this.currentTheme = this.questionBank.pickNextTheme();
    this.currentQuestion = null;

    // Ajuda ao Lanterna (W4-T04): 1 carta grátis se estiver com mão baixa/vazia e elegível (round >= 2, cooldown 2 rodadas)
    const handCfgForPrep = this.getHandProgressionConfig();
    const lowHandThreshold =
      handCfgForPrep.cardsPerRound > 0
        ? (BALANCE.underdog?.progressiveLowHandThreshold ?? 2)
        : 0;
    if (this.settings.underdogAssist !== false && this.round >= 2) {
      for (const p of this.players.values()) {
        const cooldownOk =
          !p._lastUnderdogCardRound || this.round - p._lastUnderdogCardRound >= 2;
        if (
          (p.connected || p.isBot) &&
          p.hand.length <= lowHandThreshold &&
          cooldownOk &&
          this.isPlayerUnderdog(p)
        ) {
          const drawn = this.deck.draw(1);
          if (drawn.length > 0 && drawn[0]) {
            p.hand.push(drawn[0]);
            p._lastUnderdogCardRound = this.round;
            this.pushFeed(
              `🛟 AJUDA AO LANTERNA! ${p.name} recebeu 1 carta grátis (${drawn[0].emoji} ${drawn[0].name})!`,
              'info',
              { cardId: drawn[0].id, authorId: p.id, targetId: null }
            );
          }
        }
      }
    }

    if (this.isBossRound && this.currentBoss?.id === 'chaos_joker') {
      this.applyChaosJokerSwap();
    }

    this.prefetchQuestion(this.round);

    const activeHumans = Array.from(this.players.values()).filter(p => !p.isBot && p.connected);
    const anyHumanHasPlayable = activeHumans.some(p => this.hasPlayableCardInPrep(p));
    const basePrepTime = anyHumanHasPlayable ? this.settings.prepTime : BALANCE.prepTime.emptyHandSeconds;
    const effectivePrepTime = this.isBossRound ? Math.max(8, basePrepTime) : basePrepTime;

    this.setPhaseTimer(effectivePrepTime, () => this.finishPreparationPhase());
    this.broadcastState();
    this.botManager.schedulePrepActions();
  }

  finishPreparationPhase() {
    if (this.phase !== 'PREPARATION') return;
    if (this.prepStartAt) {
      this.roundPhaseDurationsMs.preparation = Math.max(0, Date.now() - this.prepStartAt);
    }
    this.startQuestionReadingPhase();
  }

  applyChaosJokerSwap() {
    if (!this.isBossRound || this.currentBoss?.id !== 'chaos_joker') return null;
    if (this._chaosJokerSwappedRound === this.round) return null;
    this._chaosJokerSwappedRound = this.round;

    const active = [...this.players.values()].filter((p) => p.connected || p.isBot);
    if (active.length < 2) return null;

    // 1. Quem estiver sem nenhuma carta normal recebe 1 do baralho pra entrar na roda
    let giftedCount = 0;
    for (const p of active) {
      const hasSwappable = p.hand.some((c) => !c.isLegendary);
      if (!hasSwappable) {
        const [drawn] = this.deck.draw(1);
        if (drawn) {
          p.hand.push(drawn);
          giftedCount += 1;
        }
      }
    }

    // 2. Embaralha todos os participantes com carta normal e roda 1 carta entre todos
    const participants = rngShuffle(
      active.filter((p) => p.hand.some((c) => !c.isLegendary)),
      this.rng
    );
    if (participants.length < 2) return null;

    const pulled = participants.map((p) => {
      const swappableIndices = [];
      for (let i = 0; i < p.hand.length; i += 1) {
        if (!p.hand[i].isLegendary) swappableIndices.push(i);
      }
      const chosenIdx = swappableIndices[Math.floor(this.rng() * swappableIndices.length)];
      return p.hand.splice(chosenIdx, 1)[0];
    });

    for (let i = 0; i < participants.length; i += 1) {
      const receiver = participants[(i + 1) % participants.length];
      receiver.hand.push(pulled[i]);
    }

    const extraNote = giftedCount > 0
      ? ` (${giftedCount} sem carta ${giftedCount === 1 ? 'recebeu' : 'receberam'} 1 do baralho!)`
      : '';
    this.pushFeed(
      `🃏 TROCA DO CORINGA! O Coringa embaralhou e trocou 1 carta entre todos os ${participants.length} jogadores${extraNote}`,
      'boss'
    );
    return { count: participants.length, giftedCount };
  }

  pickNextBoss() {
    let available = BOSS_MONSTERS.filter(b => !this.usedBossIds.includes(b.id));
    if (available.length === 0) {
      this.usedBossIds = [];
      available = BOSS_MONSTERS;
    }
    const picked = available[Math.floor(this.rng() * available.length)];
    this.usedBossIds.push(picked.id);
    return picked;
  }

  getEffectiveQuestionTime(playerFx = null) {
    if (this.show.final) return 12;
    let base = this.settings.questionTime;
    const isOctopus = this.isBossRound && this.currentBoss?.id === 'deadline_octopus';
    if (isOctopus) {
      base = Math.max(7, Math.round(base * 0.65));
    }

    const isImmuneToTimeBomb = Boolean(playerFx?.diplomaticImmunity || playerFx?.divineArmor);
    const hasTimeFreeze = Boolean(playerFx?.timeFreeze);
    const hasTimeCut =
      !hasTimeFreeze &&
      (Boolean(playerFx?.halfTime) || (this.roundEffects.timeBomb && !isImmuneToTimeBomb));

    if (hasTimeCut) {
      base = Math.round(base / 2);
    }

    base = Math.max(7, base);

    let bonus = 0;
    if (playerFx?.extraTime) bonus += 8;
    if (hasTimeFreeze) bonus += 8;
    bonus = Math.min(12, bonus);

    return base + bonus;
  }

  getRecentAccuracy() {
    if (!Array.isArray(this.recentRoundAccuracies) || this.recentRoundAccuracies.length === 0) {
      return null;
    }
    const sum = this.recentRoundAccuracies.reduce((acc, v) => acc + v, 0);
    return sum / this.recentRoundAccuracies.length;
  }

  getDifficultyRangeForRound(round = this.round, isBoss = this.isBossRound) {
    let maxScore = 0;
    for (const p of this.players.values()) {
      if ((p.connected || p.isBot) && (p.score || 0) > maxScore) {
        maxScore = p.score || 0;
      }
    }
    const progressRatio =
      this.settings.targetScore > 0 ? Math.min(1, maxScore / this.settings.targetScore) : 0;
    return QuestionBank.getDifficultyRangeForRound(
      round,
      isBoss,
      this.getRecentAccuracy(),
      this.settings.preset || 'standard',
      progressRatio
    );
  }

  /**
   * Sorteia pergunta respeitando os níveis de dificuldade permitidos na sala
   * e, dentro deles, a faixa progressiva da rodada/chefe.
   */
  drawQuestionForRound(expectedRound = this.round, theme = this.currentTheme) {
    const plan = this.difficultyDirector.pickTargetDifficulty({
      round: expectedRound,
      isBoss: this.isBossRound,
      allowedDifficulties: this.settings.allowedDifficulties
    });
    return this.questionBank.drawQuestion(theme, {
      targetDifficulty: plan.targetDifficulty,
      minDifficulty: plan.minDifficulty,
      maxDifficulty: plan.maxDifficulty,
      allowedDifficulties: this.settings.allowedDifficulties,
      language: this.getRoomLanguage()
    });
  }

  async prefetchQuestion(expectedRound) {
    this.questionFetchSeq += 1;
    const seq = this.questionFetchSeq;
    const targetTheme = this.currentTheme;

    let q = null;
    if (this.settings.geminiApiKey) {
      q = await AIQuestionService.generateQuestion({
        apiKey: this.settings.geminiApiKey,
        theme: targetTheme,
        round: expectedRound,
        isBoss: this.isBossRound,
        previousQuestions: this.questionHistory
      });
    }
    // Guarda P0: descarta resposta atrasada da IA se tema trocou (Controle Remoto), rodada avançou ou sala destruída!
    if (
      this.destroyed ||
      this.questionFetchSeq !== seq ||
      this.round !== expectedRound ||
      this.phase !== 'PREPARATION'
    ) {
      return;
    }
    if (!q) {
      q = this.drawQuestionForRound(expectedRound, targetTheme);
    }
    this.currentQuestion = q;
    this.questionHistory.push(q.question);
  }

  // ==================== CARTAS: VALIDAÇÃO, DEFESAS E EFEITOS ====================
  consumeAutoHandLock(player) {
    const fx = this.getPlayerEffects(player.id);
    if (fx.handLock) {
      this.ensureSeriesPlayerStats(player.id).defenses += 1;
      return true;
    }
    const lockIdx = player.hand.findIndex(c => c.id === 'hand_lock');
    if (lockIdx === -1) return false;
    const [lockCard] = player.hand.splice(lockIdx, 1);
    this.deck.discard(lockCard);
    fx.handLock = true;
    fx.defended = true;
    this.ensureSeriesPlayerStats(player.id).defenses += 1;
    this.pushFeed(
      `🧱 SELO ANTI-CAOS! ${player.name} auto-ativou da mão e trancou suas cartas!`,
      'shield',
      { cardId: lockCard.id, authorId: player.id, targetId: null }
    );
    return true;
  }

  consumeDecoyForTheft(player) {
    const fx = this.getPlayerEffects(player.id);
    if (fx.decoyArmed) {
      fx.decoyArmed = false;
      fx.defended = true;
      this.ensureSeriesPlayerStats(player.id).defenses += 1;
      return true;
    }
    const decoyIdx = player.hand.findIndex(c => c.id === 'decoy_card');
    if (decoyIdx !== -1) {
      const [decoy] = player.hand.splice(decoyIdx, 1);
      this.deck.discard(decoy);
      fx.defended = true;
      this.ensureSeriesPlayerStats(player.id).defenses += 1;
      return true;
    }
    return false;
  }

  hasActiveDebuffForCleanWipe(fx) {
    if (!fx) return false;
    return Boolean(
      fx.ink ||
        fx.ice ||
        fx.pigeon ||
        fx.fakePopups ||
        fx.shaky ||
        fx.babelLang ||
        (this.roundEffects.bossLanguage && !fx.bossLanguageCleansed) ||
        fx.runaway ||
        fx.runawayUntilMs > 0 ||
        fx.cracked ||
        fx.tinyText ||
        fx.tvStatic ||
        fx.flashlight ||
        fx.flashlightUntilMs > 0 ||
        fx.slowMotion ||
        fx.butterFingers ||
        fx.fakeHint ||
        fx.chaosSiren ||
        fx.mirrorRoomUntilMs > 0
    );
  }

  applyCleanWipeToEffects(fx) {
    fx.ink = false;
    fx.inkCleared = false;
    fx.ice = false;
    fx.iceHits = 0;
    fx.lastIceHitAt = 0;
    fx.iceCleared = false;
    fx.pigeon = false;
    fx.pigeonHits = 0;
    fx.lastPigeonHitAt = 0;
    fx.pigeonCleared = false;
    fx.fakePopups = false;
    fx.popupsClosed = 0;
    fx.lastPopupCloseAt = 0;
    fx.popupsCleared = false;
    fx.shaky = false;
    fx.shakyOrder = null;
    fx.babelLang = null;
    fx.babelFallback = false;
    fx.bossLanguageCleansed = true;
    fx.runaway = false;
    fx.runawayUntilMs = 0;
    fx.cracked = false;
    fx.tinyText = false;
    fx.tvStatic = false;
    fx.flashlight = false;
    fx.flashlightUntilMs = 0;
    fx.slowMotion = false;
    fx.slowChargeIndex = null;
    fx.slowChargeStartedAt = 0;
    fx.butterFingers = false;
    fx.butterSlipped = false;
    fx.fakeHint = false;
    fx.fakeHintIndex = null;
    fx.chaosSiren = false;
    fx.mirrorRoomUntilMs = 0;
    fx.mirrorRoomDegraded = false;
    fx.mirrorRoomOrder = null;
    fx.cleanWipePending = false;
    fx.cleanWipeUsed = true;
  }

  playCard(playerId, instanceId, targetId = null, meta = {}) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    const player = this.players.get(playerId);

    if (this.show.final) return { error: 'Final' };
    const cardIdx = player.hand.findIndex(c => c.instanceId === instanceId);
    if (cardIdx === -1) return { error: 'Carta não está na sua mão.' };

    const card = player.hand[cardIdx];

    // Valida janela de uso (PREPARATION + exceções de QUESTION e MERCHANT)
    const isCleanWipeInQuestion = card.id === 'clean_wipe' && this.phase === 'QUESTION';
    const isMerchantPhaseCard =
      (card.id === 'merchant_coupon' || card.id === 'legend_midas_touch') &&
      this.phase === 'MERCHANT';

    if (this.phase !== 'PREPARATION' && !isCleanWipeInQuestion && !isMerchantPhaseCard) {
      return { error: 'Esta carta não pode ser jogada nesta fase!' };
    }

    const preMyFx = this.getPlayerEffects(player.id);

    // Trava de Bunker VIP: após ativar vip_bunker, não pode jogar cartas single na mesma PREPARATION
    if (card.targetType === 'single' && preMyFx.vipBunker) {
      return { error: '🚪 Bunker VIP ativo — você não pode jogar cartas contra um alvo nesta rodada!' };
    }

    // Multiplicadores exclusivos e Oráculo Supremo
    if (EXCLUSIVE_MULTIPLIER_CARDS.has(card.id)) {
      if (preMyFx.doublePoints || preMyFx.hotStreak || preMyFx.tripleOrNothing) {
        return { error: '⚡ Apenas 1 carta multiplicadora pode ficar ativa por rodada!' };
      }
      if (preMyFx.supremeOracle) {
        return { error: '👁️ Oráculo Supremo já está ativo — não acumula com multiplicadores!' };
      }
    }
    if (card.id === 'legend_supreme_oracle') {
      if (preMyFx.doublePoints || preMyFx.hotStreak || preMyFx.tripleOrNothing) {
        return { error: '⚡ Já há um multiplicador ativo — não acumula com Oráculo Supremo!' };
      }
    }

    // Travas e pré-requisitos individuais sem consumir a carta
    if (card.id === 'hot_streak' && (player.correctStreak || 0) < 1) {
      return { error: '🔥 Combo Quente exige que você tenha acertado a rodada anterior!' };
    }
    if (card.id === 'extra_time' && preMyFx.extraTime) {
      return { error: '⏱️ Tempo Extra já está ativo nesta rodada (máx. 1)!' };
    }
    if (card.id === 'high_roller' && preMyFx.highRoller) {
      return { error: '🎰 Aposta Alta já está ativa nesta rodada (máx. 1)!' };
    }
    if (card.id === 'second_chance' && preMyFx.secondChance) {
      return { error: '🔄 Segunda Chance já está ativa nesta rodada!' };
    }
    if (card.id === 'merchant_coupon' && player.merchantCouponActive) {
      return { error: '🎟️ Você já possui um Vale-Desconto ativo!' };
    }
    if (card.id === 'hyper_inflation' && this.inflationPending) {
      return { error: '📈 Inflação Galopante já está armada para o próximo Mercador!' };
    }
    if (card.id === 'legend_director_remote' && this.roundEffects.directorRemoteUsed) {
      return { error: '🎬 O Controle Remoto do Diretor já foi usado nesta rodada!' };
    }
    if (card.id === 'clean_wipe' && this.phase === 'PREPARATION' && preMyFx.cleanWipePending) {
      return { error: '🧽 Pano de Microfibra já está armado para o início da pergunta!' };
    }

    // Valida alvo único
    let targetPlayer = null;
    if (card.targetType === 'single') {
      const activePlayers = Array.from(this.players.values()).filter(p => p.connected || p.isBot);
      if (activePlayers.length < 2) {
        return { error: 'São necessários pelo menos 2 jogadores ativos para jogar carta de alvo!' };
      }
      targetPlayer = this.players.get(targetId);
      if (!targetPlayer || (player.team && targetPlayer.team === player.team) || targetPlayer.id === player.id || (!targetPlayer.connected && !targetPlayer.isBot)) {
        return { error: 'Escolha um rival válido como alvo!' };
      }
      const baseFocusCap = this.settings.focusFireCap ?? BALANCE.focusFireCap.default;
      const bossHasBlockingDebuff =
        this.isBossRound && (this.currentBoss?.id === 'yeti_freeze' || this.currentBoss?.id === 'wifi_hydra');
      const focusCap = bossHasBlockingDebuff && baseFocusCap > 1 ? 1 : baseFocusCap;
      if (focusCap > 0 && (this.roundEffects.incomingSingleCount[targetPlayer.id] || 0) >= focusCap) {
        return { error: 'targetSaturated' };
      }
      const preTargetFx = this.getPlayerEffects(targetPlayer.id);
      if (isSingleDebuffAlreadyActive(card.id, preTargetFx)) {
        return {
          error: `${card.emoji} ${targetPlayer.name} já está sob efeito de ${card.name} nesta rodada!`
        };
      }
    }

    const handler = CARD_HANDLERS[card.id];
    if (!handler) {
      throw new Error(`Handler não encontrado para carta: ${card.id}`);
    }

    // Remove carta da mão e move para zona limbo até o fim da resolução
    player.hand.splice(cardIdx, 1);
    this.deck.moveToLimbo(card);
    this.roundCardsPlayed += 1;
    this.ensureSeriesPlayerStats(player.id).cardsPlayed += 1;

    const myFx = this.getPlayerEffects(player.id);
    if (!card.isLegendary) {
      myFx.lastNormalCardPlayed = card;
    }

    if (targetPlayer) {
      player.targetCardRounds = player.targetCardRounds.filter(r => r >= this.round - 2);
      player.targetCardRounds.push(this.round);
      this.roundEffects.incomingSingleCount[targetPlayer.id] =
        (this.roundEffects.incomingSingleCount[targetPlayer.id] || 0) + 1;
    }

    try {
      handler({ room: this, player, target: targetPlayer, card, fx: myFx, meta });
      if (targetPlayer && card.type === 'sabotage' && targetPlayer.id !== player.id) {
        player.matchTargets ??= {};
        player.matchTargets[targetPlayer.id] = (player.matchTargets[targetPlayer.id] || 0) + 1;
        recordAttack(this, player, targetPlayer);
      }
    } finally {
      this.deck.releaseFromLimbo(card);
    }
    if (!player.isBot) this.show.stats.cards++;

    this.broadcastState();
    return { ok: true };
  }

  pushFeed(text, type = 'info', meta = null) {
    this._feedSeq += 1;
    this.battleFeed.unshift({
      id: `feed_${this._feedSeq}`,
      text,
      type,
      ts: Date.now(),
      ...(meta && typeof meta === 'object' ? meta : {})
    });
    if (this.battleFeed.length > 10) this.battleFeed.pop();
  }

  // ==================== IDIOMA EXIBIDO & PISTAS SEGURAS ====================
  getDisplayedQuestionForPlayer(playerId) {
    if (!this.currentQuestion) return null;
    const fx = this.getPlayerEffects(playerId);
    const roomLang = this.getRoomLanguage();
    const roomResolved = this.questionBank.resolveQuestionForLanguage(this.currentQuestion, roomLang);

    if (fx.babelLang && fx.babelLang !== 'AUTO') {
      const trans = this.questionBank.getQuestionInLanguage(this.currentQuestion, fx.babelLang);
      if (trans) {
        return {
          question: trans.question,
          options: trans.options,
          langMeta: trans.langMeta,
          langCode: fx.babelLang,
          reason: 'babel'
        };
      }
    }

    if (this.roundEffects.bossLanguage && (fx.diplomaticImmunity || fx.divineArmor || fx.bossLanguageCleansed)) {
      return {
        question: roomResolved.question,
        options: roomResolved.options,
        langMeta: roomResolved.langMeta,
        langCode: roomResolved.langMeta.code,
        reason: (fx.diplomaticImmunity || fx.divineArmor) ? 'immunity' : 'clean_wipe'
      };
    }

    if (this.roundEffects.bossLanguage) {
      const bossTrans = this.questionBank.getQuestionInLanguage(
        this.currentQuestion,
        this.roundEffects.bossLanguage
      );
      if (bossTrans) {
        return {
          question: bossTrans.question,
          options: bossTrans.options,
          langMeta: bossTrans.langMeta,
          langCode: this.roundEffects.bossLanguage,
          reason: 'boss'
        };
      }
    }

    return {
      question: roomResolved.question,
      options: roomResolved.options,
      langMeta: roomResolved.langMeta,
      langCode: roomResolved.langMeta.code,
      reason: 'default'
    };
  }

  computeHostWhisperHint(options, correctIndex, uiLang = 'pt') {
    if (!Array.isArray(options) || options.length !== 4) return null;
    const correctText = String(options[correctIndex] || '').trim();
    if (!correctText) return null;

    const WHISPER_TPL = {
      pt: {
        num: (d, last) => `🔢 Número com ${d} dígito(s), termina em "${last}"`,
        ends: (last, len) => `🎙️ Termina com "${last}" (${len} caracteres)`,
        starts: (first, len) => `🎙️ Começa com "${first}" (${len} caracteres)`
      },
      en: {
        num: (d, last) => `🔢 Number with ${d} digit(s), ends in "${last}"`,
        ends: (last, len) => `🎙️ Ends with "${last}" (${len} chars)`,
        starts: (first, len) => `🎙️ Starts with "${first}" (${len} chars)`
      },
      es: {
        num: (d, last) => `🔢 Número con ${d} dígito(s), termina en "${last}"`,
        ends: (last, len) => `🎙️ Termina con "${last}" (${len} caracteres)`,
        starts: (first, len) => `🎙️ Empieza con "${first}" (${len} caracteres)`
      },
      ru: {
        num: (d, last) => `🔢 Число из ${d} цифр(ы), оканчивается на «${last}»`,
        ends: (last, len) => `🎙️ Заканчивается на «${last}» (${len} симв.)`,
        starts: (first, len) => `🎙️ Начинается на «${first}» (${len} симв.)`
      },
      ja: {
        num: (d, last) => `🔢 ${d}桁の数字、末尾は「${last}」`,
        ends: (last, len) => `🎙️ 末尾「${last}」（${len}文字）`,
        starts: (first, len) => `🎙️ 先頭「${first}」（${len}文字）`
      },
      ko: {
        num: (d, last) => `🔢 ${d}자리 숫자, 끝자리 "${last}"`,
        ends: (last, len) => `🎙️ "${last}"(으)로 끝남 (${len}자)`,
        starts: (first, len) => `🎙️ "${first}"(으)로 시작 (${len}자)`
      },
      zh: {
        num: (d, last) => `🔢 ${d}位数字，结尾是“${last}”`,
        ends: (last, len) => `🎙️ 以“${last}”结尾（${len}字）`,
        starts: (first, len) => `🎙️ 以“${first}”开头（${len}字）`
      },
      fr: {
        num: (d, last) => `🔢 Nombre à ${d} chiffre(s), finit par "${last}"`,
        ends: (last, len) => `🎙️ Finit par "${last}" (${len} caractères)`,
        starts: (first, len) => `🎙️ Commence par "${first}" (${len} caractères)`
      },
      de: {
        num: (d, last) => `🔢 Zahl mit ${d} Ziffer(n), endet auf "${last}"`,
        ends: (last, len) => `🎙️ Endet auf "${last}" (${len} Zeichen)`,
        starts: (first, len) => `🎙️ Beginnt mit "${first}" (${len} Zeichen)`
      },
      tr: {
        num: (d, last) => `🔢 ${d} basamaklı sayı, sonu "${last}"`,
        ends: (last, len) => `🎙️ "${last}" ile bitiyor (${len} karakter)`,
        starts: (first, len) => `🎙️ "${first}" ile başlıyor (${len} karakter)`
      },
      ar: {
        num: (d, last) => `🔢 رقم من ${d} خانة، ينتهي بـ "${last}"`,
        ends: (last, len) => `🎙️ ينتهي بـ "${last}" (${len} حرف)`,
        starts: (first, len) => `🎙️ يبدأ بـ "${first}" (${len} حرف)`
      }
    };
    const tpl = WHISPER_TPL[uiLang] || WHISPER_TPL.pt;

    const digitsOnly = correctText.replace(/\D/g, '');
    if (/^[\d\s.,%-]+$/.test(correctText) && digitsOnly.length > 0) {
      return tpl.num(digitsOnly.length, digitsOnly[digitsOnly.length - 1]);
    }

    const compact = correctText.replace(/\s+/g, '');
    const len = Array.from(compact).length;
    const chars = Array.from(correctText);
    const first = (chars[0] || '').toUpperCase();
    const last = (chars[chars.length - 1] || '').toUpperCase();

    const firstChars = options.map(opt => {
      const c = Array.from(String(opt || '').trim())[0] || '';
      return c.toUpperCase();
    });
    const allSameInitial = firstChars.every(c => c && c === firstChars[0]);

    if (allSameInitial) {
      return tpl.ends(last, len);
    }
    return tpl.starts(first, len);
  }

  getNerdPeekData() {
    if (this.phase !== 'QUESTION') return null;
    const counts = [0, 0, 0, 0];
    let totalVotes = 0;
    const privateOwnerId = this.roundEffects.privateShowOwnerId;

    for (const [pid, ans] of this.answers.entries()) {
      if (privateOwnerId && pid === privateOwnerId) continue;
      if (ans && Number.isInteger(ans.optionIndex) && ans.optionIndex >= 0 && ans.optionIndex <= 3) {
        counts[ans.optionIndex] += 1;
        totalVotes += 1;
      }
    }

    const percentages = counts.map(c => (totalVotes > 0 ? Math.round((c / totalVotes) * 100) : 0));
    return { totalVotes, percentages };
  }

  resolveBabelEffect(fx, excludeLang) {
    if (fx.babelLang !== 'AUTO') return;
    fx.babelLang = this.questionBank.pickRandomForeignLanguage(this.currentQuestion, excludeLang);
    fx.babelFallback = fx.babelLang === null;
    fx.shaky = true;
  }

  // ==================== FASE 3A: LEITURA DA PERGUNTA ====================
  startQuestionReadingPhase() {
    if (this.phase !== 'PREPARATION' && this.phase !== 'MINIGAME_REVEAL' && !(this.phase === 'REVEAL' && this.show.final)) return;
    this.clearPhaseTimer();
    this.botManager.clearTimers();

    if (!this.currentQuestion) {
      this.currentQuestion = this.drawQuestionForRound(this.round, this.currentTheme);
      this.questionHistory.push(this.currentQuestion.question);
    }

    this.phase = 'QUESTION_READING';
    this.readingStartAt = Date.now();
    const roomLang = this.getRoomLanguage();
    const excludeLang = this.questionBank.getQuestionInLanguage(this.currentQuestion, roomLang)
      ? roomLang
      : 'pt';
    if (this.isBossRound && this.currentBoss?.id === 'purple_owl') {
      const picked = this.questionBank.pickRandomForeignLanguage(this.currentQuestion, excludeLang);
      if (picked) {
        this.roundEffects.bossLanguage = picked;
      }
    }
    for (const p of this.players.values()) {
      const fx = this.getPlayerEffects(p.id);
      this.resolveBabelEffect(fx, excludeLang);
    }
    const words = this.currentQuestion.question.split(/\s+/).length;
    const readSeconds = Math.min(18, Math.max(8, Math.ceil(words * 0.55 + 5)));

    this.setPhaseTimer(readSeconds, () => this.startQuestionPhase());
    this.broadcastState();
  }

  // ==================== FASE 3B: VALENDO! (PERGUNTA + SABOTAGENS + BUFFS) ====================
  startQuestionPhase() {
    if (this.phase !== 'PREPARATION' && this.phase !== 'QUESTION_READING') return;
    if (this.phase === 'QUESTION_READING' && this.readingStartAt) {
      this.roundPhaseDurationsMs.reading = Math.max(0, Date.now() - this.readingStartAt);
    } else if (this.phase === 'PREPARATION' && this.prepStartAt) {
      this.roundPhaseDurationsMs.preparation = Math.max(0, Date.now() - this.prepStartAt);
    }
    this.clearPhaseTimer();
    this.botManager.clearTimers();

    if (!this.currentQuestion) {
      this.currentQuestion = this.drawQuestionForRound(this.round, this.currentTheme);
      this.questionHistory.push(this.currentQuestion.question);
    }

    const roomLang = this.getRoomLanguage();
    const excludeLang = this.questionBank.getQuestionInLanguage(this.currentQuestion, roomLang)
      ? roomLang
      : 'pt';
    const bossId = this.isBossRound ? this.currentBoss?.id : null;
    if (bossId === 'purple_owl' && !this.roundEffects.bossLanguage) {
      const picked = this.questionBank.pickRandomForeignLanguage(this.currentQuestion, excludeLang);
      if (picked) {
        this.roundEffects.bossLanguage = picked;
      }
    }

    const roomEffTime = this.getEffectiveQuestionTime(null);
    if (this.roundEffects.studioBlackout) {
      this.roundEffects.studioBlackoutUntilMs = Math.min(4000, Math.round(roomEffTime * 400));
    }
    if (this.roundEffects.mirrorRoom) {
      this.roundEffects.mirrorRoomUntilMs = Math.min(7000, Math.round(roomEffTime * 500));
    }

    if (bossId === 'chaos_joker') {
      this.applyChaosJokerSwap();
    }

    const correctIdx = this.currentQuestion.correctIndex;

    for (const p of this.players.values()) {
      const fx = this.getPlayerEffects(p.id);
      const isImmuneToBossDebuff = fx.diplomaticImmunity || fx.divineArmor;

      if (bossId === 'wifi_hydra' && !isImmuneToBossDebuff) {
        if (this.rng() < 0.5) fx.ink = true;
        else fx.shaky = true;
      } else if (bossId === 'yeti_freeze' && !isImmuneToBossDebuff) {
        fx.ice = true;
      } else if ((bossId === 'wifi_hydra' || bossId === 'yeti_freeze') && isImmuneToBossDebuff) {
        this.ensureSeriesPlayerStats(p.id).defenses += 1;
      }

      this.resolveBabelEffect(fx, excludeLang);

      const effTime = this.getEffectiveQuestionTime(fx);

      if (fx.runaway) {
        fx.runawayUntilMs = Math.min(3500, Math.round(effTime * 350));
      }
      if (fx.flashlight) {
        fx.flashlightUntilMs = Math.max(
          fx.flashlightUntilMs || 0,
          Math.min(6000, Math.round(effTime * 450))
        );
      }
      if (this.roundEffects.studioBlackout) {
        if (!fx.diplomaticImmunity && !fx.divineArmor) {
          fx.flashlight = true;
          fx.flashlightUntilMs = Math.max(
            fx.flashlightUntilMs || 0,
            Math.min(4000, Math.round(effTime * 400))
          );
        } else {
          this.ensureSeriesPlayerStats(p.id).defenses += 1;
        }
      }
      if (this.roundEffects.mirrorRoom) {
        if (!fx.diplomaticImmunity && !fx.divineArmor) {
          fx.mirrorRoomUntilMs = Math.min(7000, Math.round(effTime * 500));
        } else {
          this.ensureSeriesPlayerStats(p.id).defenses += 1;
        }
      }

      // clean_wipe em PREPARATION limpa após debuffs de Chefe/Sala!
      if (fx.cleanWipePending) {
        if (this.hasActiveDebuffForCleanWipe(fx)) {
          this.ensureSeriesPlayerStats(p.id).defenses += 1;
        }
        this.applyCleanWipeToEffects(fx);
      } else if (fx.mirrorRoomUntilMs > 0) {
        const displayed = this.getDisplayedQuestionForPlayer(p.id);
        if (displayed && NON_LATIN_LANGS.has(displayed.langCode)) {
          fx.mirrorRoomDegraded = true;
          fx.mirrorRoomOrder = [1, 0, 3, 2];
        }
      }

      if (fx.shaky) {
        const order = rngShuffle([0, 1, 2, 3], this.rng);
        if (order[0] === 0 && order[1] === 1 && order[2] === 2 && order[3] === 3) {
          [order[0], order[1]] = [order[1], order[0]];
        }
        fx.shakyOrder = order;
      }

      // Eliminação de opções em ordem estrita: supremeOracle -> oracle5050 -> xrayScan
      const eliminated = [];
      if (fx.supremeOracle) {
        for (const i of [0, 1, 2, 3]) {
          if (i !== correctIdx) eliminated.push(i);
        }
      }
      if (fx.oracle5050 && eliminated.length < 3) {
        const wrong = rngShuffle(
          [0, 1, 2, 3].filter(i => i !== correctIdx && !eliminated.includes(i)),
          this.rng
        );
        const take = Math.min(2, 3 - eliminated.length);
        eliminated.push(...wrong.slice(0, take));
      }
      if (fx.xrayScan && eliminated.length < 3) {
        const wrong = rngShuffle(
          [0, 1, 2, 3].filter(i => i !== correctIdx && !eliminated.includes(i)),
          this.rng
        );
        if (wrong.length > 0) {
          eliminated.push(wrong[0]);
        }
      }
      fx.eliminatedOptions = eliminated;

      // Palpite Falso (70% errada / 30% certa entre não-eliminadas; nunca se restar apenas 1 opção)
      if (fx.fakeHint) {
        const remaining = [0, 1, 2, 3].filter(i => !fx.eliminatedOptions.includes(i));
        if (remaining.length <= 1) {
          fx.fakeHintIndex = null;
        } else {
          const wrongRemaining = remaining.filter(i => i !== correctIdx);
          if (wrongRemaining.length > 0 && this.rng() < 0.7) {
            fx.fakeHintIndex = wrongRemaining[Math.floor(this.rng() * wrongRemaining.length)];
          } else {
            fx.fakeHintIndex = correctIdx;
          }
        }
      }

      // Sopro do Apresentador (pista calculada no idioma exibido ao jogador)
      if (fx.hostWhisper) {
        const displayed = this.getDisplayedQuestionForPlayer(p.id);
        fx.hostWhisperHint = this.computeHostWhisperHint(displayed.options, correctIdx, roomLang);
      }
    }

    this.phase = 'QUESTION';
    this.questionStartTime = Date.now();
    this.answers.clear();

    this.updateQuestionRoomTimer();
    this.broadcastState();
    this.botManager.scheduleQuestionAnswers();
  }

  updateQuestionRoomTimer() {
    if (this.phase !== 'QUESTION' || this.destroyed || this.paused) return;
    const activeUnanswered = Array.from(this.players.values()).filter(
      p => (p.connected || p.isBot) && (!this.show.final || this.show.final.includes(p.id)) && !this.answers.has(p.id)
    );

    if (activeUnanswered.length === 0) {
      this.finishQuestionPhase();
      return;
    }

    let maxAllowedSec = 0;
    for (const p of activeUnanswered) {
      const t = this.getEffectiveQuestionTime(this.getPlayerEffects(p.id));
      if (t > maxAllowedSec) maxAllowedSec = t;
    }

    const targetEndMs = this.questionStartTime + maxAllowedSec * 1000;
    const remainingMs = Math.max(0, targetEndMs - Date.now());
    this.setPhaseTimer(remainingMs / 1000, () => {
      if (this.phase === 'QUESTION') {
        this.finishQuestionPhase();
      }
    });
  }

  // ==================== AÇÕES SERVER-SIDE EM QUESTION ====================
  hitIce(playerId) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    if (this.phase !== 'QUESTION') return { error: 'Fora da fase de pergunta.' };
    const fx = this.getPlayerEffects(playerId);
    if (!fx.ice || fx.iceCleared) return { ok: true, iceHits: 5, iceCleared: true };

    const now = Date.now();
    if (fx.lastIceHitAt && now - fx.lastIceHitAt < 110) {
      return { error: 'Calma! Martele no ritmo humano!', iceHits: fx.iceHits, iceCleared: false };
    }
    fx.lastIceHitAt = now;
    fx.iceHits = Math.min(5, (fx.iceHits || 0) + 1);
    if (fx.iceHits >= 5) fx.iceCleared = true;
    this.broadcastState();
    return { ok: true, iceHits: fx.iceHits, iceCleared: fx.iceCleared };
  }

  clearInk(playerId) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    if (this.phase !== 'QUESTION') return { error: 'Fora da fase de pergunta.' };
    const fx = this.getPlayerEffects(playerId);
    if (!fx.ink || fx.inkCleared) return { ok: true, inkCleared: true };
    if (Date.now() - this.questionStartTime < 1200) {
      return { error: 'Esfregue a tinta primeiro!' };
    }
    fx.inkCleared = true;
    this.broadcastState();
    return { ok: true, inkCleared: true };
  }

  shooPigeon(playerId) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    if (this.phase !== 'QUESTION') return { error: 'Fora da fase de pergunta.' };
    const fx = this.getPlayerEffects(playerId);
    if (!fx.pigeon || fx.pigeonCleared) return { ok: true, pigeonHits: 3, pigeonCleared: true };

    const now = Date.now();
    if (fx.lastPigeonHitAt && now - fx.lastPigeonHitAt < 110) {
      return { error: 'Calma! Dê um tapinha de cada vez no pombo!', pigeonHits: fx.pigeonHits, pigeonCleared: false };
    }
    fx.lastPigeonHitAt = now;
    fx.pigeonHits = Math.min(3, (fx.pigeonHits || 0) + 1);
    if (fx.pigeonHits >= 3) fx.pigeonCleared = true;
    this.broadcastState();
    return { ok: true, pigeonHits: fx.pigeonHits, pigeonCleared: fx.pigeonCleared };
  }

  closePopup(playerId) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    if (this.phase !== 'QUESTION') return { error: 'Fora da fase de pergunta.' };
    const fx = this.getPlayerEffects(playerId);
    if (!fx.fakePopups || fx.popupsCleared) return { ok: true, popupsClosed: 3, popupsCleared: true };

    const now = Date.now();
    if (fx.lastPopupCloseAt && now - fx.lastPopupCloseAt < 110) {
      return { error: 'Calma! Feche uma janela por vez!', popupsClosed: fx.popupsClosed, popupsCleared: false };
    }
    fx.lastPopupCloseAt = now;
    fx.popupsClosed = Math.min(3, (fx.popupsClosed || 0) + 1);
    if (fx.popupsClosed >= 3) fx.popupsCleared = true;
    this.broadcastState();
    return { ok: true, popupsClosed: fx.popupsClosed, popupsCleared: fx.popupsCleared };
  }

  startSlowCharge(playerId, optionIndex) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    if (this.phase !== 'QUESTION') return { error: 'Fora da fase de pergunta.' };
    if (this.answers.has(playerId)) return { error: 'Você já respondeu.' };
    const player = this.players.get(playerId);

    const idx = optionIndex;
    if (!Number.isInteger(idx) || idx < 0 || idx > 3) {
      return { error: 'Alternativa inválida.' };
    }

    const fx = this.getPlayerEffects(playerId);
    if (!player.isBot) {
      if (fx.ice && !fx.iceCleared) return { error: '❄️ Quebre o gelo primeiro (5 toques)!' };
      if (fx.ink && !fx.inkCleared) return { error: '🦑 Limpe a tinta de lula antes!' };
      if (fx.pigeon && !fx.pigeonCleared) return { error: '🐦 Espante o pombo primeiro (3 tapinhas)!' };
      if (fx.fakePopups && !fx.popupsCleared) return { error: '⚠️ Feche os 3 pop-ups de vírus primeiro!' };
    }
    if (fx.eliminatedOptions.includes(idx)) {
      return { error: 'Esta alternativa já foi eliminada!' };
    }

    fx.slowChargeIndex = idx;
    fx.slowChargeStartedAt = Date.now();
    return { ok: true, optionIndex: idx, requiredMs: 1400 };
  }

  submitAnswer(playerId, optionIndex) {
    if (this.show.final && !this.show.final.includes(playerId)) return { error: 'Final' };
    const error = this.playerActionError(playerId);
    if (error) return { error };
    if (this.phase !== 'QUESTION') return { error: 'Fase de pergunta encerrada.' };
    if (this.answers.has(playerId)) return { error: 'Você já respondeu.' };
    const player = this.players.get(playerId);

    const idx = optionIndex;
    if (!Number.isInteger(idx) || idx < 0 || idx > 3) {
      return { error: 'Alternativa inválida.' };
    }

    const fx = this.getPlayerEffects(playerId);

    if (!player.isBot) {
      if (fx.ice && !fx.iceCleared) {
        return { error: '❄️ Quebre o gelo primeiro (5 toques)!' };
      }
      if (fx.ink && !fx.inkCleared) {
        return { error: '🦑 Limpe a tinta de lula antes de responder!' };
      }
      if (fx.pigeon && !fx.pigeonCleared) {
        return { error: '🐦 Espante o pombo primeiro (3 tapinhas)!' };
      }
      if (fx.fakePopups && !fx.popupsCleared) {
        return { error: '⚠️ Feche os 3 pop-ups de vírus antes de responder!' };
      }
    }

    if (fx.eliminatedOptions.includes(idx)) {
      return { error: 'Esta alternativa já foi eliminada!' };
    }

    const elapsedMs = Date.now() - this.questionStartTime;
    const maxAllowedMs = this.getEffectiveQuestionTime(fx) * 1000;
    if (elapsedMs > maxAllowedMs + 500) {
      return { error: 'Tempo esgotado!' };
    }

    if (fx.butterFingers && !fx.butterSlipped) {
      fx.butterSlipped = true;
      fx.slowChargeIndex = null;
      fx.slowChargeStartedAt = 0;
      this.broadcastState();
      return { ok: false, slipped: true };
    }

    if (fx.slowMotion && !player.isBot) {
      const sameIdx = fx.slowChargeIndex === idx && fx.slowChargeStartedAt > 0;
      const chargeElapsed = sameIdx ? Date.now() - fx.slowChargeStartedAt : 0;
      if (!sameIdx || chargeElapsed < 1400) {
        return { error: '🐌 Câmera Lenta! Aguarde 1,5s carregando na mesma alternativa!' };
      }
    }

    if (fx.secondChance && !fx.secondChanceUsed && idx !== this.currentQuestion.correctIndex) {
      fx.secondChanceUsed = true;
      fx.secondChanceWrongIndex = idx;
      if (!fx.eliminatedOptions.includes(idx)) {
        fx.eliminatedOptions.push(idx);
      }
      fx.slowChargeIndex = null;
      fx.slowChargeStartedAt = 0;
      this.broadcastState();
      return { ok: false, secondChanceTriggered: true, wrongIndex: idx };
    }

    this.answers.set(playerId, { optionIndex: idx, elapsedMs });
    this.broadcastState();

    this.finishQuestionIfEveryoneAnswered();
    return { ok: true };
  }

  finishQuestionIfEveryoneAnswered() {
    if (this.phase !== 'QUESTION' || this.paused) return;
    const activePlayers = Array.from(this.players.values()).filter(p => p.connected || p.isBot);
    if (activePlayers.length && activePlayers.every(p => this.answers.has(p.id))) {
      this.finishQuestionPhase();
    } else {
      this.updateQuestionRoomTimer();
    }
  }

  getBossPoolPoints() {
    const bossCfg = BALANCE.boss || {};
    const isFast = this.settings.preset === 'fast';
    const isInflation = this.isBossRound && this.currentBoss?.id === 'inflation_dragon';
    const ratio = isFast
      ? isInflation
        ? (bossCfg.fastInflationPoolRatio ?? 0.3)
        : (bossCfg.fastPoolRatio ?? 0.25)
      : isInflation
        ? (bossCfg.inflationPoolRatio ?? 0.4)
        : (bossCfg.standardPoolRatio ?? 0.35);
    return Math.round(this.settings.targetScore * ratio);
  }

  // ==================== FASE 4: REVELAÇÃO & LIQUIDAÇÃO ====================
  finishQuestionPhase() {
    if (this.phase !== 'QUESTION') return;
    this.clearPhaseTimer();
    this.botManager.clearTimers();
    this.paused = false;
    this.pausedRemainingMs = 0;
    this.pausedAt = null;
    if (this.questionStartTime) {
      this.roundPhaseDurationsMs.question = Math.max(0, Date.now() - this.questionStartTime);
    }

    this.phase = 'REVEAL';
    if (this.show.final) return settleFinal(this);
    this.show.revealAt = Date.now();
    const q = this.currentQuestion;
    const bossId = this.isBossRound ? this.currentBoss?.id : null;

    // 1. Apura preLeaderId, preBossLeader, correctPlayers e fastestCorrectId
    const preSorted = Array.from(this.players.values()).sort((a, b) => b.score - a.score);
    const preScores = new Map(preSorted.map(p => [p.id, p.score]));
    const preLeaderId =
      preSorted.length >= 2 && preSorted[0].score > preSorted[preSorted.length - 1].score
        ? preSorted[0].id
        : null;
    const preBossLeader =
      this.isBossRound && preSorted.length >= 2 && preSorted[0].score > preSorted[1].score
        ? preSorted[0]
        : null;

    const correctPlayers = Array.from(this.players.values()).filter(p => {
      const a = this.answers.get(p.id);
      return a !== undefined && a.optionIndex === q.correctIndex;
    });

    let fastestCorrectId = null;
    let bestEffectiveElapsed = Infinity;
    let bestRawElapsed = Infinity;
    for (const p of correctPlayers) {
      const rawElapsed = this.answers.get(p.id).elapsedMs;
      const pFx = this.getPlayerEffects(p.id);
      const effElapsed = pFx.timeFreeze ? Math.max(0, rawElapsed - 8000) : rawElapsed;
      if (
        effElapsed < bestEffectiveElapsed ||
        (effElapsed === bestEffectiveElapsed && rawElapsed < bestRawElapsed)
      ) {
        bestEffectiveElapsed = effElapsed;
        bestRawElapsed = rawElapsed;
        fastestCorrectId = p.id;
      }
    }

    const bossPool = this.isBossRound ? this.getBossPoolPoints() : 0;
    const bossCfg = BALANCE.boss || {};
    const activeBossPlayers = Array.from(this.players.values()).filter(
      p => p.connected || p.isBot
    ).length;
    const bossQuorum = Math.min(
      bossCfg.maxQuorum ?? 3,
      Math.max(1, Math.ceil(activeBossPlayers * (bossCfg.quorumRatio ?? 0.5)))
    );
    const bossDefeated = Boolean(this.isBossRound && correctPlayers.length >= bossQuorum);
    const bossSoloCap = Math.round(
      this.settings.targetScore * (bossCfg.soloShareCapRatio ?? 0.15)
    );
    const bossDefeatedSoloCap = Math.round(
      this.settings.targetScore * (bossCfg.defeatedShareCapRatio ?? 0.22)
    );
    const maxSpeedBonus =
      bossId === 'deadline_octopus' ? 160 : this.isBossRound ? 80 : 40;
    const privateOwnerId = this.roundEffects.privateShowOwnerId;
    const globalTimeBombMult = this.roundEffects.timeBomb
      ? this.isBossRound
        ? 1.5
        : 2.0
      : 1.0;

    const roundDeltaMap = new Map(); // playerId -> delta líquido antes da rotação/aplicação
    for (const p of this.players.values()) {
      roundDeltaMap.set(p.id, 0);
    }

    const breakdownByPlayerId = new Map();
    const stolenEvents = [];
    const lionTaxRestitution = new Map();

    // 2. Liquidação individual de cada jogador
    for (const player of this.players.values()) {
      const ans = this.answers.get(player.id);
      const fx = this.getPlayerEffects(player.id);
      const isCorrect = ans !== undefined && ans.optionIndex === q.correctIndex;
      const notes = [];
      let roundDelta = 0;

      if (!isCorrect && fx.riggedJudge && (player.connected || player.isBot)) {
        // Juiz Comprado: transforma erro em meio-acerto (50% base), zera multas e winStreak, preserva correctStreak
        player.winStreak = 0;
        player.missStreak = 0;
        const baseShare = this.isBossRound
          ? bossPool / Math.max(1, correctPlayers.length + 1)
          : 100;
        const earned = Math.round(baseShare * 0.5);
        roundDelta += earned;
        notes.push(`⚖️ Juiz Comprado (+${earned})`);
      } else if (isCorrect) {
        const wasUnderdog = this.isPlayerUnderdog(player);
        player.missStreak = 0;
        player.correctStreak = (player.correctStreak || 0) + 1;
        this.ensureSeriesPlayerStats(player.id).totalCorrect += 1;

        if (player.id === fastestCorrectId) {
          player.winStreak = (player.winStreak || 0) + 1;
        } else {
          player.winStreak = 0;
        }

        // Base de pontos
        let playerBasePoints = 100;
        if (this.isBossRound) {
          if (!bossDefeated) {
            const rawShare = Math.round(bossPool / Math.max(1, correctPlayers.length));
            playerBasePoints = Math.min(rawShare, bossSoloCap);
          } else if (bossId === 'sudden_judge' && correctPlayers.length >= 2) {
            playerBasePoints =
              player.id === fastestCorrectId
                ? Math.round(bossPool * 0.65)
                : Math.round((bossPool * 0.35) / (correctPlayers.length - 1));
          } else {
            const rawShare = Math.round(bossPool / Math.max(1, correctPlayers.length));
            playerBasePoints =
              correctPlayers.length === 1 ? Math.min(rawShare, bossDefeatedSoloCap) : rawShare;
          }
        }

        // Velocidade
        const effectiveElapsedMs = fx.timeFreeze
          ? Math.max(0, ans.elapsedMs - 8000)
          : ans.elapsedMs;
        const playerMaxMs = this.getEffectiveQuestionTime(fx) * 1000;
        const speedRatio = Math.max(0, 1 - effectiveElapsedMs / playerMaxMs);
        let speedBonus = Math.round(speedRatio * maxSpeedBonus);

        // Show Privado: dono 2x velocidade; rivais não-imunes ficam com speedBonus=0 e winStreak=0
        const inPrivateShadow =
          Boolean(privateOwnerId) &&
          player.id !== privateOwnerId &&
          !fx.diplomaticImmunity &&
          !fx.divineArmor;

        if (privateOwnerId && player.id === privateOwnerId) {
          speedBonus *= 2;
        } else if (inPrivateShadow) {
          speedBonus = 0;
          player.winStreak = 0;
        }

        // Streak em Chamas
        let streakBonus = 0;
        if (player.winStreak >= 2) {
          streakBonus = Math.min(60, (player.winStreak - 1) * 20);
          notes.push(`🔥 1º Mais Rápido x${player.winStreak} (+${streakBonus})`);
        }

        if (this.isBossRound) {
          if (!bossDefeated) {
            notes.push(
              `${this.currentBoss?.emoji || '🐉'} Resistiu ao Chefe (${correctPlayers.length}/${bossQuorum} · +${playerBasePoints})`
            );
          } else if (bossId === 'sudden_judge' && correctPlayers.length >= 2) {
            notes.push(
              player.id === fastestCorrectId
                ? `⚖️ Juiz: 65% do Pote (${playerBasePoints})!`
                : `⚖️ Juiz: fatia 35% (${playerBasePoints})`
            );
          } else {
            notes.push(
              correctPlayers.length === 1
                ? `${this.currentBoss?.emoji || '🐉'} LEVOU O POTE (${playerBasePoints})!`
                : `${this.currentBoss?.emoji || '🐉'} Pote ${bossPool} ÷ ${correctPlayers.length}`
            );
          }
        }

        // Multiplicador único exclusivo sobre (base + speed + streak)
        let cardMult = 1.0;
        if (fx.tripleOrNothing) {
          cardMult = this.isBossRound ? 2.0 : 3.0;
        } else if (fx.doublePoints) {
          cardMult = this.isBossRound ? 1.5 : 2.0;
        } else if (fx.hotStreak) {
          cardMult = this.isBossRound ? 1.25 : 1.5;
        }
        const effectiveMult = Math.max(cardMult, globalTimeBombMult);

        let earned = Math.round((playerBasePoints + speedBonus + streakBonus) * effectiveMult);
        if (effectiveMult > 1) {
          notes.push(
            fx.tripleOrNothing
              ? `👑 ${effectiveMult}X!`
              : fx.hotStreak && effectiveMult < 2
                ? `🔥 ${effectiveMult}X!`
                : `⚡ ${effectiveMult}X!`
          );
        }

        // Bônus flat pós-multiplicador
        if (bossId === 'casino_tycoon') {
          earned += 50;
          notes.push('🎰 Ficha VIP (+50)');
        }
        if (
          bossId === 'purple_owl' &&
          this.roundEffects.bossLanguage &&
          !fx.diplomaticImmunity &&
          !fx.divineArmor &&
          !fx.bossLanguageCleansed
        ) {
          earned += 50;
          notes.push('🦉 Ofensiva Mantida (+50)');
        }
        if (fx.quickBonus > 0) {
          earned += fx.quickBonus;
          notes.push(`🚀 +${fx.quickBonus}`);
        }
        if (fx.highRoller && effectiveElapsedMs <= 4000) {
          earned += 150;
          notes.push('🎰 Aposta Alta (+150)');
        }
        if (this.roundEffects.moneyRain) {
          earned += 100;
          notes.push('💸 Chuva de Dinheiro (+100)');
        }
        if (fx.directorBonus > 0) {
          earned += fx.directorBonus;
          notes.push(`🎬 Diretor (+${fx.directorBonus})`);
        }
        if (privateOwnerId && player.id === privateOwnerId) {
          earned += 75;
          notes.push('🎤 Show Privado (+75)');
        }
        if (!fx.hotStreak) {
          const priorCorrectStreak = player.correctStreak - 1;
          const { thresholds, bonuses } = BALANCE.streakBonus;
          let correctStreakBonus = 0;
          for (let i = 0; i < thresholds.length; i += 1) {
            if (priorCorrectStreak >= thresholds[i]) {
              correctStreakBonus = bonuses[i] ?? correctStreakBonus;
            }
          }
          if (correctStreakBonus > 0) {
            earned += correctStreakBonus;
            notes.push(`🔥 Sequência x${player.correctStreak} (+${correctStreakBonus})`);
          }
        }

        const underdogBonus = BALANCE.underdog?.correctBonus ?? 0;
        if (wasUnderdog && underdogBonus > 0) {
          earned += underdogBonus;
          notes.push(`🛟 Virada do Lanterna (+${underdogBonus})`);
        }
        const accCfg = BALANCE.lateGameAcceleration?.[this.settings.preset || 'standard'];
        if (accCfg) {
          const lateBonus =
            this.round >= accCfg.escalateRound
              ? accCfg.escalatedBonus
              : this.round >= accCfg.startRound
                ? accCfg.flatBonus
                : 0;
          if (lateBonus > 0) {
            earned += lateBonus;
            notes.push(`⚡ Reta Final (+${lateBonus})`);
          }
        }

        // Leão do IR -> point_tax -> legend_royal_leech / point_thief
        if (
          bossId === 'tax_lion' &&
          player.id === preLeaderId &&
          !fx.diplomaticImmunity &&
          !fx.divineArmor
        ) {
          const otherCorrect = correctPlayers.filter(p => p.id !== player.id);
          if (otherCorrect.length > 0) {
            const tax = Math.round(earned * 0.3);
            earned -= tax;
            const share = Math.round(tax / otherCorrect.length);
            for (const other of otherCorrect) {
              lionTaxRestitution.set(other.id, (lionTaxRestitution.get(other.id) || 0) + share);
            }
            notes.push(`🦁 -${tax} IR (30% restituídos)`);
            stolenEvents.push(
              `🦁 LEÃO DO IR! ${tax} PTS do líder ${player.name} foram restituídos aos outros acertadores!`
            );
          } else {
            const tax = Math.round(earned * 0.15);
            earned -= tax;
            notes.push(`🦁 -${tax} pro Tesouro (15%)`);
          }
        }

        if (fx.pointTax && earned > 0) {
          const tax = Math.round(earned * 0.25);
          earned -= tax;
          notes.push(`🧾 -${tax} Imposto (-25%)`);
        }

        if (fx.royalLeeches && fx.royalLeeches.length > 0) {
          const validLeeches = fx.royalLeeches
            .map(id => this.players.get(id))
            .filter(t => t && t.id !== player.id);
          if (validLeeches.length > 0 && earned > 0) {
            const perLeech = Math.round(earned / validLeeches.length);
            for (const leech of validLeeches) {
              roundDeltaMap.set(leech.id, (roundDeltaMap.get(leech.id) || 0) + perLeech);
              stolenEvents.push(
                `🧛 SANGUESSUGA REAL! ${leech.name} drenou 100% (${perLeech} PTS) de ${player.name}!`
              );
            }
            notes.push(`🧛 -${earned} drenados`);
            earned = 0;
          }
        } else if (fx.pointThieves.length > 0 && earned > 0) {
          const validThieves = fx.pointThieves
            .map(id => this.players.get(id))
            .filter(t => t && t.id !== player.id);
          if (validThieves.length > 0) {
            const totalStolen = Math.round(earned * 0.5);
            const perThief = Math.round(totalStolen / validThieves.length);
            earned -= totalStolen;
            for (const thief of validThieves) {
              roundDeltaMap.set(thief.id, (roundDeltaMap.get(thief.id) || 0) + perThief);
              stolenEvents.push(`🦹 ${thief.name} roubou ${perThief} PTS de ${player.name}!`);
            }
            notes.push(`🦹 -${totalStolen} roubados`);
          }
        }

        roundDelta += earned;
      } else {
        // Errou (sem riggedJudge)
        player.winStreak = 0;
        player.correctStreak = 0;

        if (!player.connected && !player.isBot) {
          notes.push('📡 Desconectado (imune)');
        } else {
          player.missStreak = (player.missStreak || 0) + 1;
          let penalty = 0;
          if (this.roundEffects.suddenDeath) {
            if (!fx.diplomaticImmunity && !fx.divineArmor) {
              penalty += 150;
              notes.push('💀 Morte Súbita');
            } else {
              this.ensureSeriesPlayerStats(player.id).defenses += 1;
            }
          }
          if (this.isBossRound) {
            const rawBossPenalty = Math.max(
              50,
              Math.round(
                this.settings.targetScore *
                  (bossId === 'inflation_dragon'
                    ? (bossCfg.inflationPenaltyRatio ?? 0.1)
                    : (bossCfg.penaltyRatio ?? 0.075))
              )
            );
            const availableForBoss = Math.max(0, player.score - penalty);
            const bossPenalty = Math.min(rawBossPenalty, availableForBoss);
            if (bossPenalty > 0) {
              penalty += bossPenalty;
              notes.push(`${this.currentBoss?.emoji || '🐉'} Golpe do Chefe (-${bossPenalty})`);
            } else {
              notes.push(`${this.currentBoss?.emoji || '🐉'} Poupado do Golpe (piso 0)`);
            }
          }
          if (fx.tripleOrNothing) {
            penalty += 150;
            notes.push('👑 Triplo ou Nada (-150)');
          }

          if (fx.errorInsurance) {
            if (penalty > 0) {
              penalty = 0;
              notes.push('🛟 Seguro salvou!');
            } else if (bossId === 'casino_tycoon') {
              notes.push('🛟 Seguro salvou carta!');
            }
          } else if (bossId === 'casino_tycoon' && !fx.handLock) {
            const normalIndices = player.hand
              .map((c, idx) => (!c.isLegendary ? idx : -1))
              .filter(idx => idx !== -1);
            if (normalIndices.length > 0) {
              const dropIdx = normalIndices[Math.floor(this.rng() * normalIndices.length)];
              const [dropped] = player.hand.splice(dropIdx, 1);
              this.deck.discard(dropped);
              notes.push(`🎰 Perdeu ${dropped.emoji} ${dropped.name}`);
            }
          } else if (bossId === 'casino_tycoon' && fx.handLock) {
            this.ensureSeriesPlayerStats(player.id).defenses += 1;
            notes.push('🧱 Selo protegeu mão!');
          }

          roundDelta -= penalty;

          if (fx.royalLeeches && fx.royalLeeches.length > 0) {
            for (const leechId of fx.royalLeeches) {
              const leech = this.players.get(leechId);
              if (leech && leech.id !== player.id) {
                roundDeltaMap.set(leech.id, (roundDeltaMap.get(leech.id) || 0) + 50);
                stolenEvents.push(
                  `🧛 SANGUESSUGA REAL! ${player.name} errou e ${leech.name} ganhou +50 PTS garantidos!`
                );
              }
            }
          }
        }
      }

      roundDeltaMap.set(player.id, (roundDeltaMap.get(player.id) || 0) + roundDelta);

      breakdownByPlayerId.set(player.id, {
        playerId: player.id,
        name: player.name,
        emoji: player.emoji,
        answered: ans !== undefined,
        optionIndex: ans ? ans.optionIndex : null,
        isCorrect,
        riggedSaved: !isCorrect && fx.riggedJudge && (player.connected || player.isBot),
        delta: 0,
        newScore: player.score,
        notes
      });
    }

    // 3. Soma restituição do Leão do IR
    if (lionTaxRestitution.size > 0) {
      for (const [pid, bonus] of lionTaxRestitution.entries()) {
        if (this.players.has(pid)) {
          roundDeltaMap.set(pid, (roundDeltaMap.get(pid) || 0) + bonus);
          const entry = breakdownByPlayerId.get(pid);
          if (entry) entry.notes.push(`🦁 Restituição +${bonus}`);
        }
      }
    }

    // 4. Cadeira Musical (rotaciona roundDelta em 1 assento entre ativos conectados não-imunes)
    if (this.roundEffects.musicalChairs) {
      const eligible = Array.from(this.players.values()).filter(p => {
        if (!p.connected && !p.isBot) return false;
        const pFx = this.getPlayerEffects(p.id);
        return !pFx.diplomaticImmunity && !pFx.divineArmor && !pFx.vipBunker;
      });
      if (eligible.length >= 2) {
        const snapshot = eligible.map(p => roundDeltaMap.get(p.id) || 0);
        for (let i = 0; i < eligible.length; i++) {
          const recipient = eligible[i];
          const sourceDelta = snapshot[(i - 1 + eligible.length) % eligible.length];
          const recipientFx = this.getPlayerEffects(recipient.id);
          const recipientEntry = breakdownByPlayerId.get(recipient.id);
          const protectedWrong =
            recipientEntry && !recipientEntry.isCorrect && recipientFx.errorInsurance;
          const finalTransferred =
            protectedWrong && sourceDelta < 0 ? 0 : sourceDelta;

          roundDeltaMap.set(recipient.id, finalTransferred);
          if (recipientEntry) {
            recipientEntry.notes.push(`🪑 Cadeira Musical (${finalTransferred >= 0 ? '+' : ''}${finalTransferred})`);
          }
        }
        stolenEvents.push('🪑 CADEIRA MUSICAL! Os pontos da rodada giraram 1 assento no pódio!');
      }
    }

    // 5. Aplica score final e atualiza breakdown
    const breakdown = [];
    for (const player of this.players.values()) {
      const finalDelta = roundDeltaMap.get(player.id) || 0;
      player.score += finalDelta;
      if (player.score >= 0) player.inDebt = false;
      if ((player.connected || player.isBot) && player.inDebt) {
        this.ensureSeriesPlayerStats(player.id).debtRounds += 1;
      }
      const entry = breakdownByPlayerId.get(player.id);
      if (entry) {
        entry.delta = finalDelta;
        entry.newScore = player.score;
        breakdown.push(entry);
      }
    }

    if (fastestCorrectId) {
      this.ensureSeriesPlayerStats(fastestCorrectId).speedWins += 1;
    }
    if (this.isBossRound) {
      if (bossDefeated) {
        this.bossesDefeatedCount += 1;
        for (const cp of correctPlayers) {
          this.ensureSeriesPlayerStats(cp.id).bossKills += 1;
        }
      }
    }

    const bossLeaderId =
      preBossLeader && preSorted.slice(1).every(rival => rival.score < preBossLeader.score)
        ? preBossLeader.id
        : null;

    const roomResolved = this.questionBank.resolveQuestionForLanguage(q, this.getRoomLanguage());
    this.lastReveal = {
      correctIndex: q.correctIndex,
      correctText: roomResolved?.options?.[q.correctIndex] ?? q.options[q.correctIndex],
      breakdown,
      stolenEvents,
      bossLeaderId,
      bossDefeated: Boolean(this.isBossRound && bossDefeated),
      bossQuorum: this.isBossRound ? bossQuorum : 0
    };

    // Progressão de mão por rodada (até freeHandCap; 5ª vaga fica exclusiva do Mercador) e recarga de emergência em chaos_total_63
    const handCfg = this.getHandProgressionConfig();
    if (this._lastHandProgressionRound !== this.round) {
      if (handCfg.cardsPerRound > 0) {
        this._lastHandProgressionRound = this.round;
        for (const p of this.players.values()) {
          const normalCount = p.hand.filter(c => !c.isLegendary).length;
          const roomForFree = Math.max(0, handCfg.freeHandCap - normalCount);
          const toDraw = Math.min(handCfg.cardsPerRound, roomForFree);
          if (toDraw > 0) {
            p.hand.push(...this.deck.draw(toDraw));
          }
        }
      } else if (
        handCfg.emergencyRefillThreshold > 0 &&
        this.round % (handCfg.emergencyRefillInterval || 2) === 0
      ) {
        this._lastHandProgressionRound = this.round;
        for (const p of this.players.values()) {
          const normalCount = p.hand.filter(c => !c.isLegendary).length;
          if (normalCount <= handCfg.emergencyRefillThreshold) {
            p.hand.push(...this.deck.draw(1));
          }
        }
      }
    }

    // Verifica avanço de Ato (Escada de Cartas)
    if (!this.demo) this.checkActAdvance();

    // Atualiza métricas por partida (para precisão real no Leaderboard sem dupla contagem na Copa)
    const correctIdSet = new Set(correctPlayers.map(cp => cp.id));
    for (const p of this.players.values()) {
      if (this.answers.has(p.id)) {
        p.matchAnswered = (p.matchAnswered || 0) + 1;
      }
      if (correctIdSet.has(p.id)) {
        p.matchCorrect = (p.matchCorrect || 0) + 1;
        p.matchBestStreak = Math.max(p.matchBestStreak || 0, p.correctStreak || 0);
      }
    }

    // 6. Avalia Match Point / Vitória apenas no REVEAL do Quiz
    const requireQuizClose =
      this.settings.deckMode === 'ladder' || this.settings.deckMode === 'classic_18';
    const reachedTarget = Array.from(this.players.values())
      .filter(p => {
        if (p.score < this.settings.targetScore) return false;
        if (requireQuizClose && (preScores.get(p.id) || 0) >= this.settings.targetScore) {
          return correctIdSet.has(p.id);
        }
        return true;
      })
      .sort((a, b) => b.score - a.score);

    const hasUniqueWinner =
      reachedTarget.length === 1 ||
      (reachedTarget.length > 1 && reachedTarget[0].score > reachedTarget[1].score);

    recordRound(this, preScores, correctPlayers);
    const winner = this.settings.teams ? winningTeam(this) : (hasUniqueWinner ? reachedTarget[0] : null);
    const resolvedSegment = this.demo || winner ? 'none' : this.resolveRoundSegment(this.round);
    this.roundResolvedForSegment = this.round;

    const activePlayersForTelemetry = Array.from(this.players.values()).filter(
      p => p.connected || p.isBot
    );
    const activeTotal = Math.max(1, activePlayersForTelemetry.length);
    const answeredCount = activePlayersForTelemetry.filter(p => this.answers.has(p.id)).length;
    const correctActiveCount = activePlayersForTelemetry.filter(p => {
      const a = this.answers.get(p.id);
      return a !== undefined && a.optionIndex === q.correctIndex;
    }).length;
    const roundCorrectRatio = correctActiveCount / activeTotal;
    const adaptiveWindow = BALANCE.adaptiveDifficulty?.windowRounds ?? 5;
    this.recentRoundAccuracies.push(roundCorrectRatio);
    if (this.recentRoundAccuracies.length > adaptiveWindow) {
      this.recentRoundAccuracies.shift();
    }
    const maxPlayerStreak = activePlayersForTelemetry.reduce(
      (best, p) => Math.max(best, p.correctStreak || 0),
      0
    );
    this.difficultyDirector.recordRound({
      correctRatio: roundCorrectRatio,
      maxPlayerStreak,
      questionDifficulty: q.difficulty,
      isBoss: Boolean(this.isBossRound)
    });

    if (!this.demo) track('round_completed', {
      room_id: this.roomId,
      match_index: this.matchIndex,
      round: this.round,
      act: this.currentAct,
      is_boss: Boolean(this.isBossRound),
      segment: resolvedSegment,
      answered_ratio: Number((answeredCount / activeTotal).toFixed(3)),
      correct_ratio: Number((correctActiveCount / activeTotal).toFixed(3)),
      cards_played: this.roundCardsPlayed,
      phase_durations_ms: { ...this.roundPhaseDurationsMs, reveal: 8000 },
      ended_by_ready: Boolean(this.prepEndedByReady)
    });

    this.revealContinuation = () => {
      if (this.destroyed || this.phase !== 'REVEAL') return;
      this.revealContinuation = null;
      this.show.stats.revealMs += Math.max(0, Date.now() - this.show.revealAt);
      this.show.stats.reveals++;
      if (this.demo) {
        if (this.round < 3) return this.startPreparationPhase();
        const best = Math.max(...Array.from(this.players.values(), p => p.score));
        const leaders = [...this.players.values()].filter(p => p.score === best);
        return this.finishGame(leaders.length === 1 ? leaders[0] : { id: null, score: best, tied: true });
      }
      if (winner) {
        if (this.settings.grandFinal && !this.settings.teams) {
          const leaders = [...this.players.values()].filter(p => p.connected || p.isBot)
            .sort((a,b) => b.score - a.score);
          if (leaders[0]?.id === winner.id && leaders[1]?.score >= this.settings.targetScore * 0.9) {
            return startFinal(this, leaders.slice(0, 2));
          }
        }
        this.finishGame(winner);
      } else if (resolvedSegment === 'merchant') {
        this.startMerchantPhase();
      } else if (resolvedSegment === 'legendary') {
        const eventType = this.pickLegendaryEvent();
        this.lastLegendaryEvent = eventType;
        this.miniGame.startMiniGame({
          type: eventType,
          nextPhase: 'PREPARATION',
          triggeredBy: 'LEGENDARY_EVENT'
        });
      } else if (resolvedSegment === 'duel') {
        this.startDuelMoment();
      } else {
        this.startPreparationPhase();
      }
    };

    this.setPhaseTimer(this.demo ? 4 : 8, this.revealContinuation);
    this.broadcastState();
  }

  checkActAdvance() {
    if (this.settings.deckMode !== 'ladder' || this.currentAct >= 3) return null;
    const prevAct = this.currentAct;
    const targetScore = this.settings.targetScore || 2000;
    const maxScore = Math.max(0, ...Array.from(this.players.values(), p => p.score));
    const anyMatchPoint = Array.from(this.players.values()).some(p => p.score >= targetScore);

    const addedNormalIds = [];
    const addedLegendaryIds = [];

    const actRounds = getActRoundThresholds(this.settings.preset || 'standard');

    if (
      this.currentAct < 2 &&
      (this.round >= actRounds.act2Round ||
        maxScore >= targetScore * BALANCE.actThresholds.act2ScoreRatio)
    ) {
      this.currentAct = 2;
      this.maxActReached = Math.max(this.maxActReached, 2);
      const tier2Allowed = CARD_TIERS.filter(
        t => t.tier === 'tier_2_tactical' && isTierPackageUnlocked(t.unlock_package, this.settings)
      ).map(t => t.id);
      const newlyAdded = this.deck.expandPool(tier2Allowed, LEGENDARY_CORE_IDS);
      addedNormalIds.push(...newlyAdded);
      addedLegendaryIds.push(...LEGENDARY_CORE_IDS);
    }

    if (
      this.currentAct < 3 &&
      (this.round >= actRounds.act3Round ||
        maxScore >= targetScore * BALANCE.actThresholds.act3ScoreRatio ||
        anyMatchPoint)
    ) {
      this.currentAct = 3;
      this.maxActReached = Math.max(this.maxActReached, 3);
      const tier3Allowed = CARD_TIERS.filter(
        t => t.tier === 'tier_3_chaos_master' && isTierPackageUnlocked(t.unlock_package, this.settings)
      ).map(t => t.id);
      const newlyAdded = this.deck.expandPool(tier3Allowed, LEGENDARY_CHAOS_IDS);
      addedNormalIds.push(...newlyAdded);
      addedLegendaryIds.push(...LEGENDARY_CHAOS_IDS);
    }

    if (this.currentAct !== prevAct) {
      const newCardIds = [...addedNormalIds, ...addedLegendaryIds];
      this.actUnlocked = { act: this.currentAct, newCardIds };
      this.pushFeed(
        this.currentAct === 3
          ? '🔥 MODO CAOS TOTAL! Ato 3 desbloqueado — novas cartas caóticas entraram no baralho!'
          : '⚡ NÍVEL DE CAOS 2 DESBLOQUEADO! Novas cartas táticas entraram no baralho!',
        'chaos'
      );
      return this.actUnlocked;
    }
    return null;
  }

  getSegmentSimState(includeOverride = false) {
    return {
      preset: this.settings.preset,
      bossInterval: this.settings.bossInterval,
      merchantInterval: this.settings.merchantInterval,
      duelInterval: PRESETS[this.settings.preset]?.duelInterval ?? 3,
      deckMode: this.settings.deckMode,
      currentAct: this.currentAct,
      nextLegendaryEventRound: this.phase === 'LOBBY' ? undefined : this.nextLegendaryEventRound,
      nextDuelMomentRound: this.phase === 'LOBBY' ? undefined : this.nextDuelMomentRound,
      pendingSegments: [...this.pendingSegments],
      activePlayerCount: Array.from(this.players.values()).filter(p => p.connected || p.isBot).length,
      ...(includeOverride ? { isBossRoundOverride: this.isBossRound } : {})
    };
  }

  resolveRoundSegment(round = this.round) {
    const out = stepRoundSegment(this.getSegmentSimState(true), round);
    this.pendingSegments = [...out.nextState.pendingSegments];
    this.nextLegendaryEventRound = out.nextState.nextLegendaryEventRound;
    this.nextDuelMomentRound = out.nextState.nextDuelMomentRound;
    return out.postRevealSegment;
  }

  // ==================== EVENTOS LENDÁRIOS & MOMENTO DE DUELO ====================
  shouldTriggerLegendaryEvent() {
    if (this.settings.preset === 'fast' || this.nextLegendaryEventRound === null) return false;
    if (this.settings.deckMode === 'ladder' && this.currentAct < 2) return false;
    if (this.isBossRound) return false;
    return this.round >= this.nextLegendaryEventRound || this.pendingSegments.includes('legendary');
  }

  pickLegendaryEvent() {
    const activeCount = Array.from(this.players.values()).filter(p => p.connected || p.isBot).length;
    const isEven = activeCount % 2 === 0;

    const pool = isEven
      ? [
          { type: 'rps_md3', weight: 40 },
          { type: 'range_ball', weight: 20 },
          { type: 'blind_clock', weight: 20 },
          { type: 'bomb_vaults', weight: 20 }
        ]
      : [
          { type: 'lowest_unique', weight: 35 },
          { type: 'range_ball', weight: 22 },
          { type: 'blind_clock', weight: 22 },
          { type: 'bomb_vaults', weight: 21 }
        ];

    const filtered = pool.filter(item => item.type !== this.lastLegendaryEvent);
    const totalWeight = filtered.reduce((acc, item) => acc + item.weight, 0);
    let r = this.rng() * totalWeight;
    for (const item of filtered) {
      r -= item.weight;
      if (r <= 0) return item.type;
    }
    return filtered[0].type;
  }

  awardLegendaryCard(playerId) {
    const player = this.players.get(playerId);
    if (!player) return null;
    const newCard = this.deck.drawLegendary();
    let convertedOld = false;

    const existingIdx = player.hand.findIndex(c => c.isLegendary);
    if (existingIdx !== -1) {
      player.hand.splice(existingIdx, 1);
      player.score += 100;
      if (player.score >= 0) player.inDebt = false;
      convertedOld = true;
    }

    player.hand.push(newCard);
    return { card: newCard, convertedOld };
  }

  getDuelMomentInterval() {
    return PRESETS[this.settings.preset]?.duelInterval ?? 3;
  }

  shouldTriggerDuelMoment() {
    const activePlayers = Array.from(this.players.values()).filter(p => p.connected || p.isBot);
    if (activePlayers.length < 2) return false;
    if (this.isBossRound || this.shouldTriggerLegendaryEvent()) return false;
    return (
      this.pendingSegments.includes('duel') ||
      (this.nextDuelMomentRound !== null && this.round >= this.nextDuelMomentRound)
    );
  }

  pickDuelMomentType(activeCount) {
    const pool =
      activeCount <= 2
        ? ['odd_or_even', 'tic_tac_toe']
        : ['odd_or_even', 'tic_tac_toe', 'two_or_one'];
    const filtered = pool.filter(t => t !== this.lastDuelMomentType);
    const choices = filtered.length > 0 ? filtered : pool;
    return choices[Math.floor(this.rng() * choices.length)];
  }

  selectDuelists(activePlayers) {
    // 1. Candidato A: menor duelCount (leve preferência a quem não está em inDebt)
    const minDuelA = Math.min(...activePlayers.map(p => p.duelCount || 0));
    const poolA = activePlayers.filter(p => (p.duelCount || 0) === minDuelA);
    const nonDebtA = poolA.filter(p => !p.inDebt);
    const finalPoolA = nonDebtA.length > 0 ? nonDebtA : poolA;
    const candA = finalPoolA[Math.floor(this.rng() * finalPoolA.length)];

    // 2. Candidato B: menor duelCount entre os demais, depois menor |A.score - B.score|
    const others = activePlayers.filter(p => p.id !== candA.id);
    const minDuelB = Math.min(...others.map(p => p.duelCount || 0));
    const poolB = others.filter(p => (p.duelCount || 0) === minDuelB);
    const minDiff = Math.min(...poolB.map(p => Math.abs(p.score - candA.score)));
    const closestB = poolB.filter(p => Math.abs(p.score - candA.score) === minDiff);
    const candB = closestB[Math.floor(this.rng() * closestB.length)];

    // 3. Menor score assume challengerId (empate: 50/50)
    let challenger;
    let defender;
    if (candA.score < candB.score) {
      challenger = candA;
      defender = candB;
    } else if (candB.score < candA.score) {
      challenger = candB;
      defender = candA;
    } else if (this.rng() < 0.5) {
      challenger = candA;
      defender = candB;
    } else {
      challenger = candB;
      defender = candA;
    }

    challenger.duelCount = (challenger.duelCount || 0) + 1;
    defender.duelCount = (defender.duelCount || 0) + 1;

    return { challenger, defender };
  }

  startDuelMoment(forcedType = null) {
    const activePlayers = Array.from(this.players.values()).filter(p => p.connected || p.isBot);
    if (activePlayers.length < 2) {
      this.startPreparationPhase();
      return;
    }

    const type = forcedType || this.pickDuelMomentType(activePlayers.length);
    const resolvedType = activePlayers.length < 3 && type === 'two_or_one' ? 'odd_or_even' : type;

    this.lastDuelMomentType = resolvedType;
    this.nextDuelMomentRound = this.round + this.getDuelMomentInterval();

    if (resolvedType === 'two_or_one') {
      this.lastDuelMoment = {
        round: this.round,
        type: 'two_or_one',
        challengerId: null,
        defenderId: null
      };
      this.pushFeed('⚔️ MOMENTO DE DUELO! Mesa do 2 ou 1 aberta para toda a sala!', 'chaos');
      this.miniGame.startMiniGame({
        type: 'two_or_one',
        nextPhase: 'PREPARATION',
        triggeredBy: 'DUEL_MOMENT'
      });
      return;
    }

    const { challenger, defender } = this.selectDuelists(activePlayers);
    this.lastDuelMoment = {
      round: this.round,
      type: resolvedType,
      challengerId: challenger.id,
      defenderId: defender.id
    };
    const label = resolvedType === 'tic_tac_toe' ? 'Jogo da Velha Relâmpago' : 'Ímpar ou Par';
    this.pushFeed(
      `⚔️ MOMENTO DE DUELO! ${challenger.emoji} ${challenger.name} vs ${defender.emoji} ${defender.name} no ${label}!`,
      'chaos'
    );
    this.miniGame.startMiniGame({
      type: resolvedType,
      challengerId: challenger.id,
      defenderId: defender.id,
      nextPhase: 'PREPARATION',
      triggeredBy: 'DUEL_MOMENT'
    });
  }

  // ==================== FASE 5: O MERCADOR MISTERIOSO (+ TAB TIGRINHO) ====================
  startMerchantPhase() {
    this.clearPhaseTimer();
    this.botManager.clearTimers();

    this.phase = 'MERCHANT';
    this.merchantAutoClosing = false;
    this.merchantInflation = this.inflationPending ? 2 : 1;
    this.inflationPending = false;
    this.merchantStock = this.deck.generateMerchantStock(4, this.merchantInflation);
    this.miniGame.initTigrinho();

    this.setPhaseTimer(25, () => this.startPreparationPhase());
    this.broadcastState();
    this.botManager.scheduleMerchantBuys();
  }

  checkMerchantAutoClose({ broadcast = true } = {}) {
    if (this.destroyed || this.phase !== 'MERCHANT' || this.paused) return false;
    if (
      this.merchantStock.length > 0 &&
      this.merchantStock.every(s => s.sold) &&
      !this.miniGame.hasPendingTigrinhoSpin()
    ) {
      if (!this.merchantAutoClosing) {
        this.merchantAutoClosing = true;
        this.setPhaseTimer(2, () => this.startPreparationPhase(), { preserveReady: true });
        if (broadcast) this.broadcastState();
      }
      return true;
    }
    return false;
  }

  isPlayerUnderdog(player) {
    if (!player || this.settings.underdogAssist === false) return false;
    if (!player.connected && !player.isBot) return false;
    const minRound = BALANCE.underdog?.minRound ?? 3;
    if ((this.round || 0) < minRound) return false;

    const active = [...this.players.values()].filter((p) => p.connected || p.isBot);
    if (active.length < 2) return false;

    const sortedScores = active.map((p) => p.score).sort((a, b) => b - a);
    const leaderScore = sortedScores[0];
    // Líder (ou sala empatada no topo / sem pontos) NUNCA é Lanterna
    if (leaderScore <= 0 || player.score >= leaderScore) return false;

    // Em salas com 3+ jogadores, apenas a metade inferior do placar pode receber Lanterna
    const higherCount = active.filter((p) => p.score > player.score).length;
    const minHigherRequired = active.length >= 3 ? Math.ceil(active.length / 2) : 1;
    if (higherCount < minHigherRequired) return false;

    const missThreshold = BALANCE.underdog?.missStreakThreshold ?? 2;
    if ((player.missStreak || 0) >= missThreshold) return true;

    const minLeaderScore = BALANCE.underdog?.minLeaderScore ?? 250;
    const scoreRatio = BALANCE.underdog?.leaderScoreRatio ?? 0.5;
    return leaderScore >= minLeaderScore && player.score < leaderScore * scoreRatio;
  }

  getEffectiveMerchantPrice(player, item) {
    if (!player || !item) return 0;
    if ((player.midasFreeBuys || 0) > 0) return 0;
    if (player.merchantCouponActive) return Math.round(item.cost * 0.5);
    if (this.isPlayerUnderdog(player)) {
      const discount = BALANCE.underdog?.merchantDiscount ?? 0.25;
      return Math.round(item.cost * (1 - discount));
    }
    return item.cost;
  }

  // ==================== WRAPPERS DO TIGRINHO & MINIGAMES ====================
  spinTigrinho(playerId, tierIndex, betAmount) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.spinTigrinho(playerId, tierIndex, betAmount);
  }

  placeMiniGameBet(playerId, payload) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.placeBet(playerId, payload);
  }

  submitTwoOrOne(playerId, value) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.submitTwoOrOne(playerId, value);
  }

  submitOddOrEven(playerId, payload) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.submitOddOrEven(playerId, payload);
  }

  submitTttMove(playerId, cellIndex) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.submitTttMove(playerId, cellIndex);
  }

  submitRangeBall(playerId, min, max) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.submitRangeBall(playerId, min, max);
  }

  submitRps(playerId, move) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.submitRps(playerId, move);
  }

  submitBlindClock(playerId) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.submitBlindClock(playerId);
  }

  submitLowestUnique(playerId, number) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.submitLowestUnique(playerId, number);
  }

  submitBombVault(playerId, vaultIndex) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    return this.miniGame.submitBombVault(playerId, vaultIndex);
  }

  buyMerchantCard(playerId, stockId, discardInput = null) {
    const error = this.playerActionError(playerId);
    if (error) return { error };
    if (this.phase !== 'MERCHANT') return { error: 'O Mercador já fechou a barraca!' };
    const player = this.players.get(playerId);

    const item = this.merchantStock.find(s => s.stockId === stockId);
    if (!item) return { error: 'Carta não encontrada no estoque.' };
    if (item.sold) return { error: 'Alguém foi mais rápido e já levou essa carta!' };

    const effectiveCost = this.getEffectiveMerchantPrice(player, item);
    const usedMidasFree = (player.midasFreeBuys || 0) > 0 && effectiveCost === 0;

    // Regra Anti-Griefing do Cheque Especial (Fiado)
    const needsCredit = effectiveCost > 0 && player.score < effectiveCost;
    if (needsCredit && player.inDebt) {
      return {
        error:
          'NOME SUJO NO MERCADOR! Você já usou seu 1 empréstimo no fiado. Acerte perguntas para quitar a dívida antes de comprar a crédito novamente!'
      };
    }

    // Limite máximo de cartas normais na mão (5ª vaga comprada no Mercador; suporta 6 -> <= 5 se clonado)
    const handCfg = this.getHandProgressionConfig();
    const normalCardsCount = player.hand.filter(c => !c.isLegendary).length;
    const neededDiscards = Math.max(0, normalCardsCount - (handCfg.maxNormalHandSize - 1));
    const discardIds = Array.isArray(discardInput)
      ? [...new Set(discardInput.filter(Boolean))]
      : discardInput
        ? [discardInput]
        : [];

    if (neededDiscards > 0) {
      if (discardIds.length < neededDiscards) {
        return {
          error:
            neededDiscards === 1
              ? 'Sua mão já tem 5 cartas! Escolha 1 carta para descartar.'
              : `Sua mão está com ${normalCardsCount} cartas! Escolha ${neededDiscards} cartas normais para descartar até voltar a 5.`
        };
      }
      const selectedDiscards = discardIds.slice(0, neededDiscards);
      const validIndices = [];
      for (const did of selectedDiscards) {
        const dIdx = player.hand.findIndex(c => c.instanceId === did && !c.isLegendary);
        if (dIdx === -1) {
          return { error: 'Carta de descarte inválida (Cartas Lendárias não podem ser descartadas).' };
        }
        validIndices.push(dIdx);
      }
      // Remove em ordem decrescente para manter índices válidos
      validIndices.sort((a, b) => b - a);
      for (const idx of validIndices) {
        const [removed] = player.hand.splice(idx, 1);
        this.deck.discard(removed);
      }
    }

    item.sold = true;
    if (usedMidasFree) {
      player.midasFreeBuys -= 1;
    } else {
      player.score -= effectiveCost;
      if (needsCredit) {
        player.score -= BALANCE.merchant.creditFee;
        player.inDebt = true;
      }
    }
    player.hand.push(item.card);

    this.checkMerchantAutoClose({ broadcast: false });
    this.broadcastState();
    return { ok: true, boughtOnCredit: needsCredit, paidCost: effectiveCost };
  }

  // ==================== FASE 6: FIM DE JOGO / PÓDIO ====================
  challenge(from, to) {
    const rival = this.players.get(to);
    if (this.phase !== 'GAME_OVER' || this.demo || this.playerActionError(from) ||
        from === to || !rival?.connected || rival.isBot) return { error: 'unavailable' };
    if (this.challenges.get(from) !== to) {
      this.challenges.set(from, to);
      this.broadcastState();
    }
    return { ok: true };
  }

  finishGame(winnerPlayer) {
    this.clearPhaseTimer();
    this.botManager.clearTimers();
    this.paused = false;
    this.pausedRemainingMs = 0;
    this.pausedAt = null;
    this.phaseEndTime = null;
    this._activeTimerCallback = null;
    this.revealContinuation = null;

    this.phase = 'GAME_OVER';
    this.completedMatches += 1;
    this.gameOverAt = Date.now();
    this.winner = {
      id: winnerPlayer.id,
      name: winnerPlayer.name,
      emoji: winnerPlayer.emoji,
      score: winnerPlayer.score,
      ...(winnerPlayer.team && this.settings.teams ? { team: winnerPlayer.team, members: winnerPlayer.members } : {}),
      ...(winnerPlayer.tied ? { tied: true } : {})
    };

    if (this.series?.enabled && winnerPlayer) {
      this.series.wins[winnerPlayer.id] = (this.series.wins[winnerPlayer.id] || 0) + 1;
      const neededWins = Math.ceil((this.series.bestOf || 3) / 2);
      if (this.series.wins[winnerPlayer.id] >= neededWins) {
        this.series.finished = true;
        this.series.champion = winnerPlayer.id;
      }
    }

    this.nightAwards =
      this.settings.audienceAwards === false
        ? []
        : computeNightAwards(this.seriesStats, this.players, {
            audienceAwards: this.settings.audienceAwards,
            winnerId: winnerPlayer?.id
          });

    const humansAtEnd = Array.from(this.players.values()).filter(
      p => !p.isBot && p.connected
    ).length;

    if (!this.demo) track('match_over', {
      room_id: this.roomId,
      match_index: this.matchIndex,
      series_id: this.series?.enabled ? this.series.id : null,
      duration_s: this.matchStartAt ? Math.max(0, Math.round((Date.now() - this.matchStartAt) / 1000)) : 0,
      rounds: this.round,
      winner_is_bot: Boolean(winnerPlayer?.isBot),
      humans_at_end: humansAtEnd,
      humans_at_start: this.humansAtMatchStart,
      max_act_reached: this.maxActReached,
      bosses_defeated: this.bossesDefeatedCount,
      deck_mode: this.settings.deckMode,
      experience: { ...this.show.stats, teams: this.settings.teams, final: Boolean(this.show.final),
        intensity: this.settings.intensity, highlights: this.show.moments.length },
      awards_given: this.nightAwards.map(a => a.awardId)
    });

    if (this.demo) {
      this.broadcastState();
      return;
    }
    if (this.hostDeviceHash) {
      getLeagueStorage().recordMatchResult({
        hostDeviceHash: this.hostDeviceHash,
        isRematch: Boolean(this._matchWasRematch),
        bossesDefeated: this.bossesDefeatedCount
      });
    }
    this._matchWasRematch = false;

    try {
      const leaderboardPlayers = Array.from(this.players.values()).map((p) => {
        const s = this.seriesStats?.[p.id];
        return {
          id: p.id,
          isBot: Boolean(p.isBot),
          accountId: p.accountId || null,
          score: p.score || 0,
          winStreak: p.winStreak || 0,
          stats: {
            correctAnswers: p.matchCorrect || 0,
            totalAnswers: p.matchAnswered || 0,
            cardsPlayed: s?.cardsPlayed || 0,
            bestStreak: p.matchBestStreak || p.winStreak || 0
          }
        };
      });
      getAccountService().recordMatchResults({
        players: leaderboardPlayers,
        winnerId: winnerPlayer?.id || null,
        winnerIds: winnerPlayer?.members,
        cupWinnerId: this.series?.finished ? this.series.champion : null
      });
    } catch {
      // Não interrompe pódio se persistência de contas falhar
    }

    this.broadcastState();
  }

  resetMatchState() {
    this.clearPhaseTimer();
    this.botManager.clearTimers();
    this.miniGame.reset();
    this.questionFetchSeq += 1;
    this.round = 0;
    this.winner = null;
    this.show = newShow();
    this.challenges = new Map();
    this.currentTheme = null;
    this.currentQuestion = null;
    this.isBossRound = false;
    this.currentBoss = null;
    this._chaosJokerSwappedRound = 0;
    this.usedBossIds = [];
    this.questionHistory = [];
    this.roundEffects = this.createEmptyRoundEffects();
    this.battleFeed = [];
    this.answers.clear();
    this.lastReveal = null;
    this.merchantStock = [];
    this.inflationPending = false;
    this.merchantInflation = 1;
    this.merchantAutoClosing = false;
    this.nextLegendaryEventRound = null;
    this.lastLegendaryEvent = null;
    this.nextDuelMomentRound = null;
    this.lastDuelMomentType = null;
    this.lastDuelMoment = null;
    this.readySet.clear();
    this.paused = false;
    this.pausedRemainingMs = 0;
    this.pausedAt = null;
    this.pausedTttRemainingMs = 0;
    this._activeTimerCallback = null;
    this.revealContinuation = null;
    this.pendingSegments = [];
    this.roundResolvedForSegment = 0;
    this.currentAct = 1;
    this.actUnlocked = null;
    this.maxActReached = 1;
    this.bossesDefeatedCount = 0;
    this._lastHandProgressionRound = 0;
    this.nightAwards = [];
    this.vetoVotes.clear();
    this.vetoThemes = [];
    this.recentRoundAccuracies = [];
    this.difficultyDirector.reset(this.settings.preset || 'standard');
    this.phaseEndTime = null;
    this.questionStartTime = null;

    for (const [id, p] of this.players.entries()) {
      if (!p.isBot && !p.connected) {
        this.players.delete(id);
        if (p.token) this.tokenToPlayerId.delete(p.token);
        continue;
      }
      p.score = 0;
      p.inDebt = false;
      p.winStreak = 0;
      p.correctStreak = 0;
      p.targetCardRounds = [];
      p.missStreak = 0;
      p.sabotageCount = 0;
      p.duelCount = 0;
      p.merchantCouponActive = false;
      p.midasFreeBuys = 0;
      p.hand = [];
      p.matchCorrect = 0;
      p.matchAnswered = 0;
      p.matchBestStreak = 0;
      delete p._lastUnderdogCardRound;
    }
  }

  startRematch() {
    if (this.phase !== 'GAME_OVER') {
      return { error: 'Revanche só está disponível no fim da partida!' };
    }
    const retainedPlayers = Array.from(this.players.values()).filter(p => p.isBot || p.connected);
    if (retainedPlayers.length < 2) {
      return { error: 'São necessários pelo menos 2 participantes para iniciar a revanche!' };
    }

    if (this.settings.teams && (retainedPlayers.length < 4 || retainedPlayers.length % 2)) {
      return { error: 'Volte à sala para completar as equipes.' };
    }
    const savedThemes =
      this.lastThemes.length > 0 ? [...this.lastThemes] : [...this.bannedThemes];
    const secondsSinceGameOver = this.gameOverAt
      ? Math.max(0, Math.round((Date.now() - this.gameOverAt) / 1000))
      : 0;
    const prevHumans = this.humansAtMatchStart;

    if (this.series?.finished) {
      this.series = {
        id: crypto.randomUUID(),
        enabled: this.settings.nightCup !== false,
        bestOf: 3,
        matchIndex: 0,
        wins: {},
        finished: false,
        champion: null
      };
      this.seriesStats = {};
    }

    this.resetMatchState();
    this._matchWasRematch = true;
    this.phase = 'LOBBY';

    const humansRetained = Array.from(this.players.values()).filter(
      p => !p.isBot && p.connected
    ).length;

    if (!this.demo) track('rematch_started', {
      room_id: this.roomId,
      match_index: this.matchIndex + 1,
      series_id: this.series?.enabled ? this.series.id : null,
      seconds_since_game_over: secondsSinceGameOver,
      humans_retained: humansRetained,
      humans_previous: prevHumans,
      via: 'rematch_button'
    });

    return this.startVetoPhase({
      skipVeto: Boolean(this.settings.rematchSkipVeto),
      lastThemes: savedThemes
    });
  }

  resetToLobby() {
    this.resetMatchState();
    this._matchWasRematch = false;
    this.phase = 'LOBBY';
    this.bannedThemes = [];
    this.lastThemes = [];
    this.questionBank.setBannedThemes([]);
    this.series = {
      id: crypto.randomUUID(),
      enabled: this.settings.nightCup !== false,
      bestOf: 3,
      matchIndex: 0,
      wins: {},
      finished: false,
      champion: null
    };
    this.seriesStats = {};
    this.broadcastState();
  }

  // ==================== SERIALIZAÇÃO SEGURA (HOST vs PLAYER) ====================
  getPlayerMood(player) {
    if (this.phase === 'LOBBY' || this.phase === 'VETO') return 'neutro';

    const outcome = this.lastReveal?.breakdown.find(entry => entry.playerId === player.id);
    if (
      player.correctStreak >= 3 ||
      (outcome?.isCorrect && this.lastReveal.bossLeaderId === player.id)
    ) {
      return 'implacavel';
    }
    if (outcome) {
      if ((!outcome.isCorrect && !outcome.riggedSaved) || outcome.delta < 0) {
        return 'triste';
      }
      if (outcome.isCorrect || outcome.riggedSaved) {
        return 'feliz';
      }
    }

    const recentTargets = player.targetCardRounds.filter(round => round >= this.round - 2);
    if (recentTargets.length >= 2 || recentTargets.includes(this.round)) {
      return 'maldoso';
    }

    const effects = this.roundEffects.byPlayer[player.id];
    if (
      effects?.ice ||
      effects?.ink ||
      effects?.pigeon ||
      effects?.fakePopups ||
      effects?.shaky ||
      effects?.halfTime ||
      effects?.babelLang ||
      effects?.runaway ||
      effects?.cracked ||
      effects?.tinyText ||
      effects?.tvStatic ||
      effects?.flashlight ||
      effects?.slowMotion ||
      effects?.butterFingers ||
      effects?.fakeHint ||
      effects?.chaosSiren ||
      effects?.pointTax ||
      effects?.pointThieves?.length ||
      effects?.royalLeeches?.length ||
      effects?.lostPointsToSabotage
    ) {
      return 'triste';
    }
    if (effects?.defended) return 'feliz';
    return 'neutro';
  }

  getPublicState() {
    const roomLang = this.getRoomLanguage();
    const roomLangMeta = this.questionBank.getLanguageMeta(roomLang);

    const inPreparation = this.phase === 'PREPARATION';
    const inReadyPhase = inPreparation || this.phase === 'MERCHANT';
    const activeHumans = Array.from(this.players.values()).filter(p => !p.isBot && p.connected);
    const readyCount = inReadyPhase ? activeHumans.filter(p => this.readySet.has(p.id)).length : 0;
    const readyTotal = inReadyPhase ? activeHumans.length : 0;

    if (this.phase === 'LOBBY') assignTeams(this);
    const playersPublic = Array.from(this.players.values()).map(p => ({
      team: p.team, shieldUsed: this.show.shields.has(p.id),
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      characterId: p.avatar,
      mood: this.getPlayerMood(p),
      emoji: p.emoji,
      color: p.color,
      score: p.score,
      inDebt: p.inDebt,
      winStreak: p.winStreak || 0,
      correctStreak: p.correctStreak || 0,
      missStreak: p.missStreak || 0,
      sabotageCount: p.sabotageCount || 0,
      duelCount: p.duelCount || 0,
      handCount: p.hand.length,
      incomingSingleCount: inPreparation ? (this.roundEffects.incomingSingleCount?.[p.id] || 0) : 0,
      isBot: p.isBot,
      botArchetype: p.isBot ? p.botArchetype || this.botManager.getArchetypeId(p) : null,
      underdogActive: this.phase !== 'LOBBY' ? this.isPlayerUnderdog(p) : false,
      connected: p.connected,
      hasVotedVeto: this.vetoVotes.has(p.id),
      hasAnswered: this.answers.has(p.id),
      matchPoint: !this.settings.teams && !this.show.final && p.score >= this.settings.targetScore
    }));

    const upcomingSegments = (() => {
      if (this.demo || this.show.final || this.phase === 'GAME_OVER') return [];
      let simState = this.getSegmentSimState(false);
      if (
        this.round >= 1 &&
        this.roundResolvedForSegment !== this.round &&
        (this.phase === 'PREPARATION' || this.phase === 'QUESTION_READING' || this.phase === 'QUESTION')
      ) {
        simState = stepRoundSegment(this.getSegmentSimState(true), this.round).nextState;
      }
      return nextSegments(this.round, simState, 3);
    })();

    const vetoCounts = {};
    for (const votes of this.vetoVotes.values()) {
      for (const t of votes) vetoCounts[t] = (vetoCounts[t] || 0) + 1;
    }

    return {
      code: this.code,
      phase: this.phase,
      round: this.round,
      language: roomLang,
      langMeta: roomLangMeta,
      settings: {
        ...this.settings,
        language: roomLang,
        hasGeminiKey: Boolean(this.settings.geminiApiKey),
        geminiApiKey: undefined,
        seed: undefined
      },
      players: playersPublic,
      themes: this.questionBank.getThemes(),
      vetoThemes: this.phase === 'VETO' ? [...this.vetoThemes] : [],
      vetoCounts,
      bannedThemes: this.bannedThemes,
      currentTheme: this.currentTheme,
      isBossRound: this.isBossRound,
      bossPoolPoints: this.isBossRound ? this.getBossPoolPoints() : 0,
      currentBoss: this.currentBoss,
      question: (() => {
        if (
          !(this.phase === 'QUESTION_READING' || this.phase === 'QUESTION' || this.phase === 'REVEAL') ||
          !this.currentQuestion
        ) {
          return null;
        }
        const roomResolved = this.questionBank.resolveQuestionForLanguage(this.currentQuestion, roomLang);
        const bossTrans = this.roundEffects.bossLanguage
          ? this.questionBank.getQuestionInLanguage(this.currentQuestion, this.roundEffects.bossLanguage)
          : null;
        const activeText = bossTrans ? bossTrans.question : roomResolved.question;
        const activeOpts = bossTrans ? bossTrans.options : roomResolved.options;
        return {
          theme: this.currentQuestion.theme,
          difficulty: this.currentQuestion.difficulty || 3,
          question: activeText,
          options: this.phase === 'QUESTION_READING' ? null : activeOpts,
          source: this.currentQuestion.source,
          correctIndex: this.phase === 'REVEAL' ? this.currentQuestion.correctIndex : null,
          langMeta: bossTrans ? bossTrans.langMeta : roomResolved.langMeta,
          isBossTranslated: Boolean(bossTrans),
          originalQuestion: this.phase === 'REVEAL' && bossTrans ? roomResolved.question : null,
          originalLangMeta: this.phase === 'REVEAL' && bossTrans ? roomResolved.langMeta : null
        };
      })(),
      battleFeed: this.battleFeed,
      suddenDeath: this.roundEffects.suddenDeath,
      roundEffects: {
        suddenDeath: this.roundEffects.suddenDeath,
        studioBlackout: this.roundEffects.studioBlackout,
        studioBlackoutUntilMs: this.roundEffects.studioBlackoutUntilMs,
        moneyRain: this.roundEffects.moneyRain,
        musicalChairs: this.roundEffects.musicalChairs,
        mirrorRoom: this.roundEffects.mirrorRoom,
        mirrorRoomUntilMs: this.roundEffects.mirrorRoomUntilMs,
        timeBomb: this.roundEffects.timeBomb,
        privateShowOwnerId: this.roundEffects.privateShowOwnerId,
        directorRemoteUsed: this.roundEffects.directorRemoteUsed,
        bossLanguage: this.roundEffects.bossLanguage
      },
      inflationPending: this.inflationPending,
      merchantInflation: this.phase === 'MERCHANT' ? this.merchantInflation : 1,
      merchantCreditFee: BALANCE.merchant.creditFee,
      nextDuelMomentRound: this.nextDuelMomentRound,
      lastDuelMoment: this.lastDuelMoment,
      lastReveal: this.lastReveal,
      merchantStock: this.merchantStock.map(s => ({
        stockId: s.stockId,
        baseCost: s.baseCost ?? s.cost,
        cost: s.cost,
        sold: s.sold,
        card: localizeCardData(s.card, roomLang)
      })),
      tigrinho: this.phase === 'MERCHANT' ? this.miniGame.getPublicTigrinho() : null,
      miniGame: this.miniGame.getPublicState(),
      upcomingSegments,
      readyCount,
      readyTotal,
      paused: this.paused,
      pausedRemainingMs: this.paused ? (this.pausedTttRemainingMs || this.pausedRemainingMs) : 0,
      currentAct: this.currentAct,
      actUnlocked: this.actUnlocked,
      series: {
        ...this.series,
        wins: { ...this.series.wins }
      },
      nightAwards: this.nightAwards || [],
      demo: Boolean(this.demo),
      matchNumber: this.matchIndex,
      teams: teamTable(this),
      spotlight: this.show.moments.at(-1) || null,
      final: this.show.final,
      cheers: Object.fromEntries(this.show.cheers),
      ...(this.phase === 'GAME_OVER' ? {
        finishedAt: this.gameOverAt,
        moments: this.show.moments, bestRound: this.show.bestRound,
        challenges: Object.fromEntries(this.challenges),
        recap: Array.from(this.players.values(), p => ({
          id: p.id, comeback: this.show.recoveries.get(p.id) || 0, correct: p.matchCorrect || 0, answered: p.matchAnswered || 0,
          targets: p.matchTargets || {}, sabotages: p.sabotageCount || 0
        }))
      } : {}),
      phaseEndTime: this.phaseEndTime,
      serverNow: Date.now(),
      winner: this.winner
    };
  }

  getPrivateState(playerId) {
    const player = this.players.get(playerId);
    if (!player) return null;
    const roomLang = this.getRoomLanguage();
    const fx = this.getPlayerEffects(playerId);
    const inQuestion = this.phase === 'QUESTION';
    const handCfg = this.getHandProgressionConfig();
    const normalCardsCount = player.hand.filter(c => !c.isLegendary).length;
    const effectiveQuestionTime = this.getEffectiveQuestionTime(fx);
    const nerdPeekData = inQuestion && fx.nerdPeek ? this.getNerdPeekData() : null;
    const hostWhisperData = inQuestion && fx.hostWhisper ? fx.hostWhisperHint : null;

    return {
      playerId: player.id,
      characterId: player.avatar,
      mood: this.getPlayerMood(player),
      token: player.token,
      hand: player.hand.map(c => localizeCardData(c, roomLang)),
      score: player.score,
      inDebt: player.inDebt,
      correctStreak: player.correctStreak || 0,
      duelCount: player.duelCount || 0,
      merchantCouponActive: Boolean(player.merchantCouponActive),
      midasFreeBuys: player.midasFreeBuys || 0,
      underdogActive: this.phase !== 'LOBBY' ? this.isPlayerUnderdog(player) : false,
      neededMerchantDiscards:
        this.phase === 'MERCHANT' ? Math.max(0, normalCardsCount - (handCfg.maxNormalHandSize - 1)) : 0,
      handCap: {
        freeCap: handCfg.freeHandCap,
        maxNormal: handCfg.maxNormalHandSize,
        cardsPerRound: handCfg.cardsPerRound
      },
      effectiveQuestionTime,
      questionEndTime:
        inQuestion && this.questionStartTime
          ? this.questionStartTime + effectiveQuestionTime * 1000
          : null,
      myAnswer: this.answers.get(playerId)?.optionIndex ?? null,
      myVetoVotes: this.vetoVotes.get(playerId) || [],
      myVetoSubmitted: this.vetoVotes.has(playerId),
      cleanWipe: {
        pending: fx.cleanWipePending,
        used: fx.cleanWipeUsed
      },
      secondChance: {
        active: fx.secondChance,
        used: fx.secondChanceUsed,
        wrongIndex: inQuestion ? fx.secondChanceWrongIndex : null
      },
      nerdPeek: nerdPeekData,
      hostWhisper: hostWhisperData,
      fakeHint: inQuestion && fx.fakeHint ? fx.fakeHintIndex : null,
      butterFingers: {
        active: fx.butterFingers,
        slipped: fx.butterSlipped
      },
      slowMotion: {
        active: fx.slowMotion,
        chargeIndex: fx.slowChargeIndex,
        chargeStartedAt: fx.slowChargeStartedAt,
        requiredMs: 1400
      },
      pigeon: {
        active: fx.pigeon,
        hits: fx.pigeonHits,
        cleared: fx.pigeonCleared
      },
      fakePopups: {
        active: fx.fakePopups,
        closed: fx.popupsClosed,
        cleared: fx.popupsCleared
      },
      flashlight: {
        active: fx.flashlightUntilMs > 0,
        untilMs: fx.flashlightUntilMs
      },
      runaway: {
        active: fx.runawayUntilMs > 0,
        untilMs: fx.runawayUntilMs
      },
      cracked: fx.cracked,
      tinyText: fx.tinyText,
      tvStatic: fx.tvStatic,
      chaosSiren: fx.chaosSiren,
      mirrorRoom: {
        active: fx.mirrorRoomUntilMs > 0,
        untilMs: fx.mirrorRoomUntilMs,
        degraded: fx.mirrorRoomDegraded,
        order: fx.mirrorRoomOrder
      },
      effects: {
        ...fx,
        flashlight: fx.flashlightUntilMs > 0,
        runaway: fx.runawayUntilMs > 0,
        mirrorRoom: fx.mirrorRoomUntilMs > 0,
        eliminatedOptions: inQuestion ? fx.eliminatedOptions || [] : [],
        fakeHintIndex: inQuestion ? fx.fakeHintIndex : null,
        hostWhisperHint: hostWhisperData,
        nerdPeekData
      },
      questionOverride: (() => {
        if (
          !(this.phase === 'QUESTION_READING' || this.phase === 'QUESTION' || this.phase === 'REVEAL') ||
          !this.currentQuestion
        ) {
          return null;
        }
        const displayed = this.getDisplayedQuestionForPlayer(playerId);
        if (!displayed || displayed.reason === 'default' || displayed.reason === 'boss') {
          return null;
        }
        return {
          question: displayed.question,
          options: this.phase === 'QUESTION_READING' ? null : displayed.options,
          langMeta: displayed.langMeta,
          reason: displayed.reason
        };
      })(),
      tigrinho: this.phase === 'MERCHANT' ? this.miniGame.getPrivateTigrinho(playerId) : null,
      miniGame: this.miniGame.getPrivateState(playerId)
    };
  }

  broadcastState() {
    if (!this.io) return;
    const publicState = this.getPublicState();

    let hostPlayer = null;
    for (const p of this.players.values()) {
      if (p.socketId && !p.isBot && p.socketId === this.hostSocketId) {
        hostPlayer = p;
        break;
      }
    }

    if (this.hostSocketId) {
      this.io.to(this.hostSocketId).emit('room:state', {
        publicState,
        ...(hostPlayer ? { privateState: this.getPrivateState(hostPlayer.id) } : {})
      });
    }

    for (const p of this.players.values()) {
      if (p.socketId && !p.isBot && p.socketId !== this.hostSocketId) {
        this.io.to(p.socketId).emit('room:state', {
          publicState,
          privateState: this.getPrivateState(p.id)
        });
      }
    }
  }
}
