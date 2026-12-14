import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CHARACTERS, CHARACTERS_BY_ID } from '../../shared/characters.mjs';
import { rngShuffle } from './rng.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BALANCE = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/balance.json'), 'utf-8')
);

export const ARCHETYPES = BALANCE.botArchetypes || {
  caotico: { accuracy: 0.5, cardPlayProb: 0.85, tigrinhoProb: 0.5, prefersBuffs: false, prefersDefense: false, duelBias: 0.1 },
  cranio: { accuracy: 0.75, cardPlayProb: 0.4, tigrinhoProb: 0.1, prefersBuffs: true, prefersDefense: false, duelBias: -0.1 },
  apostador: { accuracy: 0.6, cardPlayProb: 0.5, tigrinhoProb: 0.8, prefersBuffs: false, prefersDefense: false, duelBias: 0.3 },
  defensor: { accuracy: 0.65, cardPlayProb: 0.5, tigrinhoProb: 0.2, prefersBuffs: false, prefersDefense: true, duelBias: -0.1 }
};

const RANDOM_TARGET_CARDS = new Set([
  'shaky_buttons',
  'cracked_screen',
  'tv_static',
  'fake_hint',
  'chaos_siren'
]);

const BUFF_PRIORITY_IDS = new Set([
  'double_points',
  'hot_streak',
  'error_insurance',
  'quick_bonus',
  'oracle_5050',
  'xray_scan',
  'nerd_peek',
  'extra_time',
  'second_chance',
  'high_roller',
  'host_whisper',
  'legend_supreme_oracle',
  'legend_triple_or_nothing',
  'legend_rigged_judge',
  'legend_time_freeze'
]);

const DEFENSE_PRIORITY_IDS = new Set([
  'teflon_shield',
  'magic_mirror',
  'diplomatic_immunity',
  'lightning_rod',
  'shady_lawyer',
  'vip_bunker',
  'decoy_card',
  'hand_lock',
  'error_insurance',
  'legend_divine_armor'
]);

const GAMBLE_PRIORITY_IDS = new Set([
  'high_roller',
  'double_points',
  'merchant_coupon',
  'legend_triple_or_nothing',
  'legend_midas_touch',
  'money_rain',
  'legend_bank_heist'
]);

const CHAOS_PRIORITY_IDS = new Set([
  'sudden_death',
  'robin_hood',
  'hand_swap',
  'studio_blackout',
  'money_rain',
  'musical_chairs',
  'hyper_inflation',
  'mirror_room',
  'time_bomb',
  'legend_chaos_button',
  'legend_zeus_fury',
  'legend_leader_meteor',
  'legend_black_hole'
]);

export class BotManager {
  constructor(room) {
    this.room = room;
    this.actions = new Set();
  }

  scheduleAction(callback, delayMs) {
    const action = { callback };
    this.actions.add(action);
    this.armAction(action, delayMs);
  }

  armAction(action, delayMs) {
    const delay = Math.max(1, Math.trunc(delayMs));
    action.dueAt = Date.now() + delay;
    action.timer = setTimeout(() => {
      this.actions.delete(action);
      action.callback();
    }, delay);
  }

  clearTimers() {
    for (const action of this.actions) clearTimeout(action.timer);
    this.actions.clear();
  }

  pauseTimers(now) {
    for (const action of this.actions) {
      clearTimeout(action.timer);
      action.timer = null;
      action.remainingMs = Math.max(1, action.dueAt - now);
    }
  }

  resumeTimers() {
    for (const action of this.actions) {
      if (action.timer === null) {
        this.armAction(action, action.remainingMs);
      }
    }
  }

  getArchetypeId(player) {
    const raw =
      player?.botArchetype ||
      CHARACTERS_BY_ID.get(player?.avatar)?.botArchetype ||
      'caotico';
    return ARCHETYPES[raw] ? raw : 'caotico';
  }

  getArchetypeConfig(player) {
    const id = this.getArchetypeId(player);
    return { id, ...ARCHETYPES[id] };
  }

  getNextBotProfile() {
    const usedAvatars = new Set(Array.from(this.room.players.values(), p => p.avatar));
    const available = CHARACTERS.filter(character => !usedAvatars.has(character.id));
    const pool = available.length > 0 ? available : CHARACTERS;
    const { id, label, emoji, color, botArchetype } = pool[Math.floor(this.room.rng() * pool.length)];
    return { name: label, avatar: id, emoji, color, botArchetype: botArchetype || 'caotico' };
  }

  scheduleVetoVotes() {
    this.clearTimers();
    const themes =
      this.room.vetoThemes && this.room.vetoThemes.length > 0
        ? this.room.vetoThemes
        : this.room.questionBank.getThemes();
    for (const player of this.room.players.values()) {
      if (!player.isBot) continue;
      const delay = 1200 + this.room.rng() * 2500;
      this.scheduleAction(() => {
        if (this.room.phase !== 'VETO') return;
        const shuffled = rngShuffle([...themes], this.room.rng);
        this.room.submitVetoVote(player.id, shuffled.slice(0, 2));
      }, delay);
    }
  }

  hasVisualTactileOrLangDebuff(player, fx) {
    const hasBossLang =
      Boolean(this.room.roundEffects.bossLanguage) &&
      !fx.diplomaticImmunity &&
      !fx.divineArmor &&
      !fx.bossLanguageCleansed;
    return Boolean(
      fx.ink ||
        fx.ice ||
        fx.pigeon ||
        fx.fakePopups ||
        fx.shaky ||
        (fx.babelLang && fx.babelLang !== 'AUTO') ||
        hasBossLang ||
        fx.runawayUntilMs > 0 ||
        fx.cracked ||
        fx.tinyText ||
        fx.tvStatic ||
        fx.flashlightUntilMs > 0 ||
        fx.slowMotion ||
        fx.butterFingers ||
        fx.fakeHint ||
        fx.chaosSiren ||
        fx.mirrorRoomUntilMs > 0
    );
  }

  pickTargetForCard(player, card) {
    const cap = this.room.settings?.focusFireCap ?? BALANCE.focusFireCap?.default ?? 2;
    const incoming = this.room.roundEffects?.incomingSingleCount || {};
    const rivals = Array.from(this.room.players.values())
      .filter(
        p =>
          p.id !== player.id && (!player.team || p.team !== player.team) &&
          (p.connected || p.isBot) &&
          (cap <= 0 || (incoming[p.id] || 0) < cap)
      )
      .sort((a, b) => b.score - a.score);
    if (rivals.length === 0) return null;

    if (card.id === 'point_thief' || card.id === 'legend_royal_leech') {
      const byStreak = [...rivals].sort(
        (a, b) => (b.correctStreak || 0) - (a.correctStreak || 0) || b.score - a.score
      );
      return byStreak[0].id;
    }
    if (card.id === 'tiny_text') {
      const topPool = rivals.slice(0, Math.min(2, rivals.length));
      return topPool[Math.floor(this.room.rng() * topPool.length)].id;
    }
    if (RANDOM_TARGET_CARDS.has(card.id)) {
      return rivals[Math.floor(this.room.rng() * rivals.length)].id;
    }
    return rivals[0].id;
  }

  isCardPlayableByBotInPrep(player, card, allowVipBunker = false) {
    const fx = this.room.getPlayerEffects(player.id);
    if (card.id === 'clean_wipe') return false; // Bot segura para usar reativamente em QUESTION
    if (card.id === 'vip_bunker' && !allowVipBunker) return false;
    if (card.targetType === 'single' && fx.vipBunker) return false;
    if (card.targetType === 'single' && !this.pickTargetForCard(player, card)) return false;
    if (card.id === 'hot_streak' && (player.correctStreak || 0) < 1) return false;
    if (card.id === 'high_roller' && player.inDebt) return false;
    if (card.id === 'extra_time' && fx.extraTime) return false;
    if (card.id === 'second_chance' && fx.secondChance) return false;
    if (card.id === 'merchant_coupon' && player.merchantCouponActive) return false;
    if (card.id === 'hyper_inflation' && this.room.inflationPending) return false;
    if (card.id === 'legend_director_remote' && this.room.roundEffects.directorRemoteUsed) return false;

    const hasMult = fx.doublePoints || fx.hotStreak || fx.tripleOrNothing;
    if (
      (card.id === 'double_points' ||
        card.id === 'hot_streak' ||
        card.id === 'legend_triple_or_nothing') &&
      (hasMult || fx.supremeOracle)
    ) {
      return false;
    }
    if (card.id === 'legend_supreme_oracle' && hasMult) {
      return false;
    }

    const sorted = Array.from(this.room.players.values())
      .filter(p => p.connected || p.isBot)
      .sort((a, b) => b.score - a.score);
    if (card.id === 'robin_hood' && sorted.length > 0 && sorted[0].id === player.id) {
      return false;
    }
    if (card.id === 'hand_swap') {
      const normalCount = player.hand.filter(c => !c.isLegendary).length;
      const hasWeak = player.hand.some(c => !c.isLegendary && c.id !== 'hand_swap' && (c.cost || 0) <= 100);
      if (normalCount < 2 && !hasWeak) return false;
    }

    return true;
  }

  getBaseCardPriority(player, card) {
    const fx = this.room.getPlayerEffects(player.id);
    const bossId = this.room.isBossRound ? this.room.currentBoss?.id : null;
    const sorted = Array.from(this.room.players.values())
      .filter(p => p.connected || p.isBot)
      .sort((a, b) => b.score - a.score);
    const rank = sorted.findIndex(p => p.id === player.id);
    const isTop2 = rank >= 0 && rank <= 1;
    const isLeader = rank === 0;
    const isBehind = rank >= Math.floor(sorted.length / 2);
    const normalCount = player.hand.filter(c => !c.isLegendary).length;
    const nearMatchPoint = player.score >= this.room.settings.targetScore * 0.75;

    switch (card.id) {
      case 'legend_divine_armor':
        return this.room.isBossRound || nearMatchPoint ? 1.0 : 0.9;
      case 'legend_zeus_fury':
        return 0.95;
      case 'legend_leader_meteor':
        return 0.95;
      case 'legend_midas_touch':
        return 1.0;
      case 'legend_private_show':
        return 0.9;
      case 'legend_black_hole':
        return normalCount < 4 ? 0.95 : 0.85;
      case 'legend_chaos_button':
        return isLeader ? 0.55 : 0.85;
      case 'legend_rigged_judge':
        return this.room.isBossRound || this.room.roundEffects.suddenDeath ? 0.95 : 0.85;
      case 'legend_triple_or_nothing':
        return fx.errorInsurance || this.room.isBossRound ? 0.95 : 0.75;
      case 'legend_supreme_oracle':
        return this.room.isBossRound || isBehind ? 0.92 : 0.72;
      case 'legend_time_freeze':
        return 0.85;
      case 'legend_director_remote':
      case 'legend_clone_card':
      case 'legend_bank_heist':
      case 'legend_royal_leech':
        return 0.88;
      case 'hand_lock':
        return bossId === 'casino_tycoon' ? 0.9 : 0.35;
      case 'error_insurance':
      case 'diplomatic_immunity':
        return this.room.isBossRound || this.room.roundEffects.suddenDeath ? 0.85 : 0.5;
      case 'double_points':
        return this.room.isBossRound ? 0.82 : 0.65;
      case 'hot_streak':
        return 0.8;
      case 'extra_time':
        return bossId === 'deadline_octopus' ? 0.9 : 0.55;
      case 'shady_lawyer':
        return isLeader || player.score >= this.room.settings.targetScore * 0.5 ? 0.75 : 0.4;
      case 'magic_mirror':
        return isTop2 ? 0.7 : 0.5;
      case 'teflon_shield':
        return isTop2 ? 0.7 : 0.55;
      case 'lightning_rod':
        return 0.65;
      case 'oracle_5050':
        return 0.6;
      case 'quick_bonus':
        return 0.55;
      case 'sudden_death':
        return fx.errorInsurance || fx.diplomaticImmunity ? 0.8 : 0.5;
      case 'money_rain':
        return isBehind ? 0.78 : 0.65;
      case 'musical_chairs':
        return isBehind ? 0.45 : 0.25;
      case 'hyper_inflation':
        return normalCount >= 4 && isTop2 ? 0.55 : 0.3;
      case 'decoy_card':
        return fx.shields === 0 && fx.mirrors === 0 ? 0.5 : 0.25;
      case 'vip_bunker':
        return nearMatchPoint ? 0.9 : 0.6;
      default:
        return 0.6;
    }
  }

  getCardPriorityForBot(player, card) {
    let score = this.getBaseCardPriority(player, card);
    const arch = this.getArchetypeConfig(player);

    if (arch.id === 'caotico') {
      if (card.targetType === 'single' || CHAOS_PRIORITY_IDS.has(card.id)) score += 0.28;
      else if (DEFENSE_PRIORITY_IDS.has(card.id)) score -= 0.18;
    } else if (arch.prefersBuffs) {
      if (BUFF_PRIORITY_IDS.has(card.id)) score += 0.3;
      else if (card.targetType === 'single' || CHAOS_PRIORITY_IDS.has(card.id)) score -= 0.15;
    } else if (arch.prefersDefense) {
      if (DEFENSE_PRIORITY_IDS.has(card.id)) score += 0.32;
      else if (card.targetType === 'single' || CHAOS_PRIORITY_IDS.has(card.id)) score -= 0.22;
    } else if (arch.id === 'apostador') {
      if (GAMBLE_PRIORITY_IDS.has(card.id)) score += 0.3;
      else if (DEFENSE_PRIORITY_IDS.has(card.id)) score -= 0.1;
    }

    return Math.min(1.0, Math.max(0.05, score));
  }

  buildCardMeta(player, card) {
    if (card.id === 'legend_director_remote') {
      const allowed = this.room.questionBank
        .getAllowedThemes()
        .filter(t => t !== this.room.currentTheme);
      const pool = allowed.length > 0 ? allowed : this.room.questionBank.getThemes();
      const theme = pool[Math.floor(this.room.rng() * pool.length)];
      return { theme };
    }
    if (card.id === 'legend_clone_card') {
      const normals = player.hand
        .filter(c => !c.isLegendary)
        .sort((a, b) => (b.cost || 0) - (a.cost || 0));
      if (normals.length > 0) {
        return { sourceCardInstanceId: normals[0].instanceId };
      }
    }
    return {};
  }

  selectPrepCardDecision(player) {
    if (!player || player.hand.length === 0) return null;
    const arch = this.getArchetypeConfig(player);
    if (this.room.rng() >= arch.cardPlayProb) return null;

    const candidates = player.hand.filter(c => this.isCardPlayableByBotInPrep(player, c, false));
    if (candidates.length === 0) return null;

    const weighted = candidates.map(c => ({
      card: c,
      prob: this.getCardPriorityForBot(player, c)
    }));
    weighted.sort((a, b) => b.prob - a.prob);

    // Escolha ponderada entre os top 3 candidatos prioritários para diferenciar distribuições por arquétipo
    const topSlice = weighted.slice(0, Math.min(3, weighted.length));
    const totalWeight = topSlice.reduce((sum, item) => sum + item.prob, 0);
    let r = this.room.rng() * totalWeight;
    let chosen = topSlice[0];
    for (const item of topSlice) {
      r -= item.prob;
      if (r <= 0) {
        chosen = item;
        break;
      }
    }

    if (this.room.rng() >= chosen.prob) return null;

    const targetId =
      chosen.card.targetType === 'single' ? this.pickTargetForCard(player, chosen.card) : null;
    if (chosen.card.targetType === 'single' && !targetId) return null;

    return {
      card: chosen.card,
      targetId,
      meta: this.buildCardMeta(player, chosen.card)
    };
  }

  schedulePrepActions() {
    this.clearTimers();
    const prepMs = (this.room.settings.prepTime || 15) * 1000;

    for (const player of this.room.players.values()) {
      if (!player.isBot || player.hand.length === 0) continue;

      const delay = 1400 + this.room.rng() * Math.min(4500, Math.max(1500, prepMs * 0.4));
      this.scheduleAction(() => {
        if (this.room.phase !== 'PREPARATION' || player.hand.length === 0) return;
        const decision = this.selectPrepCardDecision(player);
        if (decision) {
          this.room.playCard(player.id, decision.card.instanceId, decision.targetId, decision.meta);
        }
      }, delay);

      // Se tiver vip_bunker, joga por último na PREPARATION após possíveis cartas single
      if (player.hand.some(c => c.id === 'vip_bunker')) {
        const bunkerDelay = Math.max(delay + 1200, Math.round(prepMs * 0.68));
        this.scheduleAction(() => {
          if (this.room.phase !== 'PREPARATION') return;
          const bunkerCard = player.hand.find(c => c.id === 'vip_bunker');
          if (!bunkerCard) return;
          const arch = this.getArchetypeConfig(player);
          const gate = arch.prefersDefense ? Math.max(0.75, arch.cardPlayProb) : arch.cardPlayProb;
          if (this.room.rng() < gate && this.room.rng() < this.getCardPriorityForBot(player, bunkerCard)) {
            this.room.playCard(player.id, bunkerCard.instanceId);
          }
        }, bunkerDelay);
      }
    }
  }

  pickBotOption(player, fx, q, allowNerdPeek = false) {
    const remaining = [0, 1, 2, 3].filter(i => !fx.eliminatedOptions.includes(i));
    if (remaining.length === 0) return q.correctIndex;

    if (fx.supremeOracle && remaining.includes(q.correctIndex)) {
      return q.correctIndex;
    }

    const arch = this.getArchetypeConfig(player);
    let accuracy = arch.accuracy;
    const DIFFICULTY_ACC_MOD = { 1: 0.08, 2: 0.04, 3: 0, 4: -0.09, 5: -0.16 };
    if (Number.isInteger(q?.difficulty) && DIFFICULTY_ACC_MOD[q.difficulty] !== undefined) {
      accuracy += DIFFICULTY_ACC_MOD[q.difficulty];
    }
    if (fx.oracle5050) accuracy = Math.max(0.8, accuracy + 0.15);
    else if (fx.xrayScan) accuracy += 0.08;
    if (fx.hostWhisper) accuracy = Math.max(accuracy, 0.78);

    if (fx.shaky) accuracy -= 0.12;
    if (fx.halfTime && !fx.timeFreeze) accuracy -= 0.1;
    if (fx.babelLang && fx.babelLang !== 'AUTO') accuracy -= 0.15;
    if (fx.cracked) accuracy -= 0.06;
    if (fx.tinyText) accuracy -= 0.1;
    if (fx.tvStatic) accuracy -= 0.08;
    if (fx.flashlightUntilMs > 0 && !this.room.roundEffects.studioBlackout) accuracy -= 0.1;
    if (fx.chaosSiren) accuracy -= 0.06;
    if (fx.mirrorRoomUntilMs > 0) accuracy -= 0.1;

    // Cola do Nerd: +15% de chance de seguir a pluralidade se já houver votos
    if (allowNerdPeek && fx.nerdPeek) {
      const peek = this.room.getNerdPeekData();
      if (peek && peek.totalVotes >= 1) {
        let topIdx = remaining[0];
        let topPct = -1;
        for (const i of remaining) {
          if (peek.percentages[i] > topPct) {
            topPct = peek.percentages[i];
            topIdx = i;
          }
        }
        if (this.room.rng() < 0.15) {
          return topIdx;
        }
      }
    }

    accuracy = Math.min(1, Math.max(0.15, accuracy));
    const isRight = this.room.rng() < accuracy;
    if (isRight && remaining.includes(q.correctIndex)) {
      return q.correctIndex;
    }

    const wrong = remaining.filter(i => i !== q.correctIndex);
    if (wrong.length === 0) return q.correctIndex;

    // Palpite Falso: 25% de chance de seguir o destaque se errar o cálculo
    if (fx.fakeHintIndex !== null && wrong.includes(fx.fakeHintIndex) && this.room.rng() < 0.25) {
      return fx.fakeHintIndex;
    }
    return wrong[Math.floor(this.room.rng() * wrong.length)];
  }

  submitBotAnswerWithRetries(player, fx, q, allowNerdPeek) {
    if (this.room.phase !== 'QUESTION' || this.room.answers.has(player.id)) return;
    const choice = this.pickBotOption(player, fx, q, allowNerdPeek);
    const res = this.room.submitAnswer(player.id, choice);

    if (res?.slipped) {
      const retryDelay = 700 + this.room.rng() * 400;
      this.scheduleAction(() => {
        if (this.room.phase !== 'QUESTION' || this.room.answers.has(player.id)) return;
        const retryRes = this.room.submitAnswer(player.id, choice);
        if (retryRes?.secondChanceTriggered) {
          this.scheduleAction(() => {
            if (this.room.phase !== 'QUESTION' || this.room.answers.has(player.id)) return;
            const secondChoice = this.pickBotOption(player, fx, q, allowNerdPeek);
            this.room.submitAnswer(player.id, secondChoice);
          }, 800);
        }
      }, retryDelay);
      return;
    }

    if (res?.secondChanceTriggered) {
      this.scheduleAction(() => {
        if (this.room.phase !== 'QUESTION' || this.room.answers.has(player.id)) return;
        const secondChoice = this.pickBotOption(player, fx, q, allowNerdPeek);
        this.room.submitAnswer(player.id, secondChoice);
      }, 800);
    }
  }

  computeQuestionDelayMs(player, fx, effTimeMs, cleanWipeScheduledAt = 0) {
    const hasTactileOverlay =
      !cleanWipeScheduledAt &&
      (fx.ice || fx.ink || fx.pigeon || fx.fakePopups || fx.slowMotion || fx.butterFingers);

    let delay;
    if (fx.highRoller && !hasTactileOverlay) {
      delay = 2200 + this.room.rng() * 1500;
    } else if (fx.nerdPeek) {
      delay = effTimeMs * 0.65 + this.room.rng() * (effTimeMs * 0.18);
    } else {
      const baseSpan = Math.max(2500, effTimeMs - 4000);
      delay = 2400 + this.room.rng() * baseSpan;
    }

    if (!cleanWipeScheduledAt) {
      if (fx.ink) delay += 2400 + this.room.rng() * 1200;
      if (fx.ice) delay += 2200 + this.room.rng() * 1200;
      if (fx.shaky) delay += 1300 + this.room.rng() * 700;
      if (fx.babelLang && fx.babelLang !== 'AUTO') delay += 1400 + this.room.rng() * 700;
      if (fx.runawayUntilMs > 0 || fx.runaway) delay += 2400 + this.room.rng() * 1200;
      if (fx.pigeon) delay += 1900 + this.room.rng() * 1000;
      if (fx.tinyText) delay += 1300 + this.room.rng() * 700;
      if (fx.cracked) delay += 1200 + this.room.rng() * 700;
      if (fx.tvStatic) delay += 1300 + this.room.rng() * 700;
      if (fx.fakePopups) delay += 2100 + this.room.rng() * 1100;
      if (fx.flashlightUntilMs > 0 || fx.flashlight) {
        delay += this.room.roundEffects.studioBlackout
          ? 1800 + this.room.rng() * 800
          : 2200 + this.room.rng() * 1000;
      }
      if (fx.slowMotion) delay += 2400 + this.room.rng() * 900;
      if (fx.butterFingers) delay += 1500 + this.room.rng() * 800;
      if (fx.chaosSiren) delay += 1200 + this.room.rng() * 700;
      if (fx.mirrorRoomUntilMs > 0) delay += 1500 + this.room.rng() * 700;
    } else {
      delay = Math.max(delay, cleanWipeScheduledAt + 500);
    }

    // Sem safeCap artificial: se ultrapassar effTimeMs sob sabotagens empilhadas, o bot toma timeout como um humano!
    return {
      delayMs: Math.round(delay),
      timedOut: delay >= effTimeMs
    };
  }

  scheduleQuestionAnswers() {
    this.clearTimers();
    const q = this.room.currentQuestion;
    if (!q) return;

    for (const player of this.room.players.values()) {
      if (!player.isBot) continue;
      const fx = this.room.getPlayerEffects(player.id);
      const effTimeMs = this.room.getEffectiveQuestionTime(fx) * 1000;

      // clean_wipe reativo em QUESTION (1.3s..2.3s) se estiver sob debuff visual/tátil/idioma
      let cleanWipeScheduledAt = 0;
      const hasWipeCard = player.hand.find(c => c.id === 'clean_wipe');
      if (hasWipeCard && this.hasVisualTactileOrLangDebuff(player, fx)) {
        cleanWipeScheduledAt = 1300 + this.room.rng() * 1000;
        this.scheduleAction(() => {
          if (this.room.phase !== 'QUESTION') return;
          const cardInHand = player.hand.find(c => c.id === 'clean_wipe');
          if (cardInHand) {
            this.room.playCard(player.id, cardInHand.instanceId);
          }
        }, cleanWipeScheduledAt);
      }

      const { delayMs, timedOut } = this.computeQuestionDelayMs(
        player,
        fx,
        effTimeMs,
        cleanWipeScheduledAt
      );
      if (timedOut) continue;

      this.scheduleAction(() => {
        if (this.room.phase !== 'QUESTION') return;
        this.submitBotAnswerWithRetries(player, fx, q, Boolean(fx.nerdPeek));
      }, delayMs);
    }
  }

  scheduleMerchantBuys() {
    this.clearTimers();
    for (const player of this.room.players.values()) {
      if (!player.isBot) continue;
      const arch = this.getArchetypeConfig(player);

      // Ativa cupom ou Mão de Midas caso tenha na mão ao abrir o Mercador
      const merchantCards = player.hand.filter(
        c =>
          (c.id === 'merchant_coupon' && !player.merchantCouponActive) ||
          c.id === 'legend_midas_touch'
      );
      if (merchantCards.length > 0) {
        this.scheduleAction(() => {
          if (this.room.phase !== 'MERCHANT') return;
          for (const mc of merchantCards) {
            if (player.hand.some(c => c.instanceId === mc.instanceId)) {
              this.room.playCard(player.id, mc.instanceId);
            }
          }
        }, 500 + this.room.rng() * 700);
      }

      // Chance do arquétipo girar o Tigrinho se tiver >= 100 PTS e não estiver em dívida
      if (!player.inDebt && player.score >= 100 && this.room.rng() < arch.tigrinhoProb) {
        const spinDelay = 2000 + this.room.rng() * 6000;
        this.scheduleAction(() => {
          if (this.room.phase !== 'MERCHANT') return;
          const maxBet = this.room.miniGame.getTigrinhoMaxBet(player);
          if (maxBet < 50) return;
          const betBase = arch.id === 'apostador' ? 100 : 50;
          const bet = Math.min(maxBet, this.room.rng() < 0.5 ? betBase : Math.min(maxBet, 100));
          const tierIdx = arch.id === 'apostador'
            ? (this.room.rng() < 0.5 ? 2 : 1)
            : Math.floor(this.room.rng() * 3);
          this.room.spinTigrinho(player.id, tierIdx, bet);
        }, spinDelay);
      }

      const hasFreeBuy = (player.midasFreeBuys || 0) > 0 || player.hand.some(c => c.id === 'legend_midas_touch');
      const buyProb = arch.id === 'cranio' || arch.id === 'defensor' ? 0.55 : 0.45;
      if (!hasFreeBuy && this.room.rng() > buyProb) continue;

      const delay = 2500 + this.room.rng() * 6500;
      this.scheduleAction(() => {
        if (this.room.phase !== 'MERCHANT') return;
        let pick = null;
        if ((player.midasFreeBuys || 0) > 0) {
          const unsold = this.room.merchantStock.filter(s => !s.sold).sort((a, b) => b.cost - a.cost);
          pick = unsold[0] || null;
        } else {
          const available = this.room.merchantStock.filter(
            s => !s.sold && player.score >= this.room.getEffectiveMerchantPrice(player, s)
          );
          if (available.length > 0) {
            // Pondera preferência na loja pelo arquétipo
            available.sort((a, b) => this.getCardPriorityForBot(player, b.card) - this.getCardPriorityForBot(player, a.card));
            const topAvail = available.slice(0, Math.min(2, available.length));
            pick = topAvail[Math.floor(this.room.rng() * topAvail.length)];
          }
        }
        if (!pick) return;

        const normalCards = player.hand
          .filter(c => !c.isLegendary)
          .sort((a, b) => (a.cost || 0) - (b.cost || 0));
        const needed = Math.max(0, normalCards.length - 4);
        const discardIds = needed > 0 ? normalCards.slice(0, needed).map(c => c.instanceId) : null;
        this.room.buyMerchantCard(player.id, pick.stockId, discardIds);
      }, delay);
    }
  }

  scheduleMiniGameBets() {
    this.clearTimers();
    const mg = this.room.miniGame.active;
    if (!mg) return;

    for (const player of this.room.players.values()) {
      if (!player.isBot) continue;
      const arch = this.getArchetypeConfig(player);
      const delay = 1200 + this.room.rng() * 3000;
      this.scheduleAction(() => {
        if (this.room.phase !== 'MINIGAME_BET' || !this.room.miniGame.active) return;

        if (mg.type === 'two_or_one') {
          if (player.inDebt || player.score < 50) {
            this.room.placeMiniGameBet(player.id, { amount: 0 });
          } else {
            const opts = player.score >= 100 ? (arch.duelBias > 0 ? [100] : [50, 100]) : [50];
            const amt = opts[Math.floor(this.room.rng() * opts.length)];
            this.room.placeMiniGameBet(player.id, { amount: amt });
          }
          return;
        }

        if (player.id === mg.challengerId) {
          const maxBet = this.room.miniGame.getDuelMaxBet();
          const factor = arch.duelBias > 0 ? 0.85 : 0.5;
          const bet = Math.min(maxBet, Math.max(50, Math.round(maxBet * factor)));
          this.room.placeMiniGameBet(player.id, { amount: bet });
        } else if (
          player.id !== mg.defenderId &&
          !player.inDebt &&
          player.score >= 50 &&
          this.room.rng() < Math.min(0.95, Math.max(0.25, 0.7 + (arch.duelBias || 0)))
        ) {
          const picks = [mg.challengerId, mg.defenderId];
          if (mg.type === 'tic_tac_toe') picks.push('draw');
          const pick = picks[Math.floor(this.room.rng() * picks.length)];
          this.room.placeMiniGameBet(player.id, { pick });
        }
      }, delay);
    }
  }

  scheduleMiniGamePlay() {
    this.clearTimers();
    const mg = this.room.miniGame.active;
    if (!mg) return;

    if (mg.type === 'two_or_one') {
      for (const id of mg.participants) {
        const p = this.room.players.get(id);
        if (!p || !p.isBot) continue;
        const delay = 1000 + this.room.rng() * 2500;
        this.scheduleAction(() => {
          if (this.room.phase !== 'MINIGAME_PLAY') return;
          this.room.submitTwoOrOne(p.id, this.room.rng() < 0.5 ? 1 : 2);
        }, delay);
      }
    } else if (mg.type === 'odd_or_even') {
      for (const id of [mg.challengerId, mg.defenderId]) {
        const p = this.room.players.get(id);
        if (!p || !p.isBot) continue;
        const delay = 1200 + this.room.rng() * 2800;
        this.scheduleAction(() => {
          if (this.room.phase !== 'MINIGAME_PLAY') return;
          const num = Math.floor(this.room.rng() * 6);
          const parity = this.room.rng() < 0.5 ? 'par' : 'impar';
          this.room.submitOddOrEven(p.id, { number: num, parity });
        }, delay);
      }
    } else if (mg.type === 'range_ball') {
      for (const id of mg.participants) {
        const p = this.room.players.get(id);
        if (!p || !p.isBot) continue;
        const delay = 1500 + this.room.rng() * 3500;
        this.scheduleAction(() => {
          if (this.room.phase !== 'MINIGAME_PLAY') return;
          const gap = 8 + Math.floor(this.room.rng() * 18);
          const min = Math.floor(this.room.rng() * (100 - gap));
          this.room.submitRangeBall(p.id, min, min + gap);
        }, delay);
      }
    } else if (mg.type === 'rps_md3') {
      const moves = ['rock', 'paper', 'scissors'];
      for (const m of mg.matches || []) {
        if (m.winnerId) continue;
        for (const id of [m.p1, m.p2]) {
          const p = this.room.players.get(id);
          if (!p || !p.isBot) continue;
          const delay = 900 + this.room.rng() * 2200;
          this.scheduleAction(() => {
            if (this.room.phase !== 'MINIGAME_PLAY') return;
            this.room.submitRps(p.id, moves[Math.floor(this.room.rng() * 3)]);
          }, delay);
        }
      }
    } else if (mg.type === 'blind_clock') {
      for (const id of mg.participants) {
        const p = this.room.players.get(id);
        if (!p || !p.isBot) continue;
        const delay = Math.max(2200, 5000 + Math.round((this.room.rng() - 0.5) * 1800));
        this.scheduleAction(() => {
          if (this.room.phase !== 'MINIGAME_PLAY') return;
          this.room.submitBlindClock(p.id);
        }, delay);
      }
    } else if (mg.type === 'lowest_unique') {
      for (const id of mg.participants) {
        const p = this.room.players.get(id);
        if (!p || !p.isBot) continue;
        const delay = 1200 + this.room.rng() * 3000;
        this.scheduleAction(() => {
          if (this.room.phase !== 'MINIGAME_PLAY') return;
          const num = 1 + Math.floor(this.room.rng() * 6);
          this.room.submitLowestUnique(p.id, num);
        }, delay);
      }
    } else if (mg.type === 'bomb_vaults') {
      for (const id of mg.participants) {
        const p = this.room.players.get(id);
        if (!p || !p.isBot) continue;
        const delay = 1000 + this.room.rng() * 2800;
        this.scheduleAction(() => {
          if (this.room.phase !== 'MINIGAME_PLAY') return;
          this.room.submitBombVault(p.id, Math.floor(this.room.rng() * 9));
        }, delay);
      }
    }
  }

  scheduleTttMove() {
    this.clearTimers();
    const mg = this.room.miniGame.active;
    if (!mg || mg.type !== 'tic_tac_toe') return;
    const current = this.room.players.get(mg.currentTurnId);
    if (!current || !current.isBot) return;

    const delay = 900 + this.room.rng() * 1400;
    this.scheduleAction(() => {
      if (this.room.phase !== 'MINIGAME_PLAY' || !this.room.miniGame.active) return;
      const board = mg.board;
      const myMark = current.id === mg.challengerId ? 'X' : 'O';
      const oppMark = myMark === 'X' ? 'O' : 'X';
      const empties = board.map((v, i) => (v === null ? i : -1)).filter(i => i !== -1);
      if (empties.length === 0) return;

      const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
      ];

      const findWinningCell = (mark) => {
        for (const [a, b, c] of lines) {
          const vals = [board[a], board[b], board[c]];
          if (vals.filter(v => v === mark).length === 2 && vals.includes(null)) {
            return [a, b, c][vals.indexOf(null)];
          }
        }
        return null;
      };

      let move = null;
      if (this.room.rng() < 0.75) {
        move = findWinningCell(myMark);
        if (move === null) move = findWinningCell(oppMark);
        if (move === null && board[4] === null) move = 4;
      }
      if (move === null) {
        move = empties[Math.floor(this.room.rng() * empties.length)];
      }
      this.room.submitTttMove(current.id, move);
    }, delay);
  }
}
