export function getEffectiveMerchantPrice(item, privateState) {
  if (!item) return 0;
  if ((privateState?.midasFreeBuys || 0) > 0) return 0;
  if (privateState?.merchantCouponActive) return Math.round(item.cost * 0.5);
  if (privateState?.underdogActive) return Math.round(item.cost * 0.75);
  return item.cost;
}

export function getAllowedDirectorThemes(publicState) {
  const banned = new Set(publicState?.bannedThemes || []);
  const source = publicState?.allowedThemes || publicState?.themes || [];
  const allowed = source.filter(
    (t) => !banned.has(t) && t !== publicState?.currentTheme
  );
  if (allowed.length > 0) return allowed;
  return (publicState?.themes || []).filter((t) => t !== publicState?.currentTheme);
}

export function getNormalHandCards(hand = []) {
  return hand.filter((c) => !c.isLegendary);
}

export function getActiveStatusBadges(privateState, t, tCard, publicState = null) {
  const fx = privateState?.effects;
  if (!fx) return [];
  const tr = (key, vars, fallback) => (t ? t(key, vars, fallback) : fallback);
  const nerdFallback = tCard ? tCard({ id: 'nerd_peek', name: 'Cola do Nerd' }).name : 'Cola do Nerd';
  const badges = [];

  // Defesas
  if (fx.shields > 0) {
    badges.push({
      kind: 'defense',
      label: `🛡️ ${tr('effects.statusShield', { count: fx.shields }, `Escudo x${fx.shields}`)}`,
      tone: 'bg-sky-600 text-white'
    });
  }
  if (fx.mirrors > 0) {
    badges.push({
      kind: 'defense',
      label: `🪞 ${tr('effects.statusMirror', { count: fx.mirrors }, `Espelho x${fx.mirrors}`)}`,
      tone: 'bg-emerald-600 text-white'
    });
  }
  if (fx.divineArmor) {
    badges.push({
      kind: 'defense',
      label: `🛡️ ${tr('effects.statusDivineArmor', null, 'Armadura Divina')}`,
      tone: 'bg-yellow-400 text-black'
    });
  }
  if (fx.diplomaticImmunity) {
    badges.push({
      kind: 'defense',
      label: `🕊️ ${tr('effects.statusImmunity', null, 'Imunidade')}`,
      tone: 'bg-cyan-600 text-white'
    });
  }
  if (fx.lightningRod > 0) {
    badges.push({
      kind: 'defense',
      label: `⚡ ${tr('effects.statusLightningRod', { count: fx.lightningRod }, `Para-Raios x${fx.lightningRod}`)}`,
      tone: 'bg-indigo-600 text-white'
    });
  }
  if (fx.shadyLawyer) {
    badges.push({
      kind: 'defense',
      label: `💼 ${tr('effects.statusShadyLawyer', null, 'Advogado')}`,
      tone: 'bg-slate-600 text-white'
    });
  }
  if (fx.vipBunker) {
    badges.push({
      kind: 'defense',
      label: `🚪 ${tr('effects.statusVipBunker', null, 'Bunker VIP')}`,
      tone: 'bg-blue-700 text-white'
    });
  }
  if (fx.decoyArmed) {
    badges.push({
      kind: 'defense',
      label: `🎭 ${tr('effects.statusDecoy', null, 'Isca armada')}`,
      tone: 'bg-purple-600 text-white'
    });
  }
  if (fx.handLock) {
    badges.push({
      kind: 'defense',
      label: `🧱 ${tr('effects.statusHandLock', null, 'Mão trancada')}`,
      tone: 'bg-stone-600 text-white'
    });
  }
  if (fx.cleanWipePending || privateState?.cleanWipe?.pending) {
    badges.push({
      kind: 'defense',
      label: `🧽 ${tr('effects.cleanWipeArmed', null, 'Pano de Microfibra armado')}`,
      tone: 'bg-teal-600 text-white'
    });
  }
  if (fx.bossLanguageCleansed) {
    badges.push({
      kind: 'defense',
      label: `🌐 ${tr('effects.statusBossLanguageCleansed', null, 'Idioma Restaurado')}`,
      tone: 'bg-teal-500 text-black'
    });
  }

  // Buffs, Oráculos & Multiplicadores
  if (fx.doublePoints) {
    badges.push({
      kind: 'buff',
      label: `⚡ ${tr('effects.statusDouble', null, '2x Pontos')}`,
      tone: 'bg-amber-500 text-black'
    });
  }
  if (fx.hotStreak) {
    badges.push({
      kind: 'buff',
      label: `🔥 ${tr('effects.statusHotStreak', null, 'Combo 1,5x')}`,
      tone: 'bg-orange-500 text-black'
    });
  }
  if (fx.tripleOrNothing) {
    badges.push({
      kind: 'buff',
      label: `👑 ${tr('effects.statusTriple', null, '3x ou Nada')}`,
      tone: 'bg-yellow-300 text-black'
    });
  }
  if (fx.errorInsurance) {
    badges.push({
      kind: 'buff',
      label: `🛟 ${tr('effects.statusInsurance', null, 'Seguro')}`,
      tone: 'bg-teal-600 text-white'
    });
  }
  if (fx.riggedJudge) {
    badges.push({
      kind: 'buff',
      label: `⚖️ ${tr('effects.statusRiggedJudge', null, 'Juiz Comprado')}`,
      tone: 'bg-amber-400 text-black'
    });
  }
  if (fx.supremeOracle) {
    badges.push({
      kind: 'buff',
      label: `👁️ ${tr('effects.statusSupremeOracle', null, 'Oráculo Supremo')}`,
      tone: 'bg-yellow-400 text-black'
    });
  }
  if (fx.oracle5050) {
    badges.push({
      kind: 'buff',
      label: `🦉 ${tr('effects.statusOracle', null, '50/50')}`,
      tone: 'bg-yellow-400 text-black'
    });
  }
  if (fx.xrayScan) {
    badges.push({
      kind: 'buff',
      label: `🩻 ${tr('effects.statusXray', null, 'Raio-X')}`,
      tone: 'bg-cyan-500 text-black'
    });
  }
  if (fx.nerdPeek) {
    badges.push({
      kind: 'buff',
      label: `🤓 ${tr('effects.statusNerdPeek', null, nerdFallback)}`,
      tone: 'bg-violet-600 text-white'
    });
  }
  if (fx.extraTime) {
    badges.push({
      kind: 'buff',
      label: `⏱️ ${tr('effects.statusExtraTime', null, '+8s Tempo')}`,
      tone: 'bg-emerald-500 text-black'
    });
  }
  if (fx.timeFreeze) {
    badges.push({
      kind: 'buff',
      label: `🧊 ${tr('effects.statusTimeFreeze', null, 'Tempo Congelado')}`,
      tone: 'bg-sky-400 text-black'
    });
  }
  if (fx.secondChance && !fx.secondChanceUsed) {
    badges.push({
      kind: 'buff',
      label: `🔄 ${tr('effects.statusSecondChance', null, '2ª Chance')}`,
      tone: 'bg-lime-400 text-black'
    });
  }
  if (fx.highRoller) {
    badges.push({
      kind: 'buff',
      label: `🎰 ${tr('effects.statusHighRoller', null, 'Aposta Alta (+150)')}`,
      tone: 'bg-rose-500 text-white'
    });
  }
  if (fx.quickBonus > 0) {
    const quickText = tr('effects.statusQuickBonus', null, '+75 Fixo');
    const stacks = Math.round(fx.quickBonus / 75);
    badges.push({
      kind: 'buff',
      label: `🚀 ${stacks > 1 ? `${quickText} x${stacks}` : quickText}`,
      tone: 'bg-amber-500 text-black'
    });
  }
  if (fx.hostWhisper) {
    badges.push({
      kind: 'buff',
      label: `🎙️ ${tr('effects.statusHostWhisper', null, 'Sopro do Apresentador')}`,
      tone: 'bg-fuchsia-600 text-white'
    });
  }
  if (fx.directorBonus > 0) {
    badges.push({
      kind: 'buff',
      label: `🎬 ${tr('effects.statusDirectorBonus', null, 'Diretor (+50)')}`,
      tone: 'bg-amber-400 text-black'
    });
  }
  if (
    publicState?.roundEffects?.privateShowOwnerId &&
    publicState.roundEffects.privateShowOwnerId === privateState?.playerId
  ) {
    badges.push({
      kind: 'buff',
      label: `🎤 ${tr('effects.statusPrivateShow', null, 'Show Privado')}`,
      tone: 'bg-indigo-600 text-white'
    });
  }
  if (privateState?.merchantCouponActive) {
    badges.push({
      kind: 'buff',
      label: `🎟️ ${tr('effects.statusCoupon', null, 'Vale -50%')}`,
      tone: 'bg-emerald-500 text-black'
    });
  }
  if ((privateState?.midasFreeBuys || 0) > 0) {
    badges.push({
      kind: 'buff',
      label: `✋ ${tr('effects.statusMidasFree', { count: privateState.midasFreeBuys }, `Midas (${privateState.midasFreeBuys} grátis)`)}`,
      tone: 'bg-yellow-400 text-black'
    });
  }

  // Debuffs / Sabotagens ativas
  if (fx.ink && !fx.inkCleared) {
    badges.push({
      kind: 'debuff',
      label: `🦑 ${tr('effects.statusInk', null, 'Tinta de Lula')}`,
      tone: 'bg-red-700 text-white'
    });
  }
  if (fx.ice && !fx.iceCleared) {
    badges.push({
      kind: 'debuff',
      label: `❄️ ${tr('effects.statusIce', null, 'Tela Congelada')}`,
      tone: 'bg-sky-700 text-white'
    });
  }
  if (
    (fx.pigeon && !fx.pigeonCleared) ||
    (privateState?.pigeon?.active && !privateState?.pigeon?.cleared)
  ) {
    badges.push({
      kind: 'debuff',
      label: `🐦 ${tr('effects.statusPigeon', null, 'Pombo no Telão')}`,
      tone: 'bg-red-700 text-white'
    });
  }
  if (
    (fx.fakePopups && !fx.popupsCleared) ||
    (privateState?.fakePopups?.active && !privateState?.fakePopups?.cleared)
  ) {
    badges.push({
      kind: 'debuff',
      label: `⚠️ ${tr('effects.statusFakePopups', null, 'Pop-ups de Vírus')}`,
      tone: 'bg-red-700 text-white'
    });
  }
  if (fx.shaky) {
    badges.push({
      kind: 'debuff',
      label: `🌀 ${tr('effects.statusShaky', null, 'Dedo Nervoso')}`,
      tone: 'bg-rose-700 text-white'
    });
  }
  if (fx.halfTime) {
    badges.push({
      kind: 'debuff',
      label: `⏳ ${tr('effects.statusHalfTime', null, 'Metade do Tempo')}`,
      tone: 'bg-red-700 text-white'
    });
  }
  if (fx.babelLang) {
    const langCode = String(fx.babelLang).toUpperCase();
    badges.push({
      kind: 'debuff',
      label: `🗣️ ${tr('effects.statusBabel', null, 'Torre de Babel')} (${langCode})`,
      tone: 'bg-rose-800 text-white'
    });
  }
  if (fx.runaway || privateState?.runaway?.active || (fx.runawayUntilMs || 0) > 0) {
    badges.push({
      kind: 'debuff',
      label: `🏃 ${tr('effects.statusRunaway', null, 'Botão Fujão')}`,
      tone: 'bg-rose-700 text-white'
    });
  }
  if (fx.cracked) {
    badges.push({
      kind: 'debuff',
      label: `📱 ${tr('effects.statusCracked', null, 'Tela Rachada')}`,
      tone: 'bg-red-800 text-white'
    });
  }
  if (fx.tinyText) {
    badges.push({
      kind: 'debuff',
      label: `🔍 ${tr('effects.statusTinyText', null, 'Lupa Invertida')}`,
      tone: 'bg-red-800 text-white'
    });
  }
  if (fx.tvStatic) {
    badges.push({
      kind: 'debuff',
      label: `📺 ${tr('effects.statusTvStatic', null, 'Sinal de TV Ruim')}`,
      tone: 'bg-red-800 text-white'
    });
  }
  if (fx.flashlight || privateState?.flashlight?.active || (fx.flashlightUntilMs || 0) > 0) {
    badges.push({
      kind: 'debuff',
      label: `🔦 ${tr('effects.statusFlashlight', null, 'Modo Noturno')}`,
      tone: 'bg-slate-800 text-amber-200'
    });
  }
  if (fx.slowMotion) {
    badges.push({
      kind: 'debuff',
      label: `🐌 ${tr('effects.statusSlowMotion', null, 'Câmera Lenta')}`,
      tone: 'bg-rose-700 text-white'
    });
  }
  if (fx.butterFingers) {
    badges.push({
      kind: 'debuff',
      label: `🧈 ${tr('effects.statusButterFingers', null, 'Mão de Manteiga')}`,
      tone: 'bg-amber-700 text-white'
    });
  }
  if (fx.fakeHint) {
    badges.push({
      kind: 'debuff',
      label: `🤡 ${tr('effects.statusFakeHint', null, 'Palpite Falso')}`,
      tone: 'bg-rose-700 text-white'
    });
  }
  if (fx.chaosSiren) {
    badges.push({
      kind: 'debuff',
      label: `🚨 ${tr('effects.statusChaosSiren', null, 'Alarme Falso')}`,
      tone: 'bg-red-700 text-white'
    });
  }
  if (fx.mirrorRoom || privateState?.mirrorRoom?.active || (fx.mirrorRoomUntilMs || 0) > 0) {
    badges.push({
      kind: 'debuff',
      label: `🪞 ${tr('effects.statusMirrorRoom', null, 'Modo Espelho')}`,
      tone: 'bg-purple-800 text-white'
    });
  }
  if (fx.pointTax) {
    badges.push({
      kind: 'debuff',
      label: `🧾 ${tr('effects.statusPointTax', null, 'Imposto (-25%)')}`,
      tone: 'bg-red-800 text-white'
    });
  }
  if (Array.isArray(fx.pointThieves) && fx.pointThieves.length > 0) {
    const thiefLabel = tr('effects.statusPointThieves', null, 'Ladrão de Pontos');
    badges.push({
      kind: 'debuff',
      label: `🦹 ${fx.pointThieves.length > 1 ? `${thiefLabel} x${fx.pointThieves.length}` : thiefLabel}`,
      tone: 'bg-red-800 text-white'
    });
  }
  if (Array.isArray(fx.royalLeeches) && fx.royalLeeches.length > 0) {
    const leechLabel = tr('effects.statusRoyalLeeches', null, 'Sanguessuga Real');
    badges.push({
      kind: 'debuff',
      label: `🧛 ${fx.royalLeeches.length > 1 ? `${leechLabel} x${fx.royalLeeches.length}` : leechLabel}`,
      tone: 'bg-rose-900 text-white'
    });
  }

  return badges;
}
