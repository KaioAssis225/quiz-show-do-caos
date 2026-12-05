import { rngShuffle } from '../rng.js';

export const FINANCIAL_SINGLE_CARDS = new Set([
  'point_thief',
  'point_tax',
  'legend_bank_heist',
  'legend_royal_leech'
]);

export const GLOBAL_CHAOS_CARD_IDS = [
  'sudden_death',
  'robin_hood',
  'hand_swap',
  'studio_blackout',
  'money_rain',
  'musical_chairs',
  'hyper_inflation',
  'mirror_room',
  'time_bomb'
];

function pushDefaultSelfFeed(room, player, card) {
  room.pushFeed(
    `${player.emoji} ${player.name} ativou ${card.emoji} ${card.name.toUpperCase()}!`,
    'self',
    { cardId: card.id, authorId: player.id, targetId: null }
  );
}

function recordGlobalSabotage(room, player) {
  player.sabotageCount = (player.sabotageCount || 0) + 1;
  room.ensureSeriesPlayerStats(player.id).sabotages += 1;
  return { cardId: null, authorId: player.id, targetId: null };
}

function beginGlobalChaos(room, player, card, meta) {
  if (!meta?.fromChaosButton) {
    recordGlobalSabotage(room, player);
  }
  if (!room.roundEffects.activeChaosCardIds.includes(card.id)) {
    room.roundEffects.activeChaosCardIds.push(card.id);
  }
  return { cardId: card.id, authorId: player.id, targetId: null };
}

/**
 * Resolve a matriz oficial de prioridade das 7 defesas contra cartas single-target.
 */
export function resolveSingleDefense(room, player, targetPlayer, card) {
  player.sabotageCount = (player.sabotageCount || 0) + 1;
  room.ensureSeriesPlayerStats(player.id).sabotages += 1;
  let victim = targetPlayer;
  let victimFx = room.getPlayerEffects(victim.id);
  let attackerForCard = player;
  const isFinancial = FINANCIAL_SINGLE_CARDS.has(card.id);
  let reflected = false;

  const singleFeedMeta = { cardId: card.id, authorId: player.id, targetId: targetPlayer?.id || null };

  if (victimFx.vipBunker) {
    victimFx.defended = true;
    room.ensureSeriesPlayerStats(victim.id).defenses += 1;
    room.pushFeed(
      `🚪 BUNKER VIP! ${victim.name} blindou totalmente ${card.emoji} ${card.name} de ${player.name}!`,
      'shield',
      singleFeedMeta
    );
    return { blocked: true };
  }

  if (victimFx.mirrors > 0) {
    victimFx.mirrors -= 1;
    victimFx.defended = true;
    room.ensureSeriesPlayerStats(victim.id).defenses += 1;
    room.pushFeed(
      `🪞 ESPELHO MÁGICO! ${victim.name} refletiu ${card.emoji} ${card.name} de volta para ${player.name}!`,
      'reflect',
      singleFeedMeta
    );
    attackerForCard = victim;
    victim = player;
    victimFx = room.getPlayerEffects(player.id);
    reflected = true;
  }

  if (reflected) {
    // Regra Anti-Pingue-Pongue: apenas divineArmor passiva anula um ricochete.
    if (victimFx.divineArmor) {
      victimFx.defended = true;
      room.ensureSeriesPlayerStats(victim.id).defenses += 1;
      room.pushFeed(
        `🛡️ ARMADURA DIVINA! ${victim.name} anulou o ricochete de ${card.emoji} ${card.name}!`,
        'shield',
        singleFeedMeta
      );
      return { blocked: true };
    }
  } else {
    if (victimFx.divineArmor) {
      victimFx.defended = true;
      room.ensureSeriesPlayerStats(victim.id).defenses += 1;
      room.pushFeed(
        `🛡️ ARMADURA DIVINA! ${victim.name} é IMUNE a ${card.emoji} ${card.name} de ${player.name}!`,
        'shield',
        singleFeedMeta
      );
      return { blocked: true };
    }
    if (victimFx.lightningRod > 0) {
      victimFx.lightningRod -= 1;
      victimFx.defended = true;
      room.ensureSeriesPlayerStats(victim.id).defenses += 1;
      victim.score += 60;
      if (victim.score >= 0) victim.inDebt = false;
      room.pushFeed(
        `⚡ PARA-RAIOS! ${victim.name} absorveu ${card.emoji} ${card.name} de ${player.name} e faturou +60 PTS!`,
        'shield',
        singleFeedMeta
      );
      return { blocked: true };
    }
    if (isFinancial && victimFx.shadyLawyer) {
      victimFx.defended = true;
      room.ensureSeriesPlayerStats(victim.id).defenses += 1;
      player.score -= 50;
      room.pushFeed(
        `💼 ADVOGADO DE PORTA DE CADEIA! ${victim.name} anulou ${card.emoji} ${card.name} e multou ${player.name} em -50 PTS!`,
        'shield',
        singleFeedMeta
      );
      return { blocked: true };
    }
    if (victimFx.shields > 0) {
      victimFx.shields -= 1;
      victimFx.defended = true;
      room.ensureSeriesPlayerStats(victim.id).defenses += 1;
      room.pushFeed(
        `🛡️ ESCUDO DE TEFLON! ${victim.name} bloqueou ${card.emoji} ${card.name} de ${player.name}!`,
        'shield',
        singleFeedMeta
      );
      return { blocked: true };
    }
    if (victimFx.decoyArmed) {
      victimFx.decoyArmed = false;
      victimFx.defended = true;
      room.ensureSeriesPlayerStats(victim.id).defenses += 1;
      room.pushFeed(
        `🎭 CARTA-ISCA! ${card.emoji} ${card.name} de ${player.name} explodiu em confete falso na mão de ${victim.name}!`,
        'shield',
        singleFeedMeta
      );
      return { blocked: true };
    }
  }

  return {
    blocked: false,
    victim,
    victimFx,
    attackerForCard,
    reflected,
    singleFeedMeta
  };
}

function applySingleResolved(ctx, applyEffectFn, { emitDefaultFeed = true } = {}) {
  const { room, player, target, card } = ctx;
  const resolution = ctx.defenseResult || resolveSingleDefense(room, player, target, card);
  if (resolution.blocked) return;

  const { victim, victimFx, attackerForCard, reflected, singleFeedMeta } = resolution;
  applyEffectFn({ victim, victimFx, attackerForCard, reflected, singleFeedMeta, room, player, card });

  if (!emitDefaultFeed) return;

  victimFx.attackedBy.push({
    by: attackerForCard.name,
    emoji: card.emoji,
    cardName: card.name
  });

  if (!reflected) {
    room.pushFeed(
      `${player.emoji} ${player.name} lançou ${card.emoji} ${card.name.toUpperCase()} em 🎯 ${victim.name}!`,
      'attack',
      singleFeedMeta
    );
  }
}

const SIMPLE_SELF_EFFECTS = {
  teflon_shield: ({ fx }) => { fx.shields += 1; },
  magic_mirror: ({ fx }) => { fx.mirrors += 1; },
  diplomatic_immunity: ({ fx }) => { fx.diplomaticImmunity = true; },
  lightning_rod: ({ fx }) => { fx.lightningRod += 1; },
  shady_lawyer: ({ fx }) => { fx.shadyLawyer = true; },
  vip_bunker: ({ fx }) => { fx.vipBunker = true; },
  decoy_card: ({ fx }) => { fx.decoyArmed = true; },
  hand_lock: ({ fx }) => { fx.handLock = true; },
  double_points: ({ fx }) => { fx.doublePoints = true; },
  hot_streak: ({ fx }) => { fx.hotStreak = true; },
  error_insurance: ({ fx }) => { fx.errorInsurance = true; },
  quick_bonus: ({ fx }) => { fx.quickBonus += 75; },
  oracle_5050: ({ fx }) => { fx.oracle5050 = true; },
  xray_scan: ({ fx }) => { fx.xrayScan = true; },
  nerd_peek: ({ fx }) => { fx.nerdPeek = true; },
  extra_time: ({ fx }) => { fx.extraTime = true; },
  second_chance: ({ fx }) => { fx.secondChance = true; },
  high_roller: ({ fx }) => { fx.highRoller = true; },
  host_whisper: ({ fx }) => { fx.hostWhisper = true; },
  merchant_coupon: ({ player }) => { player.merchantCouponActive = true; },
  legend_divine_armor: ({ fx }) => {
    fx.divineArmor = true;
    fx.diplomaticImmunity = true;
    fx.mirrors += 1;
  },
  legend_supreme_oracle: ({ fx }) => { fx.supremeOracle = true; },
  legend_triple_or_nothing: ({ fx }) => { fx.tripleOrNothing = true; },
  legend_rigged_judge: ({ fx }) => { fx.riggedJudge = true; },
  legend_time_freeze: ({ fx }) => { fx.timeFreeze = true; }
};

const SIMPLE_SINGLE_EFFECTS = {
  squid_ink: ({ victimFx }) => { victimFx.ink = true; },
  arctic_ice: ({ victimFx }) => { victimFx.ice = true; },
  shaky_buttons: ({ victimFx }) => { victimFx.shaky = true; },
  half_time: ({ victimFx }) => { victimFx.halfTime = true; },
  babel_curse: ({ victimFx }) => { victimFx.babelLang = 'AUTO'; },
  runaway_button: ({ victimFx }) => { victimFx.runaway = true; },
  cracked_screen: ({ victimFx }) => { victimFx.cracked = true; },
  stage_pigeon: ({ victimFx }) => { victimFx.pigeon = true; },
  tiny_text: ({ victimFx }) => { victimFx.tinyText = true; },
  tv_static: ({ victimFx }) => { victimFx.tvStatic = true; },
  point_tax: ({ victimFx }) => { victimFx.pointTax = true; },
  fake_popups: ({ victimFx }) => { victimFx.fakePopups = true; },
  butter_fingers: ({ victimFx }) => { victimFx.butterFingers = true; },
  blackout_flashlight: ({ victimFx }) => { victimFx.flashlight = true; },
  slow_motion: ({ victimFx }) => { victimFx.slowMotion = true; },
  fake_hint: ({ victimFx }) => { victimFx.fakeHint = true; },
  chaos_siren: ({ victimFx }) => { victimFx.chaosSiren = true; }
};

const SINGLE_DEBUFF_ACTIVE_CHECKS = {
  squid_ink: (fx) => Boolean(fx?.ink),
  arctic_ice: (fx) => Boolean(fx?.ice),
  shaky_buttons: (fx) => Boolean(fx?.shaky),
  half_time: (fx) => Boolean(fx?.halfTime),
  babel_curse: (fx) => Boolean(fx?.babelLang),
  runaway_button: (fx) => Boolean(fx?.runaway),
  cracked_screen: (fx) => Boolean(fx?.cracked),
  stage_pigeon: (fx) => Boolean(fx?.pigeon),
  tiny_text: (fx) => Boolean(fx?.tinyText),
  tv_static: (fx) => Boolean(fx?.tvStatic),
  point_tax: (fx) => Boolean(fx?.pointTax),
  fake_popups: (fx) => Boolean(fx?.fakePopups),
  butter_fingers: (fx) => Boolean(fx?.butterFingers),
  blackout_flashlight: (fx) => Boolean(fx?.flashlight),
  slow_motion: (fx) => Boolean(fx?.slowMotion),
  fake_hint: (fx) => Boolean(fx?.fakeHint),
  chaos_siren: (fx) => Boolean(fx?.chaosSiren)
};

/**
 * Indica se um debuff single-target não acumulável já está ativo no alvo nesta rodada.
 */
export function isSingleDebuffAlreadyActive(cardId, targetFx) {
  const check = SINGLE_DEBUFF_ACTIVE_CHECKS[cardId];
  return typeof check === 'function' ? check(targetFx) : false;
}

export const CARD_HANDLERS = {};

for (const [cardId, applyFn] of Object.entries(SIMPLE_SELF_EFFECTS)) {
  CARD_HANDLERS[cardId] = (ctx) => {
    const myFx = ctx.fx || ctx.room.getPlayerEffects(ctx.player.id);
    applyFn({ ...ctx, fx: myFx });
    pushDefaultSelfFeed(ctx.room, ctx.player, ctx.card);
  };
}

for (const [cardId, applyFn] of Object.entries(SIMPLE_SINGLE_EFFECTS)) {
  CARD_HANDLERS[cardId] = (ctx) => {
    applySingleResolved(ctx, applyFn);
  };
}

CARD_HANDLERS.clean_wipe = ({ room, player, card, fx }) => {
  const myFx = fx || room.getPlayerEffects(player.id);
  if (room.phase === 'QUESTION') {
    if (room.hasActiveDebuffForCleanWipe(myFx)) {
      room.ensureSeriesPlayerStats(player.id).defenses += 1;
    }
    room.applyCleanWipeToEffects(myFx);
    if (myFx.hostWhisper && room.currentQuestion) {
      const disp = room.getDisplayedQuestionForPlayer(player.id);
      myFx.hostWhisperHint = room.computeHostWhisperHint(
        disp.options,
        room.currentQuestion.correctIndex,
        room.getRoomLanguage()
      );
    }
    room.pushFeed(
      `🧽 PANO DE MICROFIBRA! ${player.name} limpou todos os debuffs na hora!`,
      'shield',
      { cardId: card.id, authorId: player.id, targetId: null }
    );
    return;
  }
  myFx.cleanWipePending = true;
  pushDefaultSelfFeed(room, player, card);
};

CARD_HANDLERS.legend_midas_touch = ({ room, player, card }) => {
  const normalHandCount = player.hand.filter(c => !c.isLegendary).length;
  const midasBonus = Math.min(150, Math.max(60, normalHandCount * 30));
  player.score += midasBonus;
  if (player.score >= 0) player.inDebt = false;
  player.midasFreeBuys = (player.midasFreeBuys || 0) + 1;
  room.pushFeed(
    `✋ MÃO DE MIDAS! ${player.name} faturou +${midasBonus} PTS e 1 carta GRÁTIS no Mercador!`,
    'self',
    { cardId: card.id, authorId: player.id, targetId: null }
  );
};

CARD_HANDLERS.legend_clone_card = ({ room, player, card, fx, meta = {} }) => {
  const myFx = fx || room.getPlayerEffects(player.id);
  const normalCardsInHand = player.hand.filter(c => !c.isLegendary);
  let source = null;
  if (meta?.sourceCardInstanceId) {
    source = normalCardsInHand.find(c => c.instanceId === meta.sourceCardInstanceId) || null;
  }
  if (!source && normalCardsInHand.length > 0) {
    source = [...normalCardsInHand].sort((a, b) => (b.cost || 0) - (a.cost || 0))[0];
  }
  if (!source && myFx.lastNormalCardPlayed && !myFx.lastNormalCardPlayed.isLegendary) {
    source = myFx.lastNormalCardPlayed;
  }
  if (source) {
    const cloned = room.deck.cloneNormalCard(source);
    if (cloned) player.hand.push(cloned);
    room.pushFeed(
      `🧬 CLONAGEM! ${player.name} duplicou ${source.emoji} ${source.name}!`,
      'self',
      { cardId: card.id, authorId: player.id, targetId: null }
    );
  } else {
    const drawn = room.deck.draw(2);
    player.hand.push(...drawn);
    room.pushFeed(
      `🧬 CLONAGEM! ${player.name} estava sem cartas normais e comprou +2 cartas do baralho!`,
      'self',
      { cardId: card.id, authorId: player.id, targetId: null }
    );
  }
};

CARD_HANDLERS.point_thief = (ctx) => {
  applySingleResolved(ctx, ({ victimFx, attackerForCard }) => {
    if (!victimFx.pointThieves.includes(attackerForCard.id)) {
      victimFx.pointThieves.push(attackerForCard.id);
    }
  });
};

CARD_HANDLERS.legend_royal_leech = (ctx) => {
  applySingleResolved(ctx, ({ victimFx, attackerForCard }) => {
    if (!victimFx.royalLeeches.includes(attackerForCard.id)) {
      victimFx.royalLeeches.push(attackerForCard.id);
    }
  });
};

CARD_HANDLERS.legend_bank_heist = (ctx) => {
  applySingleResolved(
    ctx,
    ({ room, victim, victimFx, attackerForCard, singleFeedMeta }) => {
      const maxSteal = Math.round(room.settings.targetScore * 0.15);
      if (victim.score <= 0 || victim.inDebt) {
        attackerForCard.score += 100;
        if (attackerForCard.score >= 0) attackerForCard.inDebt = false;
        room.pushFeed(
          `💰 ASSALTO AO BANCO! ${victim.name} estava quebrado — ${attackerForCard.name} levou +100 PTS da Casa!`,
          'chaos',
          singleFeedMeta
        );
      } else {
        const rawSteal = Math.max(100, Math.round(victim.score * 0.2));
        const stolen = Math.min(maxSteal, victim.score, rawSteal);
        victim.score -= stolen;
        victimFx.lostPointsToSabotage = stolen > 0;
        attackerForCard.score += stolen;
        if (attackerForCard.score >= 0) attackerForCard.inDebt = false;
        room.pushFeed(
          `💰 ASSALTO AO BANCO! ${attackerForCard.name} roubou ${stolen} PTS de ${victim.name}!`,
          'attack',
          singleFeedMeta
        );
      }
    },
    { emitDefaultFeed: false }
  );
};

// ==================== CARTAS DE CAOS GLOBAL (9) ====================
CARD_HANDLERS.sudden_death = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  room.roundEffects.suddenDeath = true;
  room.pushFeed(
    `💀 CAOS GLOBAL! ${player.name} ativou MORTE SÚBITA (-150 PTS pra quem errar)!`,
    'chaos',
    chaosFeedMeta
  );
};

CARD_HANDLERS.robin_hood = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  const sorted = Array.from(room.players.values())
    .filter(p => p.connected || p.isBot)
    .sort((a, b) => b.score - a.score);
  if (sorted.length >= 2 && sorted[0].score > sorted[sorted.length - 1].score) {
    const leader = sorted[0];
    const last = sorted[sorted.length - 1];
    const leaderFx = room.getPlayerEffects(leader.id);
    if (leaderFx.diplomaticImmunity || leaderFx.divineArmor) {
      leaderFx.defended = true;
      room.ensureSeriesPlayerStats(leader.id).defenses += 1;
      room.pushFeed(
        `🕊️ ${leader.name} usou Imunidade e escapou do Robin Hood!`,
        'shield',
        chaosFeedMeta
      );
    } else if (leaderFx.vipBunker) {
      leaderFx.defended = true;
      room.ensureSeriesPlayerStats(leader.id).defenses += 1;
      room.pushFeed(
        `🚪 BUNKER VIP! ${leader.name} protegeu o placar contra o Robin Hood!`,
        'shield',
        chaosFeedMeta
      );
    } else if (leaderFx.shadyLawyer) {
      leaderFx.defended = true;
      room.ensureSeriesPlayerStats(leader.id).defenses += 1;
      player.score -= 50;
      room.pushFeed(
        `💼 ADVOGADO! ${leader.name} barrou o Robin Hood e multou ${player.name} em -50 PTS!`,
        'shield',
        chaosFeedMeta
      );
    } else {
      leader.score -= 100;
      leaderFx.lostPointsToSabotage = true;
      last.score += 100;
      if (last.score >= 0) last.inDebt = false;
      room.pushFeed(
        `🏹 ROBIN HOOD! ${leader.name} perdeu 100 PTS e ${last.name} ganhou +100 PTS!`,
        'chaos',
        chaosFeedMeta
      );
    }
  } else {
    room.pushFeed('🏹 ROBIN HOOD falhou: todos estão empatados no placar!', 'chaos', chaosFeedMeta);
  }
};

CARD_HANDLERS.hand_swap = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  const candidates = [];
  for (const p of room.players.values()) {
    const pFx = room.getPlayerEffects(p.id);
    if (pFx.diplomaticImmunity || pFx.divineArmor) {
      pFx.defended = true;
      room.ensureSeriesPlayerStats(p.id).defenses += 1;
      continue;
    }
    if (room.consumeAutoHandLock(p)) {
      continue;
    }
    if (pFx.decoyArmed || p.hand.some(c => !c.isLegendary)) {
      candidates.push(p);
    }
  }

  if (candidates.length >= 2) {
    const picked = candidates.map(p => {
      if (room.consumeDecoyForTheft(p)) {
        return { __isDecoyConfetti: true, fromName: p.name };
      }
      const normalIndices = p.hand
        .map((c, idx) => (!c.isLegendary ? idx : -1))
        .filter(idx => idx !== -1);
      const pickIdx = normalIndices[Math.floor(room.rng() * normalIndices.length)];
      return p.hand.splice(pickIdx, 1)[0];
    });

    let confettiBursts = 0;
    for (let i = 0; i < candidates.length; i++) {
      const next = candidates[(i + 1) % candidates.length];
      const item = picked[i];
      if (item.__isDecoyConfetti) {
        confettiBursts += 1;
      } else {
        next.hand.push(item);
      }
    }
    room.pushFeed(
      `🔀 TROCA-TROCA! ${player.name} girou as mãos da sala${
        confettiBursts > 0 ? ` (${confettiBursts} isca(s) viraram confete!)` : ''
      }!`,
      'chaos',
      chaosFeedMeta
    );
  } else {
    room.pushFeed(
      '🔀 TROCA-TROCA não teve jogadores elegíveis suficientes!',
      'chaos',
      chaosFeedMeta
    );
  }
};

CARD_HANDLERS.studio_blackout = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  room.roundEffects.studioBlackout = true;
  room.pushFeed(
    `💡 APAGÃO NO ESTÚDIO! ${player.name} apagou as luzes — lanterna por até 4s!`,
    'chaos',
    chaosFeedMeta
  );
};

CARD_HANDLERS.money_rain = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  room.roundEffects.moneyRain = true;
  room.pushFeed(
    `💸 CHUVA DE DINHEIRO! ${player.name} abriu +100 PTS extras para quem acertar esta rodada!`,
    'chaos',
    chaosFeedMeta
  );
};

CARD_HANDLERS.musical_chairs = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  room.roundEffects.musicalChairs = true;
  room.pushFeed(
    `🪑 CADEIRA MUSICAL! ${player.name} vai girar os ganhos da rodada no Reveal!`,
    'chaos',
    chaosFeedMeta
  );
};

CARD_HANDLERS.hyper_inflation = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  if (!room.inflationPending) {
    room.inflationPending = true;
    room.pushFeed(
      `📈 INFLAÇÃO GALOPANTE! ${player.name} dobrou (2x) os preços do próximo Mercador!`,
      'chaos',
      chaosFeedMeta
    );
  }
};

CARD_HANDLERS.mirror_room = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  room.roundEffects.mirrorRoom = true;
  room.pushFeed(
    `🪞 MODO ESPELHO! ${player.name} inverteu os botões da sala por até 7s!`,
    'chaos',
    chaosFeedMeta
  );
};

CARD_HANDLERS.time_bomb = ({ room, player, card, meta }) => {
  const chaosFeedMeta = beginGlobalChaos(room, player, card, meta);
  room.roundEffects.timeBomb = true;
  room.pushFeed(
    `💣 BOMBA-RELÓGIO! ${player.name} cortou o tempo pela metade, mas a rodada vale 2x (1,5x no Chefe)!`,
    'chaos',
    chaosFeedMeta
  );
};

// ==================== CARTAS LENDÁRIAS GLOBAIS (6) ====================
CARD_HANDLERS.legend_zeus_fury = ({ room, player, card }) => {
  recordGlobalSabotage(room, player);
  const globalFeedMeta = { cardId: card.id, authorId: player.id, targetId: null };
  let hitCount = 0;
  for (const rival of room.players.values()) {
    if (rival.id === player.id) continue;
    const rFx = room.getPlayerEffects(rival.id);
    if (rFx.diplomaticImmunity || rFx.divineArmor || rFx.vipBunker) {
      rFx.defended = true;
      room.ensureSeriesPlayerStats(rival.id).defenses += 1;
      continue;
    }
    if (rFx.lightningRod > 0) {
      rFx.lightningRod -= 1;
      rFx.defended = true;
      room.ensureSeriesPlayerStats(rival.id).defenses += 1;
      rival.score += 60;
      if (rival.score >= 0) rival.inDebt = false;
      continue;
    }
    if (rFx.shields > 0) {
      rFx.shields -= 1;
      rFx.defended = true;
      room.ensureSeriesPlayerStats(rival.id).defenses += 1;
      continue;
    }
    if (rFx.decoyArmed) {
      rFx.decoyArmed = false;
      rFx.defended = true;
      room.ensureSeriesPlayerStats(rival.id).defenses += 1;
      continue;
    }
    if (room.rng() < 0.5) rFx.ice = true;
    else rFx.ink = true;
    rFx.attackedBy.push({ by: player.name, emoji: '⚡', cardName: 'Fúria de Zeus' });
    hitCount += 1;
  }
  room.pushFeed(
    `⚡ FÚRIA DE ZEUS! ${player.name} fulminou ${hitCount} rival(is) com Gelo ou Tinta aleatório!`,
    'chaos',
    globalFeedMeta
  );
};

CARD_HANDLERS.legend_director_remote = ({ room, player, card, meta = {} }) => {
  recordGlobalSabotage(room, player);
  const globalFeedMeta = { cardId: card.id, authorId: player.id, targetId: null };
  room.roundEffects.directorRemoteUsed = true;
  const myFx = room.getPlayerEffects(player.id);
  myFx.directorBonus = 50;

  const allowedOther = room.questionBank
    .getAllowedThemes()
    .filter(t => t !== room.currentTheme);
  const allOther = room.questionBank.getThemes().filter(t => t !== room.currentTheme);
  const pool = allowedOther.length > 0 ? allowedOther : allOther;

  let nextTheme = room.currentTheme;
  if (meta?.theme && pool.includes(meta.theme)) {
    nextTheme = meta.theme;
  } else if (pool.length > 0) {
    nextTheme = pool[Math.floor(room.rng() * pool.length)];
  }

  room.currentTheme = nextTheme;
  room.currentQuestion = null;
  room.prefetchQuestion(room.round);

  room.pushFeed(
    `🎬 CONTROLE REMOTO DO DIRETOR! ${player.name} trocou o tema da pergunta para "${nextTheme}" (+50 PTS se acertar)!`,
    'chaos',
    globalFeedMeta
  );
};

CARD_HANDLERS.legend_leader_meteor = ({ room, player, card }) => {
  recordGlobalSabotage(room, player);
  const globalFeedMeta = { cardId: card.id, authorId: player.id, targetId: null };
  const sorted = Array.from(room.players.values())
    .filter(p => p.connected || p.isBot)
    .sort((a, b) => b.score - a.score);
  if (sorted.length < 2) return;

  const isAuthorSoleLeader = sorted[0].id === player.id && sorted[0].score > sorted[1].score;
  const target = isAuthorSoleLeader
    ? sorted[1]
    : sorted[0].id === player.id
      ? sorted.find(p => p.id !== player.id) || sorted[1]
      : sorted[0];

  const tFx = room.getPlayerEffects(target.id);
  if (tFx.diplomaticImmunity || tFx.divineArmor) {
    tFx.defended = true;
    room.ensureSeriesPlayerStats(target.id).defenses += 1;
    room.pushFeed(
      `☄️ METEORO NO LÍDER! ${target.name} estava imune e desviou do meteoro de ${player.name}!`,
      'shield',
      globalFeedMeta
    );
    return;
  }

  if (tFx.vipBunker) {
    tFx.defended = true;
    room.ensureSeriesPlayerStats(target.id).defenses += 1;
    tFx.ice = true;
    tFx.attackedBy.push({ by: player.name, emoji: '☄️', cardName: 'Meteoro no Líder' });
    room.pushFeed(
      `☄️ METEORO NO LÍDER! Bunker VIP salvou os pontos de ${target.name}, mas o impacto congelou o celular!`,
      'chaos',
      globalFeedMeta
    );
    return;
  }

  if (target.score <= 0 || target.inDebt) {
    player.score += 75;
    if (player.score >= 0) player.inDebt = false;
    tFx.ice = true;
    tFx.attackedBy.push({ by: player.name, emoji: '☄️', cardName: 'Meteoro no Líder' });
    room.pushFeed(
      `☄️ METEORO NO LÍDER! ${target.name} estava zerado — congelou e ${player.name} ganhou +75 PTS da Casa!`,
      'chaos',
      globalFeedMeta
    );
  } else {
    const cap = Math.round(room.settings.targetScore * 0.15);
    const dmg = Math.min(target.score, cap, Math.max(100, Math.round(target.score * 0.15)));
    target.score -= dmg;
    tFx.lostPointsToSabotage = dmg > 0;
    tFx.ice = true;
    tFx.attackedBy.push({ by: player.name, emoji: '☄️', cardName: 'Meteoro no Líder' });
    room.pushFeed(
      `☄️ METEORO NO LÍDER! ${player.name} atingiu ${target.name} (-${dmg} PTS + Gelo Ártico)!`,
      'chaos',
      globalFeedMeta
    );
  }
};

CARD_HANDLERS.legend_black_hole = ({ room, player, card }) => {
  recordGlobalSabotage(room, player);
  const globalFeedMeta = { cardId: card.id, authorId: player.id, targetId: null };
  let stolenCount = 0;
  let disintegratedBonus = 0;
  let confettiCount = 0;

  for (const rival of room.players.values()) {
    if (rival.id === player.id) continue;
    const rFx = room.getPlayerEffects(rival.id);
    if (rFx.diplomaticImmunity || rFx.divineArmor) {
      rFx.defended = true;
      room.ensureSeriesPlayerStats(rival.id).defenses += 1;
      continue;
    }
    if (room.consumeAutoHandLock(rival)) {
      continue;
    }

    const normalIndices = rival.hand
      .map((c, idx) => (!c.isLegendary ? idx : -1))
      .filter(idx => idx !== -1);

    if (rFx.decoyArmed || (normalIndices.length > 0 && rival.hand.some(c => c.id === 'decoy_card'))) {
      if (room.consumeDecoyForTheft(rival)) {
        confettiCount += 1;
        continue;
      }
    }

    if (normalIndices.length === 0) continue;

    const pickIdx = normalIndices[Math.floor(room.rng() * normalIndices.length)];
    const [stolen] = rival.hand.splice(pickIdx, 1);
    const authorNormalCount = player.hand.filter(c => !c.isLegendary).length;

    if (authorNormalCount < 5) {
      player.hand.push(stolen);
    } else {
      room.deck.discard(stolen);
      player.score += 35;
      if (player.score >= 0) player.inDebt = false;
      disintegratedBonus += 35;
    }
    stolenCount += 1;
  }

  room.pushFeed(
    `🕳️ BURACO NEGRO! ${player.name} sugou ${stolenCount} carta(s)${
      disintegratedBonus > 0 ? ` (+${disintegratedBonus} PTS em excedente)` : ''
    }${confettiCount > 0 ? ` (${confettiCount} isca(s) viraram confete!)` : ''}!`,
    'chaos',
    globalFeedMeta
  );
};

CARD_HANDLERS.legend_private_show = ({ room, player, card }) => {
  recordGlobalSabotage(room, player);
  const globalFeedMeta = { cardId: card.id, authorId: player.id, targetId: null };
  room.roundEffects.privateShowOwnerId = player.id;
  room.pushFeed(
    `🎤 SHOW PRIVADO! Holofotes só em ${player.name} (+75 PTS e 2x velocidade, rivais sem velocidade/streak)!`,
    'chaos',
    globalFeedMeta
  );
};

CARD_HANDLERS.legend_chaos_button = ({ room, player, card, meta = {} }) => {
  recordGlobalSabotage(room, player);
  const globalFeedMeta = { cardId: card.id, authorId: player.id, targetId: null };
  const eligibleIds = GLOBAL_CHAOS_CARD_IDS.filter(id => {
    if (room.roundEffects.activeChaosCardIds.includes(id)) return false;
    if (id === 'sudden_death' && room.roundEffects.suddenDeath) return false;
    if (id === 'studio_blackout' && room.roundEffects.studioBlackout) return false;
    if (id === 'money_rain' && room.roundEffects.moneyRain) return false;
    if (id === 'musical_chairs' && room.roundEffects.musicalChairs) return false;
    if (id === 'hyper_inflation' && room.inflationPending) return false;
    if (id === 'mirror_room' && room.roundEffects.mirrorRoom) return false;
    if (id === 'time_bomb' && room.roundEffects.timeBomb) return false;
    return true;
  });

  const shuffled = rngShuffle([...eligibleIds], room.rng);
  const pickedIds = shuffled.slice(0, 2);

  room.pushFeed(
    `🔴 BOTÃO VERMELHO DO CAOS! ${player.name} disparou ${pickedIds.length} efeitos globais!`,
    'chaos',
    globalFeedMeta
  );

  for (const chaosId of pickedIds) {
    const chaosDef = room.deck.getCardDef(chaosId);
    const chaosHandler = CARD_HANDLERS[chaosId];
    if (chaosDef && chaosHandler) {
      chaosHandler({
        room,
        player,
        target: null,
        card: chaosDef,
        fx: room.getPlayerEffects(player.id),
        meta: { ...meta, fromChaosButton: true }
      });
    }
  }
};
