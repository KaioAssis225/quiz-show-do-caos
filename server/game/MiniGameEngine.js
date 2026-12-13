import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRng, rngInt, rngShuffle } from './rng.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BALANCE = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/balance.json'), 'utf-8')
);

const TTT_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

const LEGENDARY_EVENT_TYPES = ['range_ball', 'rps_md3', 'blind_clock', 'lowest_unique', 'bomb_vaults'];
const RPS_MOVES = ['rock', 'paper', 'scissors'];

function rpsBeats(a, b) {
  return (
    (a === 'rock' && b === 'scissors') ||
    (a === 'paper' && b === 'rock') ||
    (a === 'scissors' && b === 'paper')
  );
}

function roundToHalf(value) {
  return Math.round(value * 2) / 2;
}

export class MiniGameEngine {
  constructor(room) {
    this.room = room;
    this.tigrinho = null;
    this.active = null; // Estado do minigame atual (two_or_one | odd_or_even | tic_tac_toe)
    this.turnTimer = null;
    this.tigrinhoSpinTimer = null;
    this._spinSeq = 0;
    this._fallbackRng = null;
  }

  getRng() {
    if (typeof this.room?.rng === 'function') return this.room.rng;
    if (!this._fallbackRng) this._fallbackRng = createRng();
    return this._fallbackRng;
  }

  clearTimers() {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
    if (this.tigrinhoSpinTimer) {
      clearTimeout(this.tigrinhoSpinTimer);
      this.tigrinhoSpinTimer = null;
    }
  }

  hasPendingTigrinhoSpin() {
    return Boolean(this.tigrinho && this.tigrinho.spinningUntil > Date.now());
  }

  reset() {
    this.clearTimers();
    this.tigrinho = null;
    this.active = null;
    this._spinSeq = 0;
  }

  // ==================== 🐯 SEÇÃO TIGRINHO (NO MERCADOR) ====================
  initTigrinho() {
    const tCfg = BALANCE.tigrinho;
    const rng = this.getRng();
    const tiers = tCfg.tiers.map((cfg) => {
      const winChance = rngInt(rng, cfg.minP, cfg.maxP);
      const rawMult = tCfg.rtp / (winChance / 100);
      const multiplier = Math.min(tCfg.maxMultiplier, Math.max(tCfg.minMultiplier, roundToHalf(rawMult)));
      return {
        id: cfg.id,
        name: cfg.name,
        emoji: cfg.emoji,
        winChance,
        loseChance: 100 - winChance,
        multiplier,
        color: cfg.color
      };
    });

    this.tigrinho = {
      tiers,
      spinsByPlayer: {}, // playerId -> result
      recentSpins: [],
      spinningUntil: 0
    };
  }

  getTigrinhoMaxBet(player) {
    const tCfg = BALANCE.tigrinho;
    if (!player || player.inDebt || player.score < tCfg.minBet) return 0;
    const cap = Math.round(this.room.settings.targetScore * tCfg.maxBetTargetRatio);
    return Math.min(player.score, Math.max(tCfg.minBet, cap));
  }

  spinTigrinho(playerId, tierIndex, betAmount) {
    if (this.room.paused) return { error: 'paused' };
    if (this.room.phase !== 'MERCHANT' || !this.tigrinho) {
      return { error: 'O Tigrinho só funciona enquanto o Mercador está aberto!' };
    }
    const player = this.room.players.get(playerId);
    if (!player) return { error: 'Jogador não encontrado.' };

    const tCfg = BALANCE.tigrinho;
    if (this.tigrinho.spinsByPlayer[playerId]) {
      return { error: 'Você já girou o Tigrinho nesta visita ao Mercador!' };
    }
    if (player.inDebt) {
      return { error: 'NOME SUJO! Quite sua dívida no fiado antes de jogar no Tigrinho!' };
    }
    if (player.score < tCfg.minBet) {
      return { error: `Você precisa de pelo menos ${tCfg.minBet} PTS para girar o Tigrinho!` };
    }

    const idx = Number(tierIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= this.tigrinho.tiers.length) {
      return { error: 'Faixa do Tigrinho inválida.' };
    }

    const maxBet = this.getTigrinhoMaxBet(player);
    const bet = Math.round(Number(betAmount));
    if (!Number.isFinite(bet) || bet < tCfg.minBet || bet > maxBet) {
      return { error: `Aposta inválida! Escolha entre ${tCfg.minBet} e ${maxBet} PTS.` };
    }

    const rng = this.getRng();
    const tier = this.tigrinho.tiers[idx];
    const roll = rngInt(rng, 0, 9999) / 100; // 0.00 .. 99.99
    const won = roll < tier.winChance;

    const winArc = (tier.winChance / 100) * 360;
    let finalAngle;
    let delta;
    const maxNetRatio = BALANCE.tigrinho?.maxNetProfitTargetRatio ?? 0.7;
    const maxNetProfit = Math.round(this.room.settings.targetScore * maxNetRatio);

    if (won) {
      const rawNet = Math.round(bet * (tier.multiplier - 1));
      const netProfit = Math.min(maxNetProfit, rawNet);
      delta = netProfit;
      player.score += netProfit;
      const safeMax = Math.max(4, Math.floor(winArc - 4));
      finalAngle = rngInt(rng, 3, Math.max(3, safeMax));
    } else {
      delta = -bet;
      player.score -= bet;
      const safeMin = Math.min(355, Math.ceil(winArc + 4));
      finalAngle = rngInt(rng, safeMin, 357);
    }

    const matchPoint = player.score >= this.room.settings.targetScore;
    this._spinSeq += 1;
    const spinHex = Math.floor(rng() * 0x10000).toString(16).padStart(4, '0');

    const result = {
      id: `spin_${this._spinSeq}_${spinHex}`,
      playerId: player.id,
      playerName: player.name,
      playerEmoji: player.emoji,
      tierId: tier.id,
      tierName: tier.name,
      tierEmoji: tier.emoji,
      winChance: tier.winChance,
      multiplier: tier.multiplier,
      bet,
      won,
      delta,
      newScore: player.score,
      finalAngle,
      matchPoint,
      spunAt: Date.now()
    };

    this.tigrinho.spinsByPlayer[playerId] = result;
    this.tigrinho.recentSpins.unshift(result);
    if (this.tigrinho.recentSpins.length > 6) {
      this.tigrinho.recentSpins.pop();
    }

    this.tigrinho.spinningUntil = Date.now() + tCfg.spinDurationMs;
    if (this.tigrinhoSpinTimer) {
      clearTimeout(this.tigrinhoSpinTimer);
    }
    this.tigrinhoSpinTimer = setTimeout(() => {
      this.tigrinhoSpinTimer = null;
      if (this.room.destroyed || this.room.phase !== 'MERCHANT') return;
      this.room.checkMerchantAutoClose();
    }, tCfg.spinDurationMs);

    if (this.room.merchantAutoClosing) {
      this.room.merchantAutoClosing = false;
      this.room.setPhaseTimer(6, () => this.room.startPreparationPhase(), { preserveReady: true });
    }

    this.room.broadcastState();
    return { ok: true, result };
  }

  getPublicTigrinho() {
    if (!this.tigrinho) return null;
    const maxNetRatio = BALANCE.tigrinho?.maxNetProfitTargetRatio ?? 0.7;
    return {
      tiers: this.tigrinho.tiers,
      recentSpins: this.tigrinho.recentSpins,
      maxBetCap: Math.round(this.room.settings.targetScore * BALANCE.tigrinho.maxBetTargetRatio),
      maxNetProfitCap: Math.round(this.room.settings.targetScore * maxNetRatio)
    };
  }

  getPrivateTigrinho(playerId) {
    if (!this.tigrinho) return null;
    const player = this.room.players.get(playerId);
    return {
      hasSpun: Boolean(this.tigrinho.spinsByPlayer[playerId]),
      myResult: this.tigrinho.spinsByPlayer[playerId] || null,
      maxBet: this.getTigrinhoMaxBet(player)
    };
  }

  // ==================== 🎲 MINIGAMES DE APOSTA E DUELO ====================
  getDuelMaxBet() {
    return Math.max(50, Math.round(this.room.settings.targetScore * 0.1));
  }

  startMiniGame({ type, challengerId = null, defenderId = null, nextPhase = 'QUESTION_READING', triggeredBy = 'EVENT' }) {
    this.clearTimers();
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const activePlayers = Array.from(this.room.players.values()).filter(p => p.connected || p.isBot);

    // Eventos Lendários (sem aposta de pontos -> pula direto para MINIGAME_PLAY!)
    if (LEGENDARY_EVENT_TYPES.includes(type)) {
      this.startLegendaryEvent({ type, activePlayers, nextPhase, triggeredBy });
      return;
    }

    // Fallback automático: 2 ou 1 com menos de 3 jogadores vira Ímpar ou Par!
    let resolvedType = type;
    let cId = challengerId;
    let dId = defenderId;
    if (resolvedType === 'two_or_one' && activePlayers.length < 3) {
      if (activePlayers.length < 2) {
        this.finishToNextPhase(nextPhase);
        return;
      }
      resolvedType = 'odd_or_even';
      const sorted = [...activePlayers].sort((a, b) => a.score - b.score);
      cId = sorted[0].id;
      dId = sorted[1].id;
    }

    const maxDuelBet = this.getDuelMaxBet();

    this.active = {
      type: resolvedType, // 'two_or_one' | 'odd_or_even' | 'tic_tac_toe'
      isDuelMoment: triggeredBy === 'DUEL_MOMENT',
      duelRound: this.room.round,
      triggeredBy,
      nextPhase,
      challengerId: cId,
      defenderId: dId,
      // Apostas
      duelBet: Math.min(100, maxDuelBet),
      duelBetLocked: false,
      effectiveBet: 0,
      honorPot: false,
      groupBets: {}, // playerId -> 0 | 50 | 100
      spectatorBets: {}, // playerId -> { pick: challengerId | defenderId | 'draw', amount: 50 }
      // Estado de jogo
      attempt: 1,
      maxAttempts: 3,
      choices: {}, // two_or_one: playerId -> 1|2 ; odd_or_even: playerId -> { number, parity? }
      participants: [], // IDs ativos no 2 ou 1
      board: Array(9).fill(null), // tic_tac_toe: null | 'X' | 'O'
      currentTurnId: cId,
      turnEndTime: null,
      winLine: null,
      // Resultado final
      result: null
    };

    // Pré-define aposta 0 para quem tem < 50 PTS no 2 ou 1
    if (resolvedType === 'two_or_one') {
      for (const p of activePlayers) {
        if (p.inDebt || p.score < 50) {
          this.active.groupBets[p.id] = 0;
        }
      }
    }

    this.room.phase = 'MINIGAME_BET';
    this.room.setPhaseTimer(10, () => this.startPlaySubphase());
    this.room.broadcastState();
    this.room.botManager.scheduleMiniGameBets();
  }

  checkDuelBetAutoAdvance() {
    if (this.room.paused || this.room.phase !== 'MINIGAME_BET' || !this.active) return false;
    const mg = this.active;
    if (mg.type !== 'odd_or_even' && mg.type !== 'tic_tac_toe') return false;
    if (!mg.duelBetLocked) return false;

    const eligibleHumanSpectators = Array.from(this.room.players.values()).filter(
      p =>
        !p.isBot &&
        p.connected &&
        p.id !== mg.challengerId &&
        p.id !== mg.defenderId
    );
    if (eligibleHumanSpectators.every(p => Boolean(mg.spectatorBets[p.id]))) {
      this.startPlaySubphase();
      return true;
    }
    return false;
  }

  placeBet(playerId, payload = {}) {
    if (this.room.paused) return { error: 'paused' };
    if (this.room.phase !== 'MINIGAME_BET' || !this.active) {
      return { error: 'Apostas encerradas!' };
    }
    const player = this.room.players.get(playerId);
    if (!player) return { error: 'Jogador não encontrado.' };

    const mg = this.active;

    if (mg.type === 'two_or_one') {
      const amt = Number(payload.amount);
      if (![0, 50, 100].includes(amt)) {
        return { error: 'Escolha apostar 0 (pular), 50 ou 100 PTS!' };
      }
      if (amt > 0 && (player.inDebt || player.score < amt)) {
        return { error: 'Saldo insuficiente (sem fiado em apostas)!' };
      }
      mg.groupBets[playerId] = amt;
      this.room.broadcastState();

      const activePlayers = Array.from(this.room.players.values()).filter(p => p.connected || p.isBot);
      if (activePlayers.every(p => mg.groupBets[p.id] !== undefined)) {
        this.startPlaySubphase();
      }
      return { ok: true };
    }

    // Duelos 1v1: Desafiante define valor da aposta
    if (playerId === mg.challengerId) {
      const maxBet = this.getDuelMaxBet();
      const amt = Math.round(Number(payload.amount));
      if (!Number.isFinite(amt) || amt < 50 || amt > maxBet) {
        return { error: `Aposta do duelo deve ser entre 50 e ${maxBet} PTS.` };
      }
      mg.duelBet = amt;
      mg.duelBetLocked = true;
      this.room.broadcastState();
      this.checkDuelBetAutoAdvance();
      return { ok: true };
    }

    if (playerId === mg.defenderId) {
      return { error: 'Você é o desafiado! Prepare-se para o duelo!' };
    }

    // Arquibancada (espectadores) + Torcida Grátis para endividados
    const validPicks = [mg.challengerId, mg.defenderId];
    if (mg.type === 'tic_tac_toe') validPicks.push('draw');

    if (player.inDebt || player.score < 50) {
      if (payload.free !== true) {
        return { error: 'Você precisa de pelo menos 50 PTS (e sem dívida) para apostar na arquibancada!' };
      }
      if (mg.spectatorBets[playerId]?.isFreeCheer) {
        return { error: 'Você já enviou sua Torcida Grátis neste duelo!' };
      }
      if (!validPicks.includes(payload.pick)) {
        return { error: 'Palpite inválido para a arquibancada!' };
      }
      mg.spectatorBets[playerId] = { pick: payload.pick, amount: 0, isFreeCheer: true };
      this.room.broadcastState();
      this.checkDuelBetAutoAdvance();
      return { ok: true, freeCheer: true };
    }

    if (!validPicks.includes(payload.pick)) {
      return { error: 'Palpite inválido para a arquibancada!' };
    }

    mg.spectatorBets[playerId] = { pick: payload.pick, amount: 50 };
    this.room.broadcastState();
    this.checkDuelBetAutoAdvance();
    return { ok: true };
  }

  startPlaySubphase() {
    if (this.room.phase !== 'MINIGAME_BET' || !this.active) return;
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const mg = this.active;
    const activePlayers = Array.from(this.room.players.values()).filter(p => p.connected || p.isBot);

    if (mg.type === 'two_or_one') {
      // Quem não votou aposta fica em 0
      for (const p of activePlayers) {
        if (mg.groupBets[p.id] === undefined) {
          mg.groupBets[p.id] = 0;
        }
      }

      const bettors = activePlayers.filter(p => (mg.groupBets[p.id] || 0) > 0);
      if (bettors.length >= 3) {
        mg.participants = bettors.map(p => p.id);
        mg.honorPot = false;
      } else {
        // Se poucos apostaram, entra todo mundo num Pote da Casa de 100 PTS para manter o caos divertido!
        mg.participants = activePlayers.map(p => p.id);
        mg.honorPot = true;
        for (const p of activePlayers) mg.groupBets[p.id] = 0;
      }

      this.room.phase = 'MINIGAME_PLAY';
      mg.attempt = 1;
      mg.choices = {};
      this.room.setPhaseTimer(8, () => this.resolveTwoOrOneAttempt());
      this.room.broadcastState();
      this.room.botManager.scheduleMiniGamePlay();
      return;
    }

    // Duelos 1v1: calcula aposta efetiva (ou Pote de Honra de 50 PTS)
    const challenger = this.room.players.get(mg.challengerId);
    const defender = this.room.players.get(mg.defenderId);
    if (!challenger || !defender) {
      this.finishToNextPhase(mg.nextPhase);
      return;
    }

    const cAvail = challenger.inDebt ? 0 : Math.max(0, challenger.score);
    const dAvail = defender.inDebt ? 0 : Math.max(0, defender.score);
    const effective = Math.min(mg.duelBet, cAvail, dAvail);

    if (effective < 50) {
      mg.effectiveBet = 50;
      mg.honorPot = true;
    } else {
      mg.effectiveBet = effective;
      mg.honorPot = false;
    }

    this.room.phase = 'MINIGAME_PLAY';

    if (mg.type === 'odd_or_even') {
      mg.choices = {};
      this.room.setPhaseTimer(12, () => this.resolveOddOrEven());
      this.room.broadcastState();
      this.room.botManager.scheduleMiniGamePlay();
    } else if (mg.type === 'tic_tac_toe') {
      this.room.phaseEndTime = null;
      mg.board = Array(9).fill(null);
      mg.currentTurnId = mg.challengerId;
      this.startTttTurnTimer();
      this.room.broadcastState();
      this.room.botManager.scheduleTttMove();
    }
  }

  // ==================== 2 OU 1 ====================
  submitTwoOrOne(playerId, value) {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'two_or_one') {
      return { error: 'Não estamos em uma rodada de 2 ou 1.' };
    }
    const mg = this.active;
    if (!mg.participants.includes(playerId)) {
      return { error: 'Você está assistindo esta rodada de 2 ou 1.' };
    }
    const val = Number(value);
    if (val !== 1 && val !== 2) {
      return { error: 'Escolha 1 ou 2!' };
    }
    mg.choices[playerId] = val;
    this.room.broadcastState();

    if (mg.participants.every(id => mg.choices[id] !== undefined)) {
      this.resolveTwoOrOneAttempt();
    }
    return { ok: true };
  }

  resolveTwoOrOneAttempt() {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'two_or_one') return;
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const mg = this.active;
    const rng = this.getRng();
    for (const id of mg.participants) {
      if (mg.choices[id] !== 1 && mg.choices[id] !== 2) {
        mg.choices[id] = rngInt(rng, 1, 2);
      }
    }

    const ones = mg.participants.filter(id => mg.choices[id] === 1);
    const twos = mg.participants.filter(id => mg.choices[id] === 2);

    let winnerId = null;
    if (ones.length === 1 && twos.length >= 1) winnerId = ones[0];
    else if (twos.length === 1 && ones.length >= 1) winnerId = twos[0];

    if (!winnerId && mg.attempt < mg.maxAttempts) {
      mg.attempt += 1;
      mg.lastTieChoices = { ...mg.choices };
      mg.choices = {};
      this.room.setPhaseTimer(5, () => this.resolveTwoOrOneAttempt());
      this.room.broadcastState();
      this.room.botManager.scheduleMiniGamePlay();
      return;
    }

    // Finaliza 2 ou 1
    const breakdown = [];
    const maxNetCap = Math.round(this.room.settings.targetScore * 0.2);

    if (winnerId) {
      let totalPot = 0;
      if (mg.honorPot) {
        totalPot = 50;
      } else {
        totalPot = 50; // Bônus da Casa quando >= 3 jogadores entram apostando!
        for (const id of mg.participants) {
          if (id !== winnerId) {
            const p = this.room.players.get(id);
            const bet = mg.groupBets[id] || 0;
            if (p && bet > 0) {
              p.score -= bet;
              totalPot += bet;
              breakdown.push({
                playerId: p.id,
                name: p.name,
                emoji: p.emoji,
                role: 'participant',
                choice: mg.choices[id],
                delta: -bet,
                newScore: p.score
              });
            }
          }
        }
      }

      const winner = this.room.players.get(winnerId);
      const netGain = Math.min(maxNetCap, totalPot);
      if (winner) {
        winner.score += netGain;
        if (winner.score >= 0) winner.inDebt = false;
        breakdown.unshift({
          playerId: winner.id,
          name: winner.name,
          emoji: winner.emoji,
          role: 'winner',
          choice: mg.choices[winnerId],
          delta: netGain,
          newScore: winner.score,
          matchPoint: winner.score >= this.room.settings.targetScore
        });
      }

      this.finishMiniGameReveal({
        winnerId,
        isDraw: false,
        summary: `${winner?.emoji || '🏆'} ${winner?.name || 'Vencedor'} ficou sozinho no ${mg.choices[winnerId]} e levou +${netGain} PTS${totalPot > netGain ? ' (teto da casa)' : ''}!`,
        choices: { ...mg.choices },
        breakdown
      });
    } else {
      // Empate após 3 tentativas: devolve tudo
      for (const id of mg.participants) {
        const p = this.room.players.get(id);
        if (p) {
          breakdown.push({
            playerId: p.id,
            name: p.name,
            emoji: p.emoji,
            role: 'participant',
            choice: mg.choices[id],
            delta: 0,
            newScore: p.score
          });
        }
      }
      this.finishMiniGameReveal({
        winnerId: null,
        isDraw: true,
        summary: '🤝 Empate triplo no 2 ou 1! Todas as apostas foram devolvidas!',
        choices: { ...mg.choices },
        breakdown
      });
    }
  }

  // ==================== ÍMPAR OU PAR ====================
  submitOddOrEven(playerId, { number, parity } = {}) {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'odd_or_even') {
      return { error: 'Não estamos em um duelo de Ímpar ou Par.' };
    }
    const mg = this.active;
    if (playerId !== mg.challengerId && playerId !== mg.defenderId) {
      return { error: 'Apenas os dois duelistas escolhem números!' };
    }
    const num = Number(number);
    if (!Number.isInteger(num) || num < 0 || num > 5) {
      return { error: 'Escolha um número de 0 a 5!' };
    }

    if (playerId === mg.challengerId) {
      const cleanParity = parity === 'impar' ? 'impar' : 'par';
      mg.choices[playerId] = { number: num, parity: cleanParity };
    } else {
      mg.choices[playerId] = { number: num };
    }

    this.room.broadcastState();
    if (mg.choices[mg.challengerId] && mg.choices[mg.defenderId]) {
      this.resolveOddOrEven();
    }
    return { ok: true };
  }

  resolveOddOrEven() {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'odd_or_even') return;
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const mg = this.active;
    const rng = this.getRng();
    if (!mg.choices[mg.challengerId]) {
      mg.choices[mg.challengerId] = {
        number: rngInt(rng, 0, 5),
        parity: rng() < 0.5 ? 'par' : 'impar'
      };
    }
    if (!mg.choices[mg.defenderId]) {
      mg.choices[mg.defenderId] = { number: rngInt(rng, 0, 5) };
    }

    const cChoice = mg.choices[mg.challengerId];
    const dChoice = mg.choices[mg.defenderId];
    const sum = cChoice.number + dChoice.number;
    const sumIsEven = sum % 2 === 0;
    const challengerWon = (cChoice.parity === 'par' && sumIsEven) || (cChoice.parity === 'impar' && !sumIsEven);
    const winnerId = challengerWon ? mg.challengerId : mg.defenderId;
    const loserId = challengerWon ? mg.defenderId : mg.challengerId;

    const winner = this.room.players.get(winnerId);
    const loser = this.room.players.get(loserId);

    const breakdown = this.settleDuelScores(winner, loser, mg.effectiveBet, mg.honorPot);
    const specBreakdown = this.settleSpectatorBets(winnerId, false);

    const sumLabel = sumIsEven ? 'PAR' : 'ÍMPAR';
    this.finishMiniGameReveal({
      winnerId,
      isDraw: false,
      oddEvenDetail: {
        challengerNumber: cChoice.number,
        challengerParity: cChoice.parity,
        defenderNumber: dChoice.number,
        sum,
        sumLabel
      },
      summary: `${winner?.emoji || '🏆'} ${winner?.name} venceu no Ímpar ou Par! (${cChoice.number} + ${dChoice.number} = ${sum} → ${sumLabel})`,
      breakdown: [...breakdown, ...specBreakdown]
    });
  }

  // ==================== JOGO DA VELHA RELÂMPAGO ====================
  startTttTurnTimer(durationMs = 5000) {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
    if (!this.active || this.active.type !== 'tic_tac_toe') return;
    const ms = Math.max(200, Math.round(durationMs));
    this.active.turnEndTime = Date.now() + ms;
    this.turnTimer = setTimeout(() => {
      if (this.room.destroyed || this.room.paused || this.room.phase !== 'MINIGAME_PLAY' || !this.active) return;
      const empties = this.active.board
        .map((v, i) => (v === null ? i : -1))
        .filter(i => i !== -1);
      if (empties.length > 0) {
        const autoCell = empties[rngInt(this.getRng(), 0, empties.length - 1)];
        this.submitTttMove(this.active.currentTurnId, autoCell, true);
      }
    }, ms);
  }

  resolveTicTacToeTimeout() {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'tic_tac_toe') return;
    this.clearTimers();
    this.room.botManager.clearTimers();
    while (this.room.phase === 'MINIGAME_PLAY' && this.active && this.active.type === 'tic_tac_toe') {
      const empties = this.active.board
        .map((v, i) => (v === null ? i : -1))
        .filter(i => i !== -1);
      if (empties.length === 0) break;
      const autoCell = empties[rngInt(this.getRng(), 0, empties.length - 1)];
      this.submitTttMove(this.active.currentTurnId, autoCell, true, { skipSchedule: true });
    }
  }

  submitTttMove(playerId, cellIndex, isAuto = false, { skipSchedule = false } = {}) {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'tic_tac_toe') {
      return { error: 'Não estamos em um Jogo da Velha.' };
    }
    const mg = this.active;
    if (playerId !== mg.currentTurnId) {
      return { error: 'Aguarde a sua vez!' };
    }
    const idx = Number(cellIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx > 8 || mg.board[idx] !== null) {
      return { error: 'Casa inválida ou já ocupada!' };
    }

    this.clearTimers();
    this.room.botManager.clearTimers();

    const mark = playerId === mg.challengerId ? 'X' : 'O';
    mg.board[idx] = mark;

    // Verifica vitória
    for (const line of TTT_LINES) {
      const [a, b, c] = line;
      if (mg.board[a] && mg.board[a] === mg.board[b] && mg.board[a] === mg.board[c]) {
        mg.winLine = line;
        const winner = this.room.players.get(playerId);
        const loserId = playerId === mg.challengerId ? mg.defenderId : mg.challengerId;
        const loser = this.room.players.get(loserId);

        const breakdown = this.settleDuelScores(winner, loser, mg.effectiveBet, mg.honorPot);
        const specBreakdown = this.settleSpectatorBets(playerId, false);

        this.finishMiniGameReveal({
          winnerId: playerId,
          isDraw: false,
          winLine: line,
          summary: `${winner?.emoji || '🏆'} ${winner?.name} fechou o Jogo da Velha (${mark})!`,
          breakdown: [...breakdown, ...specBreakdown]
        });
        return { ok: true };
      }
    }

    // Verifica empate (Deu Velha!)
    if (mg.board.every(cell => cell !== null)) {
      const challenger = this.room.players.get(mg.challengerId);
      const defender = this.room.players.get(mg.defenderId);
      const duelBreakdown = [challenger, defender].filter(Boolean).map(p => ({
        playerId: p.id,
        name: p.name,
        emoji: p.emoji,
        role: 'duelist',
        delta: 0,
        newScore: p.score,
        note: 'Deu Velha (aposta devolvida)'
      }));
      const specBreakdown = this.settleSpectatorBets(null, true);

      this.finishMiniGameReveal({
        winnerId: null,
        isDraw: true,
        summary: '👵 DEU VELHA! Apostas dos duelistas devolvidas (quem apostou no empate faturou 2.5x)!',
        breakdown: [...duelBreakdown, ...specBreakdown]
      });
      return { ok: true };
    }

    // Próximo turno
    mg.currentTurnId = playerId === mg.challengerId ? mg.defenderId : mg.challengerId;
    if (!skipSchedule) {
      this.startTttTurnTimer();
      this.room.broadcastState();
      this.room.botManager.scheduleTttMove();
    }
    return { ok: true, isAuto };
  }

  // ==================== LIQUIDAÇÃO & ARQUIBANCADA ====================
  settleDuelScores(winner, loser, effectiveBet, honorPot) {
    const breakdown = [];
    if (winner) {
      winner.score += effectiveBet;
      if (winner.score >= 0) winner.inDebt = false;
      breakdown.push({
        playerId: winner.id,
        name: winner.name,
        emoji: winner.emoji,
        role: 'winner',
        delta: effectiveBet,
        newScore: winner.score,
        note: honorPot ? '🏅 Pote de Honra da Casa' : '🏆 Venceu o Duelo',
        matchPoint: winner.score >= this.room.settings.targetScore
      });
    }
    if (loser) {
      const loss = honorPot ? 0 : -effectiveBet;
      loser.score += loss;
      breakdown.push({
        playerId: loser.id,
        name: loser.name,
        emoji: loser.emoji,
        role: 'loser',
        delta: loss,
        newScore: loser.score,
        note: honorPot ? 'Protegido pelo Pote de Honra' : 'Perdeu a aposta'
      });
    }
    return breakdown;
  }

  settleSpectatorBets(winnerId, isDraw) {
    const mg = this.active;
    if (!mg) return [];
    const entries = Object.entries(mg.spectatorBets);
    if (entries.length === 0) return [];

    const breakdown = [];

    if (isDraw) {
      for (const [pid, bet] of entries) {
        const p = this.room.players.get(pid);
        if (!p) continue;
        if (bet.isFreeCheer) {
          if (bet.pick === 'draw') {
            p.score += 30;
            if (p.score >= 0) p.inDebt = false;
            breakdown.push({
              playerId: p.id,
              name: p.name,
              emoji: p.emoji,
              role: 'spectator',
              delta: 30,
              newScore: p.score,
              note: '📣 Torcida Grátis acertou DEU VELHA (+30 PTS)!',
              matchPoint: p.score >= this.room.settings.targetScore
            });
          } else {
            breakdown.push({
              playerId: p.id,
              name: p.name,
              emoji: p.emoji,
              role: 'spectator',
              delta: 0,
              newScore: p.score,
              note: '📣 Torcida Grátis errou (0 PTS)'
            });
          }
        } else if (bet.pick === 'draw') {
          const net = 75; // 2.5x sobre 50 PTS -> +75 líquidos
          p.score += net;
          if (p.score >= 0) p.inDebt = false;
          breakdown.push({
            playerId: p.id,
            name: p.name,
            emoji: p.emoji,
            role: 'spectator',
            delta: net,
            newScore: p.score,
            note: '🏟️ Acertou DEU VELHA (2.5x)!',
            matchPoint: p.score >= this.room.settings.targetScore
          });
        } else {
          p.score -= bet.amount;
          breakdown.push({
            playerId: p.id,
            name: p.name,
            emoji: p.emoji,
            role: 'spectator',
            delta: -bet.amount,
            newScore: p.score,
            note: '🏟️ Arquibancada errou'
          });
        }
      }
      return breakdown;
    }

    const winners = entries.filter(([, b]) => b.pick === winnerId);
    const losers = entries.filter(([, b]) => b.pick !== winnerId);
    const paidWinners = winners.filter(([, b]) => !b.isFreeCheer);
    const freeWinners = winners.filter(([, b]) => b.isFreeCheer);
    const paidLosers = losers.filter(([, b]) => !b.isFreeCheer);
    const loserPot = paidLosers.reduce((acc, [, b]) => acc + b.amount, 0);

    for (const [pid, bet] of losers) {
      const p = this.room.players.get(pid);
      if (!p) continue;
      if (bet.isFreeCheer) {
        breakdown.push({
          playerId: p.id,
          name: p.name,
          emoji: p.emoji,
          role: 'spectator',
          delta: 0,
          newScore: p.score,
          note: '📣 Torcida Grátis errou (0 PTS)'
        });
      } else {
        p.score -= bet.amount;
        breakdown.push({
          playerId: p.id,
          name: p.name,
          emoji: p.emoji,
          role: 'spectator',
          delta: -bet.amount,
          newScore: p.score,
          note: '🏟️ Arquibancada errou'
        });
      }
    }

    if (paidWinners.length > 0) {
      const perWinner =
        paidLosers.length > 0
          ? Math.min(100, Math.round(loserPot / paidWinners.length))
          : 50; // Todos apostaram no mesmo lado: pagamento honesto 1:1 da Casa
      for (const [pid] of paidWinners) {
        const p = this.room.players.get(pid);
        if (!p) continue;
        p.score += perWinner;
        if (p.score >= 0) p.inDebt = false;
        breakdown.push({
          playerId: p.id,
          name: p.name,
          emoji: p.emoji,
          role: 'spectator',
          delta: perWinner,
          newScore: p.score,
          note: paidLosers.length > 0 ? '🏟️ Acertou na Arquibancada!' : '🏟️ Bônus da Casa (+50)',
          matchPoint: p.score >= this.room.settings.targetScore
        });
      }
    }

    for (const [pid] of freeWinners) {
      const p = this.room.players.get(pid);
      if (!p) continue;
      p.score += 30;
      if (p.score >= 0) p.inDebt = false;
      breakdown.push({
        playerId: p.id,
        name: p.name,
        emoji: p.emoji,
        role: 'spectator',
        delta: 30,
        newScore: p.score,
        note: '📣 Torcida Grátis acertou (+30 PTS)!',
        matchPoint: p.score >= this.room.settings.targetScore
      });
    }

    return breakdown;
  }

  finishMiniGameReveal(result) {
    this.clearTimers();
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    if (!this.active) return;
    this.active.result = result;
    this.room.phase = 'MINIGAME_REVEAL';

    const nextPhase = this.active.nextPhase || 'QUESTION_READING';
    this.room.setPhaseTimer(6, () => this.finishToNextPhase(nextPhase));
    this.room.broadcastState();
  }

  finishToNextPhase(nextPhase) {
    this.clearTimers();
    this.active = null;
    if (nextPhase === 'QUESTION_READING') {
      this.room.startQuestionReadingPhase();
    } else {
      this.room.startPreparationPhase();
    }
  }

  // ==================== 🌟 EVENTOS LENDÁRIOS (VALENDO CARTA LENDÁRIA) ====================
  startLegendaryEvent({ type, activePlayers, nextPhase, triggeredBy }) {
    if (activePlayers.length < 2) {
      this.finishToNextPhase(nextPhase);
      return;
    }

    // Fallback de segurança: rps_md3 exige número par de jogadores
    let resolvedType = type;
    if (resolvedType === 'rps_md3' && activePlayers.length % 2 !== 0) {
      resolvedType = 'range_ball';
    }

    const participants = activePlayers.map(p => p.id);
    const now = Date.now();

    this.active = {
      type: resolvedType,
      isLegendaryEvent: true,
      triggeredBy,
      nextPhase,
      participants,
      startedAt: now,
      choices: {},
      attempt: 1,
      maxAttempts: 2,
      // PPT MD3
      matches: [],
      rpsRound: 1,
      // Cofres Explosivos (9 cofres: 1 Baú + 3 Bombas + 5 Vazios)
      vaults: null,
      result: null
    };

    this.room.phase = 'MINIGAME_PLAY';

    if (resolvedType === 'range_ball') {
      this.room.setPhaseTimer(12, () => this.resolveRangeBall());
    } else if (resolvedType === 'rps_md3') {
      // Embaralha e sorteia pares 1v1 simultâneos!
      const shuffled = rngShuffle([...participants], this.getRng());
      const matches = [];
      for (let i = 0; i < shuffled.length; i += 2) {
        matches.push({
          matchId: `m_${i / 2}`,
          p1: shuffled[i],
          p2: shuffled[i + 1],
          score1: 0,
          score2: 0,
          roundsPlayed: 0,
          winnerId: null,
          finishedAt: null,
          moves: {}, // playerId -> 'rock' | 'paper' | 'scissors'
          lastRoundResult: null
        });
      }
      this.active.matches = matches;
      this.room.setPhaseTimer(7, () => this.resolveRpsRound());
    } else if (resolvedType === 'blind_clock') {
      this.active.targetMs = 5000;
      this.active.hideAfterMs = 1800;
      this.room.setPhaseTimer(9, () => this.resolveBlindClock());
    } else if (resolvedType === 'lowest_unique') {
      this.room.setPhaseTimer(10, () => this.resolveLowestUnique());
    } else if (resolvedType === 'bomb_vaults') {
      const types = ['treasure', 'bomb', 'bomb', 'bomb', 'empty', 'empty', 'empty', 'empty', 'empty'];
      rngShuffle(types, this.getRng());
      this.active.vaults = types;
      this.room.setPhaseTimer(8, () => this.resolveBombVaults());
    }

    this.room.broadcastState();
    this.room.botManager.scheduleMiniGamePlay();
  }

  // -------------------- A. 🎯 BOLINHA 0–100 (RANGE/GAP) --------------------
  submitRangeBall(playerId, minVal, maxVal) {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'range_ball') {
      return { error: 'Não estamos na Bolinha 0–100.' };
    }
    const mg = this.active;
    if (!mg.participants.includes(playerId)) return { error: 'Você não está participando.' };

    const min = Math.round(Number(minVal));
    const max = Math.round(Number(maxVal));
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max > 100 || min > max) {
      return { error: 'Intervalo inválido! Escolha números entre 0 e 100.' };
    }
    const gap = max - min;
    if (gap > 30) {
      return { error: 'O gap máximo permitido é 30 (ex: 10 a 40)!' };
    }

    mg.choices[playerId] = { min, max, gap, submittedAt: Date.now() };
    this.room.broadcastState();

    if (mg.participants.every(id => mg.choices[id])) {
      this.resolveRangeBall();
    }
    return { ok: true };
  }

  resolveRangeBall() {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'range_ball') return;
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const mg = this.active;
    const rng = this.getRng();
    for (const id of mg.participants) {
      if (!mg.choices[id]) {
        const start = rngInt(rng, 0, 75);
        const end = start + 25;
        mg.choices[id] = { min: start, max: end, gap: 25, submittedAt: Date.now() + 9999 };
      }
    }

    const ball = rngInt(rng, 0, 100);
    const evaluated = mg.participants.map((id) => {
      const c = mg.choices[id];
      const hit = ball >= c.min && ball <= c.max;
      const dist = hit ? 0 : Math.min(Math.abs(ball - c.min), Math.abs(ball - c.max));
      return { id, ...c, hit, dist };
    });

    const hits = evaluated.filter(e => e.hit);
    let winnerEntry;
    if (hits.length > 0) {
      hits.sort((a, b) => a.gap - b.gap || a.submittedAt - b.submittedAt);
      winnerEntry = hits[0];
    } else {
      // Se ninguém acertar: vence quem chegou mais perto!
      evaluated.sort((a, b) => a.dist - b.dist || a.gap - b.gap || a.submittedAt - b.submittedAt);
      winnerEntry = evaluated[0];
    }

    const award = this.room.awardLegendaryCard(winnerEntry.id);
    const winner = this.room.players.get(winnerEntry.id);

    const breakdown = evaluated.map((e) => {
      const p = this.room.players.get(e.id);
      const isWin = e.id === winnerEntry.id;
      return {
        playerId: e.id,
        name: p?.name || 'Jogador',
        emoji: p?.emoji || '🎯',
        role: isWin ? 'winner' : 'participant',
        delta: isWin && award?.convertedOld ? 100 : 0,
        newScore: p?.score || 0,
        note: isWin
          ? `[${e.min}–${e.max}] (gap ${e.gap}) → ✨ ${award?.card?.emoji} ${award?.card?.name}${award?.convertedOld ? ' (+100 antiga)' : ''}`
          : `[${e.min}–${e.max}] (${e.hit ? `acertou, gap ${e.gap}` : `dist ${e.dist}`})`
      };
    });

    this.finishMiniGameReveal({
      winnerId: winnerEntry.id,
      isDraw: false,
      ball,
      legendaryAwarded: award?.card ? { name: award.card.name, emoji: award.card.emoji } : null,
      summary: `🎯 A BOLINHA CAIU NO ${ball}! ${winner?.emoji} ${winner?.name} (${winnerEntry.hit ? `gap ${winnerEntry.gap}` : `mais perto, dist ${winnerEntry.dist}`}) ganhou ✨ ${award?.card?.emoji} ${award?.card?.name}!`,
      breakdown
    });
  }

  // -------------------- B. ✂️ PEDRA, PAPEL E TESOURA MD3 (SALAS PARES) --------------------
  submitRps(playerId, move) {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'rps_md3') {
      return { error: 'Não estamos no Pedra, Papel e Tesoura.' };
    }
    if (!RPS_MOVES.includes(move)) {
      return { error: 'Jogada inválida! Escolha Pedra, Papel ou Tesoura.' };
    }
    const mg = this.active;
    const match = mg.matches.find(m => !m.winnerId && (m.p1 === playerId || m.p2 === playerId));
    if (!match) return { error: 'Sua mesa já terminou ou você não está jogando.' };

    match.moves[playerId] = move;
    this.room.broadcastState();

    const activeMatches = mg.matches.filter(m => !m.winnerId);
    if (activeMatches.every(m => m.moves[m.p1] && m.moves[m.p2])) {
      this.resolveRpsRound();
    }
    return { ok: true };
  }

  resolveRpsRound() {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'rps_md3') return;
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const mg = this.active;
    const activeMatches = mg.matches.filter(m => !m.winnerId);

    const rng = this.getRng();
    for (const m of activeMatches) {
      const m1 = m.moves[m.p1] || RPS_MOVES[rngInt(rng, 0, 2)];
      const m2 = m.moves[m.p2] || RPS_MOVES[rngInt(rng, 0, 2)];
      m.roundsPlayed += 1;

      if (rpsBeats(m1, m2)) {
        m.score1 += 1;
        m.lastRoundResult = { m1, m2, roundWinner: m.p1 };
      } else if (rpsBeats(m2, m1)) {
        m.score2 += 1;
        m.lastRoundResult = { m1, m2, roundWinner: m.p2 };
      } else {
        m.lastRoundResult = { m1, m2, roundWinner: null };
      }

      if (m.score1 >= 2) {
        m.winnerId = m.p1;
        m.finishedAt = Date.now();
      } else if (m.score2 >= 2) {
        m.winnerId = m.p2;
        m.finishedAt = Date.now();
      } else if (m.roundsPlayed >= 5) {
        // Desempate de segurança após 5 mãos: maior placar vence; empate real decide 50/50 no PRNG da sala
        if (m.score1 > m.score2) {
          m.winnerId = m.p1;
        } else if (m.score2 > m.score1) {
          m.winnerId = m.p2;
        } else {
          m.winnerId = this.getRng()() < 0.5 ? m.p1 : m.p2;
        }
        m.finishedAt = Date.now();
      }
      m.moves = {};
    }

    const remaining = mg.matches.filter(m => !m.winnerId);
    if (remaining.length > 0) {
      mg.rpsRound += 1;
      this.room.setPhaseTimer(7, () => this.resolveRpsRound());
      this.room.broadcastState();
      this.room.botManager.scheduleMiniGamePlay();
      return;
    }

    // Todas as mesas terminaram! Distribui Cartas Lendárias conforme calibração (máx 2 em 6-8 jogadores)
    const winners = mg.matches
      .map(m => ({
        playerId: m.winnerId,
        roundsPlayed: m.roundsPlayed,
        finishedAt: m.finishedAt || Date.now()
      }))
      .sort((a, b) => a.roundsPlayed - b.roundsPlayed || a.finishedAt - b.finishedAt);

    const maxLegendaries = mg.participants.length >= 6 ? 2 : winners.length;
    const breakdown = [];
    const legendaryNames = [];

    winners.forEach((w, idx) => {
      const p = this.room.players.get(w.playerId);
      if (!p) return;
      if (idx < maxLegendaries) {
        const award = this.room.awardLegendaryCard(p.id);
        legendaryNames.push(`${p.emoji} ${p.name} (${award?.card?.emoji} ${award?.card?.name})`);
        breakdown.push({
          playerId: p.id,
          name: p.name,
          emoji: p.emoji,
          role: 'winner',
          delta: award?.convertedOld ? 100 : 0,
          newScore: p.score,
          note: `✂️ Venceu MD3 (${w.roundsPlayed} mãos) → ✨ ${award?.card?.emoji} ${award?.card?.name}`
        });
      } else {
        p.score += 75;
        if (p.score >= 0) p.inDebt = false;
        breakdown.push({
          playerId: p.id,
          name: p.name,
          emoji: p.emoji,
          role: 'winner',
          delta: 75,
          newScore: p.score,
          note: '✂️ Venceu mesa (+75 PTS)'
        });
      }
    });

    this.finishMiniGameReveal({
      winnerId: winners[0]?.playerId || null,
      isDraw: false,
      summary: `✂️ FIM DO PPT MD3! Lendária para: ${legendaryNames.join(' • ')}!`,
      breakdown
    });
  }

  // -------------------- C. ⏱️ RELÓGIO CEGO (PARE NOS 5.00s) --------------------
  submitBlindClock(playerId) {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'blind_clock') {
      return { error: 'Não estamos no Relógio Cego.' };
    }
    const mg = this.active;
    if (!mg.participants.includes(playerId)) return { error: 'Você não está participando.' };
    if (mg.choices[playerId]) return { error: 'Você já parou o relógio!' };

    // Validação 100% server-side!
    const elapsedMs = Math.max(0, Date.now() - mg.startedAt);
    const diffMs = Math.abs(elapsedMs - mg.targetMs);
    mg.choices[playerId] = { elapsedMs, diffMs };
    this.room.broadcastState();

    if (mg.participants.every(id => mg.choices[id])) {
      this.resolveBlindClock();
    }
    return { ok: true, elapsedMs };
  }

  resolveBlindClock() {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'blind_clock') return;
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const mg = this.active;
    const participatedIds = mg.participants.filter(id => Boolean(mg.choices[id]));

    if (participatedIds.length === 0) {
      const breakdown = mg.participants.map((id) => {
        const p = this.room.players.get(id);
        return {
          playerId: id,
          name: p?.name || 'Jogador',
          emoji: p?.emoji || '⏱️',
          role: 'participant',
          delta: 0,
          newScore: p?.score || 0,
          note: 'Não apertou o botão'
        };
      });
      this.finishMiniGameReveal({
        winnerId: null,
        isDraw: true,
        summary: '⏱️ RELÓGIO CEGO! Ninguém apertou o botão a tempo — nenhuma Carta Lendária entregue!',
        breakdown
      });
      return;
    }

    for (const id of mg.participants) {
      if (!mg.choices[id]) {
        mg.choices[id] = { elapsedMs: 9000, diffMs: 4000, didNotPlay: true };
      }
    }

    const ranked = mg.participants
      .map(id => ({ id, ...mg.choices[id] }))
      .sort((a, b) => Number(Boolean(a.didNotPlay)) - Number(Boolean(b.didNotPlay)) || a.diffMs - b.diffMs);

    const best = ranked[0];
    const award = this.room.awardLegendaryCard(best.id);
    const winner = this.room.players.get(best.id);

    const breakdown = ranked.map((r, idx) => {
      const p = this.room.players.get(r.id);
      const sec = (r.elapsedMs / 1000).toFixed(2);
      return {
        playerId: r.id,
        name: p?.name || 'Jogador',
        emoji: p?.emoji || '⏱️',
        role: idx === 0 ? 'winner' : 'participant',
        delta: idx === 0 && award?.convertedOld ? 100 : 0,
        newScore: p?.score || 0,
        note: r.didNotPlay
          ? 'Não apertou o botão'
          : idx === 0
            ? `${sec}s (erro ${r.diffMs}ms) → ✨ ${award?.card?.emoji} ${award?.card?.name}`
            : `${sec}s (erro ${r.diffMs}ms)`
      };
    });

    this.finishMiniGameReveal({
      winnerId: best.id,
      isDraw: false,
      summary: `⏱️ RELÓGIO CEGO! ${winner?.emoji} ${winner?.name} cravou ${(best.elapsedMs / 1000).toFixed(2)}s e ganhou ✨ ${award?.card?.emoji} ${award?.card?.name}!`,
      breakdown
    });
  }

  // -------------------- D. 👑 MENOR NÚMERO ÚNICO (1 A 10) --------------------
  submitLowestUnique(playerId, number) {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'lowest_unique') {
      return { error: 'Não estamos no Menor Número Único.' };
    }
    const mg = this.active;
    if (!mg.participants.includes(playerId)) return { error: 'Você não está participando.' };
    const n = Math.round(Number(number));
    if (!Number.isInteger(n) || n < 1 || n > 10) {
      return { error: 'Escolha um número de 1 a 10!' };
    }

    mg.choices[playerId] = { number: n, submittedAt: Date.now() };
    this.room.broadcastState();

    if (mg.participants.every(id => mg.choices[id])) {
      this.resolveLowestUnique();
    }
    return { ok: true };
  }

  resolveLowestUnique() {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'lowest_unique') return;
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const mg = this.active;
    const rng = this.getRng();
    for (const id of mg.participants) {
      if (!mg.choices[id]) {
        mg.choices[id] = { number: rngInt(rng, 1, 10), submittedAt: Date.now() + 9999 };
      }
    }

    const counts = {};
    for (const id of mg.participants) {
      const num = mg.choices[id].number;
      counts[num] = (counts[num] || 0) + 1;
    }

    const uniques = mg.participants
      .filter(id => counts[mg.choices[id].number] === 1)
      .sort((a, b) => mg.choices[a].number - mg.choices[b].number);

    if (uniques.length === 0 && mg.attempt < mg.maxAttempts) {
      mg.attempt += 1;
      mg.choices = {};
      this.room.setPhaseTimer(6, () => this.resolveLowestUnique());
      this.room.broadcastState();
      this.room.botManager.scheduleMiniGamePlay();
      return;
    }

    if (uniques.length > 0) {
      const winnerId = uniques[0];
      const award = this.room.awardLegendaryCard(winnerId);
      const winner = this.room.players.get(winnerId);
      const winNum = mg.choices[winnerId].number;

      const breakdown = mg.participants.map((id) => {
        const p = this.room.players.get(id);
        const num = mg.choices[id].number;
        const isWin = id === winnerId;
        return {
          playerId: id,
          name: p?.name || 'Jogador',
          emoji: p?.emoji || '👑',
          role: isWin ? 'winner' : 'participant',
          delta: isWin && award?.convertedOld ? 100 : 0,
          newScore: p?.score || 0,
          note: isWin
            ? `Nº ${num} (ÚNICO!) → ✨ ${award?.card?.emoji} ${award?.card?.name}`
            : `Nº ${num}${counts[num] > 1 ? ' (anulado!)' : ''}`
        };
      });

      this.finishMiniGameReveal({
        winnerId,
        isDraw: false,
        summary: `👑 MENOR ÚNICO! ${winner?.emoji} ${winner?.name} escolheu ${winNum} sozinho e ganhou ✨ ${award?.card?.emoji} ${award?.card?.name}!`,
        breakdown
      });
    } else {
      const breakdown = mg.participants.map((id) => {
        const p = this.room.players.get(id);
        return {
          playerId: id,
          name: p?.name || 'Jogador',
          emoji: p?.emoji || '👑',
          role: 'participant',
          delta: 0,
          newScore: p?.score || 0,
          note: `Nº ${mg.choices[id].number} (todos empatados!)`
        };
      });
      this.finishMiniGameReveal({
        winnerId: null,
        isDraw: true,
        summary: '🤝 Todos escolheram números repetidos nas 2 tentativas! Ninguém levou a Lendária!',
        breakdown
      });
    }
  }

  // -------------------- E. 💣 COFRES EXPLOSIVOS (9 COFRES: 1 BAÚ + 3 BOMBAS) --------------------
  submitBombVault(playerId, vaultIndex) {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'bomb_vaults') {
      return { error: 'Não estamos nos Cofres Explosivos.' };
    }
    const mg = this.active;
    if (!mg.participants.includes(playerId)) return { error: 'Você não está participando.' };
    const idx = Number(vaultIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx > 8) {
      return { error: 'Cofre inválido! Escolha de 0 a 8.' };
    }

    mg.choices[playerId] = { vaultIndex: idx, submittedAt: Date.now() };
    this.room.broadcastState();

    if (mg.participants.every(id => mg.choices[id])) {
      this.resolveBombVaults();
    }
    return { ok: true };
  }

  resolveBombVaults() {
    if (this.room.phase !== 'MINIGAME_PLAY' || !this.active || this.active.type !== 'bomb_vaults') return;
    this.room.clearPhaseTimer();
    this.room.botManager.clearTimers();

    const mg = this.active;
    const rng = this.getRng();
    for (const id of mg.participants) {
      if (!mg.choices[id]) {
        mg.choices[id] = { vaultIndex: rngInt(rng, 0, 8), submittedAt: Date.now() + 9999 };
      }
    }

    const evaluated = mg.participants.map((id) => {
      const c = mg.choices[id];
      const kind = mg.vaults[c.vaultIndex]; // 'treasure' | 'bomb' | 'empty'
      return { id, ...c, kind };
    });

    const treasureFinders = evaluated
      .filter(e => e.kind === 'treasure')
      .sort((a, b) => a.submittedAt - b.submittedAt);
    const survivors = evaluated
      .filter(e => e.kind !== 'bomb')
      .sort((a, b) => a.submittedAt - b.submittedAt);

    // Quem achar o Baú leva Lendária; se ninguém achar, sorteio justo (PRNG) entre os sobreviventes!
    const winnerId =
      treasureFinders.length > 0
        ? treasureFinders[0].id
        : survivors.length > 0
          ? survivors[rngInt(rng, 0, survivors.length - 1)].id
          : null;

    const award = winnerId ? this.room.awardLegendaryCard(winnerId) : null;
    const winner = winnerId ? this.room.players.get(winnerId) : null;

    const breakdown = evaluated.map((e) => {
      const p = this.room.players.get(e.id);
      if (!p) return null;
      if (e.id === winnerId) {
        return {
          playerId: p.id,
          name: p.name,
          emoji: p.emoji,
          role: 'winner',
          delta: award?.convertedOld ? 100 : 0,
          newScore: p.score,
          note: `${e.kind === 'treasure' ? '🏆 Achou o Baú!' : '🛡️ Sobrevivente mais rápido!'} → ✨ ${award?.card?.emoji} ${award?.card?.name}`
        };
      }
      if (e.kind === 'bomb') {
        const penalty = p.inDebt ? 0 : -50;
        p.score += penalty;
        return {
          playerId: p.id,
          name: p.name,
          emoji: p.emoji,
          role: 'loser',
          delta: penalty,
          newScore: p.score,
          note: p.inDebt ? '💣 Bomba (imune por dívida)' : '💣 Explodiu (-50 PTS)'
        };
      }
      if (e.kind === 'treasure') {
        p.score += 75;
        if (p.score >= 0) p.inDebt = false;
        return {
          playerId: p.id,
          name: p.name,
          emoji: p.emoji,
          role: 'participant',
          delta: 75,
          newScore: p.score,
          note: '🏆 Também achou o Baú (+75 PTS)'
        };
      }
      return {
        playerId: p.id,
        name: p.name,
        emoji: p.emoji,
        role: 'participant',
        delta: 0,
        newScore: p.score,
        note: '📦 Cofre vazio (escapou!)'
      };
    }).filter(Boolean);

    this.finishMiniGameReveal({
      winnerId,
      isDraw: !winnerId,
      vaults: mg.vaults,
      summary: winnerId
        ? `💣 COFRES EXPLOSIVOS! ${winner?.emoji} ${winner?.name} levou ✨ ${award?.card?.emoji} ${award?.card?.name}!`
        : '💥 TODO MUNDO EXPLODIU NOS COFRES! Ninguém levou a Lendária!',
      breakdown
    });
  }

  // ==================== SERIALIZAÇÃO SEGURA ====================
  getPublicState() {
    if (!this.active) return null;
    const mg = this.active;
    const isReveal = this.room.phase === 'MINIGAME_REVEAL';

    const challenger = mg.challengerId ? this.room.players.get(mg.challengerId) : null;
    const defender = mg.defenderId ? this.room.players.get(mg.defenderId) : null;

    const getNameObj = (id) => {
      const p = this.room.players.get(id);
      return p ? { id: p.id, name: p.name, emoji: p.emoji, score: p.score } : null;
    };

    return {
      type: mg.type,
      isLegendaryEvent: Boolean(mg.isLegendaryEvent),
      isDuelMoment: Boolean(mg.isDuelMoment),
      duelRound: mg.duelRound || this.room.round,
      triggeredBy: mg.triggeredBy,
      challenger: challenger
        ? { id: challenger.id, name: challenger.name, emoji: challenger.emoji, score: challenger.score }
        : null,
      defender: defender
        ? { id: defender.id, name: defender.name, emoji: defender.emoji, score: defender.score }
        : null,
      maxDuelBet: this.getDuelMaxBet(),
      duelBet: mg.duelBet,
      duelBetLocked: mg.duelBetLocked,
      effectiveBet: mg.effectiveBet,
      honorPot: mg.honorPot,
      groupBets: mg.groupBets,
      spectatorBets: mg.spectatorBets,
      attempt: mg.attempt,
      maxAttempts: mg.maxAttempts,
      participants: mg.participants,
      startedAt: mg.startedAt || null,
      targetMs: mg.targetMs || null,
      hideAfterMs: mg.hideAfterMs || null,
      // ANTI-CHEAT: durante MINIGAME_PLAY, nunca vaza escolhas secretas (apenas quem já escolheu!)
      committedPlayerIds:
        mg.type === 'rps_md3'
          ? mg.matches.flatMap(m => Object.keys(m.moves || {}))
          : Object.keys(mg.choices || {}),
      matches:
        mg.type === 'rps_md3'
          ? mg.matches.map(m => ({
              matchId: m.matchId,
              p1: getNameObj(m.p1),
              p2: getNameObj(m.p2),
              score1: m.score1,
              score2: m.score2,
              roundsPlayed: m.roundsPlayed,
              winnerId: m.winnerId,
              lastRoundResult: m.lastRoundResult
            }))
          : null,
      rpsRound: mg.rpsRound || 1,
      vaults: isReveal && mg.type === 'bomb_vaults' ? mg.vaults : null,
      lastTieChoices: mg.lastTieChoices || null,
      board: mg.type === 'tic_tac_toe' ? mg.board : null,
      currentTurnId: mg.type === 'tic_tac_toe' ? mg.currentTurnId : null,
      turnEndTime: mg.type === 'tic_tac_toe' ? mg.turnEndTime : null,
      winLine: isReveal ? mg.winLine : null,
      result: isReveal ? mg.result : null
    };
  }

  getPrivateState(playerId) {
    if (!this.active) return null;
    const mg = this.active;
    let myChoice = mg.choices?.[playerId] ?? null;
    if (mg.type === 'rps_md3') {
      const m = mg.matches.find(mt => mt.p1 === playerId || mt.p2 === playerId);
      myChoice = m?.moves?.[playerId] ?? null;
    }
    return {
      myGroupBet: mg.groupBets?.[playerId] ?? null,
      mySpectatorBet: mg.spectatorBets?.[playerId] || null,
      myChoice
    };
  }
}
