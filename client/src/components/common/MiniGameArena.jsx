import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { AvatarArt } from './AvatarArt.jsx';
import { CardArt } from './CardArt.jsx';
import { CardBack } from './CardBack.jsx';
import { CountdownBadge } from './CountdownBadge.jsx';
import { isReducedMotionActive } from '../../utils/reduceFx.js';
import { soundEngine } from '../../utils/soundEngine.js';

function ParticipantStatusStrip({
  participantIds = [],
  committedIds = [],
  resolvePlayer,
  doneLabel = '✅ Pronto',
  waitingLabel = '⏳ Pensando...',
  cardMode = false
}) {
  if (!Array.isArray(participantIds) || participantIds.length === 0) return null;
  const committed = new Set(committedIds);
  const doneCount = participantIds.filter((pid) => committed.has(pid)).length;
  const total = participantIds.length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  const remaining = Math.max(0, total - doneCount);

  return (
    <div className="w-full space-y-2 pt-1">
      <div className="max-w-md mx-auto space-y-1">
        <div className="flex items-center justify-between text-xs font-black px-1">
          <span className="text-cyan-200 tabular-nums">
            {doneCount}/{total} prontos
          </span>
          {remaining === 1 && total > 1 ? (
            <span className="text-amber-300 animate-pulse">⚡ Falta só 1 jogador!</span>
          ) : remaining === 0 ? (
            <span className="text-emerald-300">🔓 Todos travaram!</span>
          ) : (
            <span className="text-white/65 tabular-nums">Faltam {remaining}</span>
          )}
        </div>
        <div className="h-2 rounded-full bg-black/65 border border-white/15 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              remaining === 0
                ? 'bg-emerald-400'
                : remaining === 1 && total > 1
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                  : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {cardMode ? (
        <div className="flex flex-wrap justify-center gap-2.5 pt-1">
          {participantIds.map((pid) => {
            const p = resolvePlayer({ id: pid });
            const done = committed.has(pid);
            return (
              <div
                key={pid}
                className={`w-28 rounded-2xl border-2 p-2.5 flex flex-col items-center gap-1.5 transition-all duration-200 ${
                  done
                    ? 'bg-gradient-to-b from-emerald-800/90 to-emerald-950/95 border-emerald-300 scale-105 shadow-[0_0_16px_rgba(52,211,153,0.35)]'
                    : 'bg-black/55 border-white/20 text-white/75'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-xl font-black ${
                    done
                      ? 'bg-emerald-400 text-black border-white'
                      : 'bg-indigo-950/90 text-cyan-300 border-cyan-400/50 mg-hand-bob'
                  }`}
                >
                  {done ? '🔒' : '?'}
                </div>
                <div className="inline-flex items-center gap-1 max-w-full">
                  <AvatarArt character={p} mood={done ? 'feliz' : 'neutro'} size="xs" />
                  <span className="text-xs font-black truncate">{p?.name}</span>
                </div>
                <span className={`text-xs font-black ${done ? 'text-emerald-200' : 'text-white/60'}`}>
                  {done ? doneLabel : waitingLabel}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-2">
          {participantIds.map((pid) => {
            const p = resolvePlayer({ id: pid });
            const done = committed.has(pid);
            return (
              <span
                key={pid}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black border transition-all duration-200 ${
                  done
                    ? 'bg-emerald-700/90 border-emerald-200 text-white shadow-[0_0_10px_rgba(52,211,153,0.3)]'
                    : 'bg-black/55 border-white/25 text-white/75'
                }`}
              >
                <AvatarArt character={p} mood={done ? 'feliz' : 'neutro'} size="xs" />
                <span>{p?.name}</span>
                <span>{done ? doneLabel : waitingLabel}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Md3VictoryPips({ wins = 0, tone = 'cyan' }) {
  const filledClass =
    tone === 'rose'
      ? 'bg-rose-400 border-white shadow-[0_0_8px_rgba(251,113,133,0.75)]'
      : 'bg-cyan-300 border-white shadow-[0_0_8px_rgba(103,232,249,0.75)]';
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[0, 1].map((idx) => (
        <span
          key={idx}
          className={`w-2.5 h-2.5 rounded-full border ${
            idx < wins ? filledClass : 'bg-black/60 border-white/35'
          }`}
        />
      ))}
    </span>
  );
}

function LegendaryRevealFlip({ award, winnerPlayer, fallbackTitle }) {
  const [revealed, setRevealed] = useState(() => isReducedMotionActive());
  const reduceMotion = isReducedMotionActive();

  useEffect(() => {
    if (reduceMotion) {
      setRevealed(true);
      return undefined;
    }
    setRevealed(false);
    const timer = setTimeout(() => setRevealed(true), 420);
    return () => clearTimeout(timer);
  }, [award?.id, award?.name, winnerPlayer?.id, reduceMotion]);

  return (
    <div className="my-1 flex flex-col items-center gap-2">
      <div className="w-28 md:w-36 aspect-[5/7]" style={{ perspective: '1000px' }}>
        <div
          className={`relative size-full ${
            reduceMotion ? '' : 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
          style={{
            transformStyle: 'preserve-3d',
            transform: revealed ? 'rotateY(180deg)' : 'rotateY(0deg)'
          }}
        >
          {/* Back before flip */}
          <div
            className="absolute inset-0 size-full"
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          >
            <CardBack prismatic className="size-full" />
          </div>

          {/* Front revealed after rotateY(180deg) */}
          <div
            className="absolute inset-0 size-full"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)'
            }}
          >
            {award?.id ? (
              <CardArt
                card={{ ...award, isLegendary: true }}
                isLegendary
                interactiveTilt={false}
                className="size-full"
              />
            ) : (
              <div
                className="foil card-25d flex size-full flex-col items-center justify-between rounded-xl border-2 border-white bg-gradient-to-b from-yellow-300 via-amber-500 to-amber-800 p-2.5 text-center text-black shadow-2xl"
                style={{ boxShadow: '0 5px 0 #78350f, 0 14px 28px rgba(250,204,21,0.45)' }}
              >
                <span className="rounded-full bg-black/80 px-2 py-0.5 text-xs font-black text-yellow-300">
                  ✨ LENDÁRIA
                </span>
                <div className="flex flex-col items-center gap-1">
                  {winnerPlayer && <AvatarArt character={winnerPlayer} mood="implacavel" size="md" />}
                  <span className="text-2xl leading-none">{award?.emoji || '✨'}</span>
                </div>
                <span className="line-clamp-2 text-xs font-black uppercase leading-tight text-black">
                  {award?.name || fallbackTitle}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MiniGameArena({ socket, publicState, privateState, isHostScreen = false }) {
  const { t } = useI18n();
  const mg = publicState?.miniGame;
  const myMg = privateState?.miniGame;
  const myId = privateState?.playerId || null;

  const [oddEvenParity, setOddEvenParity] = useState('par');
  const [oddEvenNum, setOddEvenNum] = useState(2);
  const [rangeMin, setRangeMin] = useState(40);
  const [rangeGap, setRangeGap] = useState(15);
  const [clockElapsed, setClockElapsed] = useState(0);
  const [feedback, setFeedback] = useState('');
  const prevCommittedCountRef = useRef(0);
  const [ballRevealed, setBallRevealed] = useState(false);

  const committedCountNow = mg?.committedPlayerIds?.length || 0;
  useEffect(() => {
    if (publicState?.phase !== 'MINIGAME_PLAY') {
      prevCommittedCountRef.current = 0;
      return;
    }
    if (committedCountNow > prevCommittedCountRef.current && isHostScreen) {
      soundEngine.playClick();
    }
    prevCommittedCountRef.current = committedCountNow;
  }, [committedCountNow, publicState?.phase, isHostScreen]);

  useEffect(() => {
    if (publicState?.phase !== 'MINIGAME_REVEAL' || typeof mg?.result?.ball !== 'number') {
      setBallRevealed(false);
      return undefined;
    }
    if (isReducedMotionActive()) {
      setBallRevealed(true);
      return undefined;
    }
    setBallRevealed(false);
    const id = setTimeout(() => setBallRevealed(true), 120);
    return () => clearTimeout(id);
  }, [publicState?.phase, mg?.result?.ball]);

  useEffect(() => {
    if (publicState?.phase !== 'MINIGAME_PLAY' || mg?.type !== 'blind_clock' || !mg?.startedAt || publicState?.paused) {
      return undefined;
    }
    const offset = Date.now() - (publicState.serverNow || Date.now());
    const id = setInterval(() => {
      const nowServer = Date.now() - offset;
      setClockElapsed(Math.max(0, nowServer - mg.startedAt));
    }, 35);
    return () => clearInterval(id);
  }, [publicState?.phase, publicState?.serverNow, publicState?.paused, mg?.type, mg?.startedAt]);

  if (!mg) return null;

  const players = publicState?.players || [];
  const resolvePlayer = (entry) => {
    if (!entry) return null;
    const targetId = entry.id || entry.playerId;
    const full = targetId ? players.find((p) => p.id === targetId) : null;
    return full ? { ...entry, ...full } : entry;
  };

  const phase = publicState.phase;
  const isChallenger = myId && mg.challenger?.id === myId;
  const isDefender = myId && mg.defender?.id === myId;
  const isDuelist = isChallenger || isDefender;
  const isSpectator = Boolean(myId) && mg.type !== 'two_or_one' && !mg.isLegendaryEvent && !isDuelist;
  const canPlayAsPlayer = Boolean(myId);

  const ptsAbbr = t('common.ptsAbbr');
  const RPS_LABELS = {
    rock: `🪨 ${t('minigame.rps.moves.rock')}`,
    paper: `📄 ${t('minigame.rps.moves.paper')}`,
    scissors: `✂️ ${t('minigame.rps.moves.scissors')}`
  };

  const titlePrefixMap = {
    two_or_one: '🎲',
    odd_or_even: '✌️',
    tic_tac_toe: '❌⭕',
    range_ball: '🎯',
    rps_md3: '✂️',
    blind_clock: '⏱️',
    lowest_unique: '👑',
    bomb_vaults: '💣'
  };
  const mgTitle = `${titlePrefixMap[mg.type] || '🎲'} ${t(`minigame.titles.${mg.type}`, null, t('minigame.titles.default'))}`;

  const rangeMax = Math.min(100, rangeMin + rangeGap);

  const emitWithFeedback = (event, payload) => {
    if (!socket) return;
    setFeedback('');
    soundEngine.playClick();
    socket.emit(event, payload, (res) => {
      if (res?.error) {
        setFeedback(res.error === 'paused' ? t('errors.paused', null, 'A partida está pausada.') : res.error);
      }
    });
  };

  const challengerProfile = resolvePlayer(mg.challenger);
  const defenderProfile = resolvePlayer(mg.defender);
  const winnerProfile = mg.result?.winnerId ? resolvePlayer({ id: mg.result.winnerId }) : null;
  const participantList =
    Array.isArray(mg.participants) && mg.participants.length > 0
      ? mg.participants
      : [mg.challenger?.id, mg.defender?.id].filter(Boolean);
  const committedIds = mg.committedPlayerIds || [];
  const isFreeCheerEligible = Boolean(privateState?.inDebt || (privateState?.score ?? 0) < 50);

  return (
    <div
      className="flex-1 bg-gradient-to-b from-[#161D52]/95 via-[#0B1033]/95 to-[#090D26]/98 border-3 border-yellow-400 rounded-3xl p-4 md:p-5 flex flex-col justify-between gap-3"
      style={{ boxShadow: '0 6px 0 #78350f, 0 20px 44px rgba(0, 0, 0, 0.7)' }}
    >
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5">
        <div>
          {mg.isDuelMoment && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 mb-1 rounded-full bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600 border border-yellow-200 text-xs font-black text-white uppercase tracking-wider shadow">
              ⚔️ {t('minigame.duelMomentBanner')} · {t('round')} {mg.duelRound || publicState.round}
            </div>
          )}
          <div className="text-lg md:text-2xl font-black text-yellow-300 telop-text">
            {mgTitle}
          </div>
          <div className="text-xs font-bold text-cyan-200">
            {phase === 'MINIGAME_BET' && `💰 ${t('minigame.betPhaseSub')}`}
            {phase === 'MINIGAME_PLAY' && (mg.type === 'rps_md3'
              ? `✨ ${t('minigame.legendaryPrizeSub')} · Mão ${mg.rpsRound || 1} (Melhor de 3)`
              : mg.isLegendaryEvent
                ? `✨ ${t('minigame.legendaryPrizeSub')}`
                : mg.type === 'two_or_one'
                  ? t('minigame.twoOrOne.playSub', { attempt: mg.attempt, max: mg.maxAttempts })
                  : mg.type === 'odd_or_even'
                    ? t('minigame.oddEvenPlay.sub')
                    : t('minigame.ttt.sub'))}
            {phase === 'MINIGAME_REVEAL' && (mg.isLegendaryEvent ? `✨ ${t('minigame.revealSubLegendary')}` : `🏁 ${t('minigame.revealSubDuel')}`)}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {phase === 'MINIGAME_PLAY' && mg.type !== 'tic_tac_toe' && participantList.length > 0 && (
            <div className="px-3 py-1 rounded-xl bg-emerald-950/85 border border-emerald-300/80 text-xs font-black text-emerald-200 tabular-nums">
              ✅ {committedIds.length}/{participantList.length} prontos
            </div>
          )}
          {(phase === 'MINIGAME_BET' || phase === 'MINIGAME_PLAY') &&
            mg.type !== 'tic_tac_toe' &&
            publicState.phaseEndTime && (
              <CountdownBadge
                endTime={publicState.phaseEndTime}
                serverNow={publicState.serverNow}
                paused={Boolean(publicState.paused)}
                pausedRemainingMs={publicState.pausedRemainingMs}
              />
            )}
          {mg.isLegendaryEvent ? (
            <div className="px-3 py-1 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-black border-2 border-white text-xs font-black shadow">
              ✨ {t('minigame.legendaryEventBadge')}
            </div>
          ) : mg.type !== 'two_or_one' && (
            <div className="px-3 py-1 rounded-xl bg-black/60 border border-yellow-400/60 text-xs font-black text-yellow-300 tabular-nums">
              {mg.honorPot
                ? `🏅 ${t('minigame.honorPotBadge')}`
                : `💰 ${t('minigame.betBadge', { amount: phase === 'MINIGAME_BET' ? mg.duelBet : mg.effectiveBet })}`}
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <div role="alert" className="px-3 py-1.5 rounded-xl bg-red-600 border border-yellow-300 text-xs font-black text-center">
          {feedback}
        </div>
      )}

      {/* ==================== FASE: MINIGAME_BET ==================== */}
      {phase === 'MINIGAME_BET' && (
        <div className="flex-1 flex flex-col justify-center gap-4">
          {mg.type === 'two_or_one' ? (
            <div className="space-y-3 text-center">
              <div className="text-sm font-black text-white">
                {t('minigame.twoOrOne.betPrompt')}
              </div>
              {canPlayAsPlayer ? (
                <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
                  {[0, 50, 100].map((amt) => {
                    const selected = myMg?.myGroupBet === amt;
                    const disabled = amt > 0 && (privateState.inDebt || privateState.score < amt);
                    return (
                      <button
                        key={amt}
                        type="button"
                        disabled={disabled}
                        onClick={() => emitWithFeedback('player:miniGameBet', { amount: amt })}
                        className={`py-4 rounded-2xl border-3 font-black text-sm transition cursor-pointer ${
                          selected
                            ? 'bg-yellow-400 text-black border-white scale-105'
                            : disabled
                              ? 'bg-slate-900/60 text-white/30 border-white/10 cursor-not-allowed'
                              : 'bg-indigo-800 hover:bg-indigo-700 border-cyan-300 text-white'
                        }`}
                      >
                        {amt === 0 ? `🚫 ${t('minigame.twoOrOne.skipZero')}` : `💰 ${amt} ${ptsAbbr}`}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs font-bold text-cyan-200">
                  {t('minigame.twoOrOne.waitingBets')}
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {players.map((p) => {
                  const b = mg.groupBets?.[p.id];
                  return (
                    <span
                      key={p.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black border ${
                        b !== undefined ? 'bg-emerald-700/75 border-emerald-300' : 'bg-black/45 border-white/20 text-white/70'
                      }`}
                    >
                      <AvatarArt character={p} size="xs" />
                      <span>
                        {p.name}: {b !== undefined ? (b === 0 ? t('minigame.twoOrOne.skipped') : `${b} ${ptsAbbr}`) : '...'}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            /* DUELO 1v1: Card VS com standees em escala de confronto + Aposta + Arquibancada */
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-3 md:gap-6 text-center">
                <div
                  className="relative flex flex-col items-center rounded-2xl border-2 border-cyan-300 bg-gradient-to-b from-blue-900/85 to-[#090D26]/95 p-3.5 w-40 md:w-48"
                  style={{ boxShadow: '0 6px 0 #1e3a8a, 0 16px 32px rgba(56, 189, 248, 0.25)' }}
                >
                  <AvatarArt character={challengerProfile} size="lg" className="md:size-32" />
                  <div className="mt-1.5 text-sm md:text-base font-black truncate max-w-full">{mg.challenger?.name}</div>
                  <div className="text-xs font-bold text-cyan-200">
                    {mg.type === 'tic_tac_toe' ? `❌ ${t('minigame.duel.playsX')}` : t('minigame.duel.challengerRole')}
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center -rotate-6 px-1">
                  <span className="text-3xl md:text-5xl font-black text-yellow-300 telop-text">VS</span>
                </div>

                <div
                  className="relative flex flex-col items-center rounded-2xl border-2 border-rose-300 bg-gradient-to-b from-rose-900/85 to-[#090D26]/95 p-3.5 w-40 md:w-48"
                  style={{ boxShadow: '0 6px 0 #881337, 0 16px 32px rgba(236, 72, 153, 0.25)' }}
                >
                  <AvatarArt character={defenderProfile} size="lg" className="md:size-32" />
                  <div className="mt-1.5 text-sm md:text-base font-black truncate max-w-full">{mg.defender?.name}</div>
                  <div className="text-xs font-bold text-rose-200">
                    {mg.type === 'tic_tac_toe' ? `⭕ ${t('minigame.duel.playsO')}` : t('minigame.duel.defenderRole')}
                  </div>
                </div>
              </div>

              {isChallenger && (
                <div className="bg-black/50 border-2 border-yellow-400 rounded-2xl p-3 max-w-md mx-auto space-y-2">
                  <div className="text-xs font-black text-yellow-300 text-center">
                    💰 {t('minigame.duel.challengerSetBet', { max: mg.maxDuelBet })}
                  </div>
                  <div className="flex gap-2">
                    {[50, Math.round(mg.maxDuelBet / 2), mg.maxDuelBet]
                      .filter((v, i, a) => v >= 50 && a.indexOf(v) === i)
                      .map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            emitWithFeedback('player:miniGameBet', { amount: val });
                          }}
                          className={`flex-1 py-2 rounded-xl font-black text-xs border-2 cursor-pointer ${
                            mg.duelBet === val && mg.duelBetLocked
                              ? 'bg-yellow-400 text-black border-white'
                              : 'bg-white/15 border-white/25 text-white hover:bg-white/25'
                          }`}
                        >
                          {t('ux.placeBet', { amount: val, pts: ptsAbbr }, 'Apostar {amount} {pts}')}
                        </button>
                      ))}
                  </div>
                  <div className="text-xs text-center text-white/80">
                    {t('ux.duelBetHint', null, 'O valor é ajustado pelo menor saldo. Se alguém não puder apostar, o Pote de Honra vem da casa.')}
                  </div>
                </div>
              )}

              {isDefender && (
                <div className="text-center text-sm font-black text-rose-300">
                  ⚔️ {t('minigame.duel.challengedAlert')}
                </div>
              )}

              {isSpectator && (
                <div className="bg-black/55 border-2 border-fuchsia-400 rounded-2xl p-3 max-w-lg mx-auto space-y-2">
                  <div className="text-xs font-black text-fuchsia-300 text-center">
                    {isFreeCheerEligible
                      ? `📣 ${t('arena.freeCheer', null, 'TORCER DE GRAÇA (+30 PTS)')}`
                      : `🏟️ ${t('minigame.duel.grandstandTitle')}`}
                  </div>
                  {isFreeCheerEligible ? (
                    <div className="space-y-2">
                      <div className="text-center text-xs font-bold text-amber-200">
                        {myMg?.mySpectatorBet
                          ? `✅ ${t('arena.freeCheerUsed', null, 'Torcida grátis registrada! Boa sorte!')}`
                          : privateState.inDebt
                            ? t('arena.freeCheerDesc', null, 'Você está no Nome Sujo — palpite grátis na Arquibancada!')
                            : 'Menos de 50 PTS — palpite grátis liberado na Arquibancada (+30 PTS)!'}
                      </div>
                      <div className={`grid ${mg.type === 'tic_tac_toe' ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                        <button
                          type="button"
                          disabled={Boolean(myMg?.mySpectatorBet)}
                          onClick={() => emitWithFeedback('player:miniGameBet', { pick: mg.challenger.id, free: true })}
                          className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-black border-2 transition ${
                            myMg?.mySpectatorBet?.pick === mg.challenger.id
                              ? 'bg-cyan-400 text-black border-white'
                              : myMg?.mySpectatorBet
                                ? 'bg-slate-900/60 text-white/40 border-white/10 cursor-not-allowed'
                                : 'bg-cyan-900/70 border-cyan-400/50 hover:bg-cyan-800/80 cursor-pointer'
                          }`}
                        >
                          <AvatarArt character={challengerProfile} size="xs" />
                          <span className="truncate">{mg.challenger?.name}</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(myMg?.mySpectatorBet)}
                          onClick={() => emitWithFeedback('player:miniGameBet', { pick: mg.defender.id, free: true })}
                          className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-black border-2 transition ${
                            myMg?.mySpectatorBet?.pick === mg.defender.id
                              ? 'bg-rose-400 text-black border-white'
                              : myMg?.mySpectatorBet
                                ? 'bg-slate-900/60 text-white/40 border-white/10 cursor-not-allowed'
                                : 'bg-rose-900/70 border-rose-400/50 hover:bg-rose-800/80 cursor-pointer'
                          }`}
                        >
                          <AvatarArt character={defenderProfile} size="xs" />
                          <span className="truncate">{mg.defender?.name}</span>
                        </button>
                        {mg.type === 'tic_tac_toe' && (
                          <button
                            type="button"
                            disabled={Boolean(myMg?.mySpectatorBet)}
                            onClick={() => emitWithFeedback('player:miniGameBet', { pick: 'draw', free: true })}
                            className={`py-2.5 px-2 rounded-xl text-xs font-black border-2 transition ${
                              myMg?.mySpectatorBet?.pick === 'draw'
                                ? 'bg-yellow-400 text-black border-white'
                                : myMg?.mySpectatorBet
                                  ? 'bg-slate-900/60 text-white/40 border-white/10 cursor-not-allowed'
                                  : 'bg-amber-900/70 border-yellow-400/50 hover:bg-amber-800/80 cursor-pointer'
                            }`}
                          >
                            👵 {t('minigame.duel.deuVelhaBet')}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className={`grid ${mg.type === 'tic_tac_toe' ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                      <button
                        type="button"
                        onClick={() => emitWithFeedback('player:miniGameBet', { pick: mg.challenger.id })}
                        className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-black border-2 cursor-pointer ${
                          myMg?.mySpectatorBet?.pick === mg.challenger.id
                            ? 'bg-cyan-400 text-black border-white'
                            : 'bg-cyan-900/70 border-cyan-400/50'
                        }`}
                      >
                        <AvatarArt character={challengerProfile} size="xs" />
                        <span className="truncate">{mg.challenger?.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => emitWithFeedback('player:miniGameBet', { pick: mg.defender.id })}
                        className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-black border-2 cursor-pointer ${
                          myMg?.mySpectatorBet?.pick === mg.defender.id
                            ? 'bg-rose-400 text-black border-white'
                            : 'bg-rose-900/70 border-rose-400/50'
                        }`}
                      >
                        <AvatarArt character={defenderProfile} size="xs" />
                        <span className="truncate">{mg.defender?.name}</span>
                      </button>
                      {mg.type === 'tic_tac_toe' && (
                        <button
                          type="button"
                          onClick={() => emitWithFeedback('player:miniGameBet', { pick: 'draw' })}
                          className={`py-2.5 px-2 rounded-xl text-xs font-black border-2 cursor-pointer ${
                            myMg?.mySpectatorBet?.pick === 'draw'
                              ? 'bg-yellow-400 text-black border-white'
                              : 'bg-amber-900/70 border-yellow-400/50'
                          }`}
                        >
                          👵 {t('minigame.duel.deuVelhaBet')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {isHostScreen && Object.keys(mg.spectatorBets || {}).length > 0 && (
                <div className="text-center text-xs font-black text-fuchsia-200">
                  🏟️ {t('minigame.duel.grandstandCount', { count: Object.keys(mg.spectatorBets).length })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== FASE: MINIGAME_PLAY ==================== */}
      {phase === 'MINIGAME_PLAY' && (
        <div className="flex-1 flex flex-col justify-center items-center gap-4">
          {/* 2 OU 1 */}
          {mg.type === 'two_or_one' && (
            <div className="w-full max-w-xl space-y-4 text-center">
              {mg.attempt > 1 && (
                <div className="px-3 py-1.5 rounded-xl bg-amber-500 text-black text-xs font-black pop-in">
                  ⚡ {t('minigame.twoOrOne.tieBanner', { attempt: mg.attempt, max: mg.maxAttempts })}
                </div>
              )}
              {canPlayAsPlayer && mg.participants?.includes(myId) ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                    {[1, 2].map((val) => {
                      const picked = myMg?.myChoice === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => emitWithFeedback('player:miniGameTwoOrOne', { value: val })}
                          className={`py-8 rounded-3xl border-4 font-black text-4xl transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                            picked
                              ? 'bg-yellow-400 text-black border-white scale-105 shadow-2xl ring-4 ring-yellow-200/70'
                              : 'bg-indigo-800 hover:bg-indigo-700 border-cyan-300 text-white active:scale-95'
                          }`}
                          style={{ boxShadow: picked ? '0 6px 0 #a16207' : '0 6px 0 #1e1b4b' }}
                        >
                          <span>{val === 1 ? '☝️ 1' : '✌️ 2'}</span>
                          {picked && (
                            <span className="px-2 py-0.5 rounded bg-black/80 text-yellow-300 text-xs font-black">
                              🔒 Travado
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {myMg?.myChoice && (
                    <div className="max-w-md mx-auto p-2.5 rounded-2xl bg-emerald-900/75 border-2 border-emerald-300 text-xs font-black text-emerald-100 pop-in">
                      🔒 Você travou {myMg.myChoice === 1 ? '☝️ 1' : '✌️ 2'} · aguardando os demais jogadores...
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm font-black text-cyan-200">
                  👀 {t('minigame.twoOrOne.watching', { count: mg.committedPlayerIds?.length || 0, total: mg.participants?.length || 0 })}
                </div>
              )}

              <ParticipantStatusStrip
                participantIds={mg.participants}
                committedIds={committedIds}
                resolvePlayer={resolvePlayer}
                cardMode={isHostScreen}
              />
            </div>
          )}

          {/* ÍMPAR OU PAR */}
          {mg.type === 'odd_or_even' && (
            <div className="w-full max-w-xl space-y-4 text-center">
              {(() => {
                const cDone = Boolean(mg.committedPlayerIds?.includes(mg.challenger?.id));
                const dDone = Boolean(mg.committedPlayerIds?.includes(mg.defender?.id));
                return (
                  <div className="flex items-center justify-center gap-3 md:gap-6">
                    <div
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 w-36 md:w-44 transition-all ${
                        cDone
                          ? 'bg-emerald-950/85 border-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.35)]'
                          : 'bg-blue-950/75 border-cyan-400/70'
                      }`}
                    >
                      <AvatarArt character={challengerProfile} mood={cDone ? 'feliz' : 'neutro'} size="md" />
                      <div className="text-xs md:text-sm font-black truncate max-w-full">{mg.challenger?.name}</div>
                      <div className={`text-2xl leading-none ${cDone ? '' : 'mg-hand-bob'}`}>
                        {cDone ? '🔒' : '🤜'}
                      </div>
                      <div className={`text-xs font-black ${cDone ? 'text-emerald-300' : 'text-cyan-200'}`}>
                        {cDone ? `✅ ${t('minigame.oddEvenPlay.ready')}` : `⏳ ${t('minigame.oddEvenPlay.choosing')}`}
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-1">
                      <span className="text-2xl md:text-4xl font-black text-yellow-300 telop-text">VS</span>
                      {cDone && dDone && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-black text-xs font-black">
                          🔥 Abrindo!
                        </span>
                      )}
                    </div>

                    <div
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 w-36 md:w-44 transition-all ${
                        dDone
                          ? 'bg-emerald-950/85 border-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.35)]'
                          : 'bg-rose-950/75 border-rose-400/70'
                      }`}
                    >
                      <AvatarArt character={defenderProfile} mood={dDone ? 'feliz' : 'neutro'} size="md" />
                      <div className="text-xs md:text-sm font-black truncate max-w-full">{mg.defender?.name}</div>
                      <div className={`text-2xl leading-none ${dDone ? '' : 'mg-hand-bob'}`}>
                        {dDone ? '🔒' : '🤛'}
                      </div>
                      <div className={`text-xs font-black ${dDone ? 'text-emerald-300' : 'text-rose-200'}`}>
                        {dDone ? `✅ ${t('minigame.oddEvenPlay.ready')}` : `⏳ ${t('minigame.oddEvenPlay.choosing')}`}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {isDuelist ? (
                myMg?.myChoice ? (
                  <div className="p-4 rounded-2xl bg-emerald-900/75 border-2 border-emerald-300 font-black text-sm space-y-1 max-w-md mx-auto pop-in">
                    <div>✅ {t('minigame.oddEvenPlay.sentWaiting')}</div>
                    <div className="text-xs text-yellow-200 tabular-nums">
                      Sua escolha:{' '}
                      {isChallenger && myMg.myChoice.parity
                        ? `${myMg.myChoice.parity === 'impar' ? t('minigame.oddEvenPlay.odd') : t('minigame.oddEvenPlay.even')} · `
                        : ''}
                      {myMg.myChoice.number}
                    </div>
                  </div>
                ) : (
                  <div className="bg-black/55 border-2 border-yellow-400 rounded-2xl p-4 space-y-3 max-w-md mx-auto">
                    {isChallenger && (
                      <div className="grid grid-cols-2 gap-2">
                        {['par', 'impar'].map((par) => (
                          <button
                            key={par}
                            type="button"
                            onClick={() => setOddEvenParity(par)}
                            className={`py-2.5 rounded-xl font-black text-sm border-2 cursor-pointer transition ${
                              oddEvenParity === par ? 'bg-yellow-400 text-black border-white scale-[1.02]' : 'bg-white/10 border-white/20 hover:bg-white/20'
                            }`}
                          >
                            {par === 'par' ? `✌️ ${t('minigame.oddEvenPlay.even')}` : `☝️ ${t('minigame.oddEvenPlay.odd')}`}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="text-xs font-black text-cyan-200">{t('minigame.oddEvenPlay.pickFingers')}</div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setOddEvenNum(n)}
                          className={`py-3 rounded-xl font-black text-lg border-2 cursor-pointer transition ${
                            oddEvenNum === n ? 'bg-cyan-400 text-black border-white scale-105' : 'bg-white/10 border-white/20 hover:bg-white/20'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        emitWithFeedback('player:miniGameOddEven', {
                          number: oddEvenNum,
                          parity: isChallenger ? oddEvenParity : undefined
                        })
                      }
                      className="w-full py-3 rounded-xl bg-yellow-400 text-black font-black text-sm border-2 border-white cursor-pointer hover:brightness-110 active:scale-95 transition"
                      style={{ boxShadow: '0 4px 0 #a16207' }}
                    >
                      🔒 {t('minigame.oddEvenPlay.confirmMove', { num: oddEvenNum })}
                    </button>
                  </div>
                )
              ) : (
                <div className="text-sm font-black text-fuchsia-200">
                  🏟️ {t('minigame.duel.grandstandWatching')}
                </div>
              )}
            </div>
          )}

          {/* JOGO DA VELHA RELÂMPAGO */}
          {mg.type === 'tic_tac_toe' && (
            <div className="flex flex-col items-center gap-3 w-full">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 text-xs font-black transition ${
                    mg.currentTurnId === mg.challenger?.id
                      ? 'bg-cyan-900/90 border-yellow-300 text-white mg-turn-ring'
                      : 'bg-black/50 border-white/20 text-white/60'
                  }`}
                >
                  <AvatarArt character={challengerProfile} size="xs" />
                  <span>{mg.challenger?.name} (❌)</span>
                </span>

                {mg.turnEndTime && (
                  <CountdownBadge
                    endTime={mg.turnEndTime}
                    serverNow={publicState.serverNow}
                    paused={Boolean(publicState.paused)}
                    pausedRemainingMs={publicState.pausedRemainingMs}
                  />
                )}

                <span
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 text-xs font-black transition ${
                    mg.currentTurnId === mg.defender?.id
                      ? 'bg-rose-900/90 border-yellow-300 text-white mg-turn-ring'
                      : 'bg-black/50 border-white/20 text-white/60'
                  }`}
                >
                  <AvatarArt character={defenderProfile} size="xs" />
                  <span>{mg.defender?.name} (⭕)</span>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 w-60 h-60 md:w-72 md:h-72">
                {(mg.board || []).map((cell, idx) => {
                  const isMyTurn = myId && mg.currentTurnId === myId && cell === null;
                  const mySymbol = myId === mg.challenger?.id ? 'X' : 'O';
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!isMyTurn}
                      onClick={() => isMyTurn && emitWithFeedback('player:miniGameTtt', { cellIndex: idx })}
                      className={`group rounded-2xl border-3 flex items-center justify-center text-4xl md:text-5xl font-black transition ${
                        cell === 'X'
                          ? 'bg-cyan-900/90 border-cyan-300 text-cyan-200 pop-in'
                          : cell === 'O'
                            ? 'bg-rose-900/90 border-rose-300 text-rose-200 pop-in'
                            : isMyTurn
                              ? 'bg-white/15 border-yellow-300 hover:bg-yellow-400/25 cursor-pointer active:scale-95'
                              : 'bg-black/45 border-white/20 cursor-default'
                      }`}
                      style={{ boxShadow: '0 4px 0 rgba(9, 13, 38, 0.75)' }}
                    >
                      {cell || (isMyTurn ? <span className="opacity-0 group-hover:opacity-40 transition">{mySymbol}</span> : '')}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 🌟 5 EVENTOS LENDÁRIOS ==================== */}

          {/* A. 🎯 BOLINHA 0–100 (RÉGUA LUMINOSA 2.5D) */}
          {mg.type === 'range_ball' && (
            <div className="w-full max-w-xl space-y-4 text-center">
              <div className="text-xs md:text-sm font-black text-amber-200">
                {t('minigame.rangeBall.instructions')}
              </div>

              {canPlayAsPlayer && mg.participants?.includes(myId) ? (
                myMg?.myChoice ? (
                  <div className="p-4 rounded-2xl bg-emerald-900/75 border-2 border-emerald-300 font-black text-sm pop-in">
                    ✅ {t('minigame.rangeBall.locked', { min: myMg.myChoice.min, max: myMg.myChoice.max, gap: myMg.myChoice.gap })}
                  </div>
                ) : (
                  <div className="bg-black/60 border-2 border-yellow-400 rounded-2xl p-4 space-y-3">
                    {(() => {
                      const span = rangeMax - rangeMin;
                      const riskTag =
                        span <= 5
                          ? { text: '🎯 Sniper (risco extremo)', cls: 'bg-rose-600/90 border-rose-200 text-white' }
                          : span <= 12
                            ? { text: '⚡ Ousado (alta precisão)', cls: 'bg-amber-500/90 border-yellow-200 text-black' }
                            : span <= 22
                              ? { text: '⚖️ Equilibrado', cls: 'bg-cyan-600/90 border-cyan-200 text-white' }
                              : { text: '🛡️ Seguro (faixa larga)', cls: 'bg-emerald-700/90 border-emerald-200 text-white' };
                      return (
                        <div className="flex justify-center">
                          <span className={`px-3 py-0.5 rounded-full border text-xs font-black ${riskTag.cls}`}>
                            {riskTag.text}
                          </span>
                        </div>
                      );
                    })()}
                    {/* Régua luminosa 2.5D */}
                    <div
                      className="rounded-2xl bg-[#06091E] border-2 border-cyan-400/60 p-3 space-y-1.5"
                      style={{ boxShadow: 'inset 0 3px 10px rgba(0,0,0,0.85), 0 4px 0 #090D26' }}
                    >
                      <div className="relative h-8 rounded-full bg-slate-900 border-2 border-white/25 overflow-hidden">
                        {/* Tick lines */}
                        {[25, 50, 75].map((tick) => (
                          <span
                            key={tick}
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/20"
                            style={{ left: `${tick}%` }}
                          />
                        ))}
                        <div
                          className="absolute top-0 bottom-0 bg-gradient-to-r from-cyan-400 via-emerald-400 to-yellow-300 shadow-[0_0_16px_rgba(56,189,248,0.65)] transition-all duration-100"
                          style={{ left: `${rangeMin}%`, width: `${Math.max(2, rangeMax - rangeMin)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs font-black text-cyan-200/80 tabular-nums px-1">
                        <span>0</span>
                        <span>25</span>
                        <span>50</span>
                        <span>75</span>
                        <span>100</span>
                      </div>
                    </div>

                    <div className="flex justify-between text-xs font-black text-yellow-300 tabular-nums">
                      <span>{t('minigame.rangeBall.start', { val: rangeMin })}</span>
                      <span>{t('minigame.rangeBall.interval', { min: rangeMin, max: rangeMax })}</span>
                      <span>{t('minigame.rangeBall.gap', { val: rangeMax - rangeMin })}</span>
                    </div>
                    <div className="space-y-2 text-left">
                      <label className="block text-xs font-black text-cyan-200">
                        {t('minigame.rangeBall.startSlider', { val: rangeMin })}
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={rangeMin}
                          onChange={(e) => setRangeMin(Number(e.target.value))}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                      <label className="block text-xs font-black text-amber-200">
                        {t('minigame.rangeBall.gapSlider', { val: rangeGap })}
                        <input
                          type="range"
                          min={0}
                          max={30}
                          value={rangeGap}
                          onChange={(e) => setRangeGap(Number(e.target.value))}
                          className="w-full accent-yellow-400 cursor-pointer"
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => emitWithFeedback('player:miniGameRangeBall', { min: rangeMin, max: rangeMax })}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-500 text-black font-black text-sm border-2 border-white cursor-pointer hover:brightness-110 active:scale-95 transition"
                      style={{ boxShadow: '0 4px 0 #a16207' }}
                    >
                      🎯 {t('minigame.rangeBall.lockBtn', { min: rangeMin, max: rangeMax, gap: rangeMax - rangeMin })}
                    </button>
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl bg-[#06091E] border-2 border-yellow-400/75 p-3.5 space-y-2"
                    style={{ boxShadow: 'inset 0 3px 12px rgba(0,0,0,0.9), 0 4px 0 #78350f' }}
                  >
                    <div className="text-xs font-black text-yellow-300 uppercase tracking-wider">
                      🎯 Sorteando posição secreta (0 – 100)...
                    </div>
                    <div className="relative h-8 rounded-full bg-slate-900 border-2 border-white/25 overflow-hidden">
                      {[25, 50, 75].map((tick) => (
                        <span
                          key={tick}
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/20"
                          style={{ left: `${tick}%` }}
                        />
                      ))}
                      <div className="absolute top-1 bottom-1 w-6 -ml-3 rounded-full bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-300 shadow-[0_0_16px_rgba(250,204,21,0.85)] mg-ball-scan" />
                    </div>
                    <div className="flex justify-between text-xs font-black text-cyan-200/80 tabular-nums px-1">
                      <span>0</span>
                      <span>25</span>
                      <span>50</span>
                      <span>75</span>
                      <span>100</span>
                    </div>
                  </div>
                  <div className="text-sm font-black text-cyan-200">
                    🎯 {t('minigame.rangeBall.watching', { count: mg.committedPlayerIds?.length || 0, total: mg.participants?.length || 0 })}
                  </div>
                </div>
              )}

              <ParticipantStatusStrip
                participantIds={mg.participants}
                committedIds={committedIds}
                resolvePlayer={resolvePlayer}
              />
            </div>
          )}

          {/* B. ✂️ PEDRA, PAPEL E TESOURA MD3 (SALAS PARES) */}
          {mg.type === 'rps_md3' && (
            <div className="w-full max-w-2xl space-y-4">
              <div className="text-center text-xs font-black text-amber-200">
                {t('minigame.rps.handHeader', { round: mg.rpsRound })} · Primeiro a fazer 2 pontos vence a mesa
              </div>

              {/* Mesas simultâneas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {(mg.matches || []).map((m) => {
                  const isMyTable = Boolean(myId && (m.p1?.id === myId || m.p2?.id === myId));
                  const p1Done = !m.winnerId && committedIds.includes(m.p1?.id);
                  const p2Done = !m.winnerId && committedIds.includes(m.p2?.id);
                  const isMatchPoint = !m.winnerId && (m.score1 === 1 || m.score2 === 1);
                  const opp = m.p1?.id === myId ? m.p2 : m.p1;
                  const oppDone = m.p1?.id === myId ? p2Done : p1Done;
                  const lastWinnerName =
                    m.lastRoundResult?.roundWinner === m.p1?.id
                      ? m.p1?.name
                      : m.lastRoundResult?.roundWinner === m.p2?.id
                        ? m.p2?.name
                        : null;

                  return (
                    <div
                      key={m.matchId}
                      className={`rounded-2xl p-3 border-2 space-y-2.5 transition-all ${
                        m.winnerId
                          ? 'bg-emerald-950/75 border-emerald-400'
                          : isMyTable
                            ? 'bg-indigo-950/85 border-cyan-300 ring-2 ring-cyan-400/75'
                            : 'bg-black/55 border-yellow-400/60'
                      }`}
                      style={{ boxShadow: '0 4px 0 rgba(9, 13, 38, 0.7)' }}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-black">
                        <span className={isMyTable ? 'text-cyan-300' : 'text-white/60'}>
                          {isMyTable ? '⚔️ Sua mesa' : 'Mesa'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isMatchPoint && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white border border-yellow-300 text-xs font-black">
                              🔥 MATCH POINT
                            </span>
                          )}
                          <span className="text-white/70 tabular-nums">
                            {m.winnerId ? 'Encerrada' : `Mão ${mg.rpsRound || 1}`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs font-black">
                        <div className="flex flex-col items-start gap-1 min-w-0 flex-1">
                          <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                            <AvatarArt character={resolvePlayer(m.p1)} mood={p1Done ? 'feliz' : 'neutro'} size="xs" />
                            <span className="truncate">
                              {m.p1?.name}
                              {m.p1?.id === myId ? ' (Você)' : ''}
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Md3VictoryPips wins={m.score1} tone="cyan" />
                            <span className={p1Done ? 'text-emerald-300' : 'text-white/65'}>
                              {m.winnerId
                                ? m.winnerId === m.p1?.id
                                  ? '🏆 Venceu'
                                  : 'Encerrado'
                                : p1Done
                                  ? '✅ Pronto'
                                  : '⏳ Pensando'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!m.winnerId && (
                            <span
                              className={`w-8 h-8 rounded-xl border flex items-center justify-center text-base ${
                                p1Done
                                  ? 'bg-emerald-500/90 border-white text-black'
                                  : 'bg-black/50 border-cyan-400/50 mg-hand-bob'
                              }`}
                            >
                              {p1Done ? '🔒' : '🤜'}
                            </span>
                          )}
                          <span className="px-2.5 py-1 rounded-lg bg-yellow-400 text-black tabular-nums text-sm">
                            {m.score1} × {m.score2}
                          </span>
                          {!m.winnerId && (
                            <span
                              className={`w-8 h-8 rounded-xl border flex items-center justify-center text-base ${
                                p2Done
                                  ? 'bg-emerald-500/90 border-white text-black'
                                  : 'bg-black/50 border-rose-400/50 mg-hand-bob'
                              }`}
                            >
                              {p2Done ? '🔒' : '🤛'}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-1 min-w-0 flex-1">
                          <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                            <span className="truncate">
                              {m.p2?.name}
                              {m.p2?.id === myId ? ' (Você)' : ''}
                            </span>
                            <AvatarArt character={resolvePlayer(m.p2)} mood={p2Done ? 'feliz' : 'neutro'} size="xs" />
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className={p2Done ? 'text-emerald-300' : 'text-white/65'}>
                              {m.winnerId
                                ? m.winnerId === m.p2?.id
                                  ? '🏆 Venceu'
                                  : 'Encerrado'
                                : p2Done
                                  ? '✅ Pronto'
                                  : '⏳ Pensando'}
                            </span>
                            <Md3VictoryPips wins={m.score2} tone="rose" />
                          </div>
                        </div>
                      </div>

                      {isMyTable && !m.winnerId && (
                        <div className="rounded-xl bg-black/55 border border-cyan-400/40 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-black">
                          <span className="text-yellow-300">
                            Você: {myMg?.myChoice ? RPS_LABELS[myMg.myChoice] : '⏳ Escolha abaixo'}
                          </span>
                          <span className={oppDone ? 'text-emerald-300' : 'text-white/75'}>
                            {opp?.name}: {oppDone ? '✅ Escolheu!' : '⏳ Pensando...'}
                          </span>
                        </div>
                      )}

                      {m.lastRoundResult && (
                        <div className="rounded-xl bg-black/55 border border-white/15 px-2.5 py-1.5 text-xs text-center font-bold text-cyan-200 pop-in">
                          {t('minigame.rps.lastHand')} <span className="text-white font-black">{RPS_LABELS[m.lastRoundResult.m1]}</span> ×{' '}
                          <span className="text-white font-black">{RPS_LABELS[m.lastRoundResult.m2]}</span> ·{' '}
                          <span className={lastWinnerName ? 'text-emerald-300 font-black' : 'text-amber-300 font-black'}>
                            {lastWinnerName ? `🏆 ${lastWinnerName} levou!` : '🤝 Empate!'}
                          </span>
                        </div>
                      )}
                      {m.winnerId && (
                        <div className="text-xs text-center text-emerald-300 font-black">
                          🏆 {t('minigame.rps.winner', { name: m.winnerId === m.p1?.id ? m.p1?.name : m.p2?.name })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Botões do jogador sempre visíveis enquanto sua mesa está ativa */}
              {canPlayAsPlayer &&
                (() => {
                  const myAnyMatch = (mg.matches || []).find(
                    m => m.p1?.id === myId || m.p2?.id === myId
                  );
                  if (!myAnyMatch) return null;
                  if (myAnyMatch.winnerId) {
                    return (
                      <div className="p-3 rounded-2xl bg-black/60 border-2 border-emerald-400/80 text-center font-black text-xs sm:text-sm text-emerald-200">
                        {myAnyMatch.winnerId === myId
                          ? '🏆 Você venceu sua mesa! Aguardando as outras mesas terminarem...'
                          : '⚔️ Sua mesa encerrou — acompanhando os demais duelos...'}
                      </div>
                    );
                  }
                  const chosenMove = myMg?.myChoice || null;
                  const opponent = myAnyMatch.p1?.id === myId ? myAnyMatch.p2 : myAnyMatch.p1;
                  const opponentDone = opponent?.id ? committedIds.includes(opponent.id) : false;
                  return (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-3 gap-3">
                        {['rock', 'paper', 'scissors'].map((mv) => {
                          const isPicked = chosenMove === mv;
                          const isLocked = Boolean(chosenMove);
                          return (
                            <button
                              key={mv}
                              type="button"
                              disabled={isLocked}
                              onClick={() => emitWithFeedback('player:miniGameRps', { move: mv })}
                              className={`py-4 rounded-2xl border-3 font-black text-base transition flex flex-col items-center justify-center gap-1 ${
                                isPicked
                                  ? 'bg-yellow-400 text-black border-white scale-[1.03] ring-4 ring-yellow-200 cursor-default'
                                  : isLocked
                                    ? 'bg-slate-900/70 border-white/20 text-white/45 opacity-55 cursor-not-allowed'
                                    : 'bg-gradient-to-b from-indigo-700 to-purple-900 hover:brightness-115 border-yellow-300 text-white cursor-pointer active:scale-95'
                              }`}
                              style={{ boxShadow: isPicked ? '0 5px 0 #a16207' : '0 5px 0 #312e81' }}
                            >
                              <span>{RPS_LABELS[mv]}</span>
                              {isPicked && (
                                <span className="px-2 py-0.5 rounded bg-black/80 text-yellow-300 text-xs font-black">
                                  ✓ Escolhido
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {chosenMove && (
                        <div className="p-3 rounded-2xl bg-emerald-900/75 border-2 border-emerald-300 text-center font-black text-xs sm:text-sm">
                          ✅ {t('minigame.rps.sentWaiting', { move: RPS_LABELS[chosenMove] })} ·{' '}
                          {opponentDone
                            ? `${opponent?.name} também já escolheu!`
                            : `aguardando ${opponent?.name || 'rival'}...`}
                        </div>
                      )}
                    </div>
                  );
                })()}
            </div>
          )}

          {/* C. ⏱️ RELÓGIO CEGO (PAINEL LED 2.5D) */}
          {mg.type === 'blind_clock' && (
            <div className="w-full max-w-md space-y-4 text-center">
              {(() => {
                const isHidden = clockElapsed >= (mg.hideAfterMs || 1800);
                return (
                  <div
                    className={`rounded-3xl border-4 bg-[#050814] py-6 px-5 transition-colors ${
                      isHidden ? 'border-rose-400 mg-clock-pulse' : 'border-amber-400'
                    }`}
                    style={
                      isHidden
                        ? undefined
                        : {
                            boxShadow:
                              'inset 0 6px 18px rgba(0, 0, 0, 0.92), 0 6px 0 #78350f, 0 18px 32px rgba(0, 0, 0, 0.65)'
                          }
                    }
                  >
                    <div className="inline-block rounded-full border border-cyan-400/50 bg-cyan-950/60 px-3 py-0.5 text-xs font-black text-cyan-300 uppercase mb-2">
                      {isHidden ? '🔥 CONTANDO NO ESCURO' : t('minigame.clock.exactTarget')}
                    </div>
                    <div
                      className={`mx-auto max-w-xs rounded-2xl border-2 bg-black/90 py-3 px-4 text-5xl md:text-6xl font-black font-mono tabular-nums ${
                        isHidden ? 'border-rose-500/60 text-rose-300' : 'border-amber-500/40 text-yellow-300'
                      }`}
                      style={{
                        textShadow: isHidden
                          ? '0 0 18px rgba(251, 113, 133, 0.7)'
                          : '0 0 18px rgba(250, 204, 21, 0.65)'
                      }}
                    >
                      {!isHidden
                        ? `${(clockElapsed / 1000).toFixed(2)}${t('secondsAbbr')}`
                        : '??.??'}
                    </div>
                    {isHidden && (
                      <div className="text-xs font-black text-rose-300 mt-2.5">
                        🙈 {t('minigame.clock.hiddenHint')}
                      </div>
                    )}
                  </div>
                );
              })()}

              {canPlayAsPlayer && mg.participants?.includes(myId) && (
                myMg?.myChoice ? (
                  <div className="p-4 rounded-2xl bg-emerald-900/75 border-2 border-emerald-300 font-black text-sm tabular-nums pop-in">
                    🛑 {t('minigame.clock.stoppedAt', { time: (myMg.myChoice.elapsedMs / 1000).toFixed(2) })}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => emitWithFeedback('player:miniGameBlindClock', {})}
                    className="w-full py-5 rounded-2xl bg-gradient-to-r from-red-500 via-orange-500 to-yellow-400 text-black font-black text-xl border-3 border-white shadow-2xl cursor-pointer active:scale-95 transition"
                    style={{ boxShadow: '0 5px 0 #7f1d1d' }}
                  >
                    🛑 {t('minigame.clock.stopNowBtn')}
                  </button>
                )
              )}

              <ParticipantStatusStrip
                participantIds={mg.participants}
                committedIds={committedIds}
                resolvePlayer={resolvePlayer}
                doneLabel="🛑 Parou!"
                waitingLabel="⏱️ Contando..."
              />
            </div>
          )}

          {/* D. 👑 MENOR NÚMERO ÚNICO (1 A 10) */}
          {mg.type === 'lowest_unique' && (
            <div className="w-full max-w-xl space-y-4 text-center">
              <div className="text-xs md:text-sm font-black text-amber-200">
                {t('minigame.lowestUnique.instructions', { attempt: mg.attempt, max: mg.maxAttempts })}
              </div>
              {canPlayAsPlayer && mg.participants?.includes(myId) ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-5 gap-2 max-w-lg mx-auto">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                      const picked = myMg?.myChoice?.number === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => emitWithFeedback('player:miniGameLowestUnique', { number: num })}
                          className={`py-4 rounded-2xl border-3 font-black text-2xl transition cursor-pointer ${
                            picked
                              ? 'bg-yellow-400 text-black border-white scale-105 ring-4 ring-yellow-200/70'
                              : 'bg-indigo-800 hover:bg-indigo-700 border-cyan-300 text-white active:scale-95'
                          }`}
                          style={{ boxShadow: picked ? '0 4px 0 #a16207' : '0 4px 0 #1e1b4b' }}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>
                  {myMg?.myChoice?.number && (
                    <div className="max-w-lg mx-auto p-2.5 rounded-2xl bg-emerald-900/75 border-2 border-emerald-300 text-xs font-black text-emerald-100 pop-in">
                      🔒 Número #{myMg.myChoice.number} travado! Torcendo para ninguém repetir...
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm font-black text-cyan-200">
                  👑 {t('minigame.lowestUnique.watching', { count: mg.committedPlayerIds?.length || 0, total: mg.participants?.length || 0 })}
                </div>
              )}

              <ParticipantStatusStrip
                participantIds={mg.participants}
                committedIds={committedIds}
                resolvePlayer={resolvePlayer}
                cardMode={isHostScreen}
              />
            </div>
          )}

          {/* E. 💣 COFRES EXPLOSIVOS (COFRES CHANFRADOS 2.5D) */}
          {mg.type === 'bomb_vaults' && (
            <div className="w-full max-w-md space-y-3 text-center">
              <div className="text-xs font-black text-amber-200">
                {t('minigame.bombVaults.instructions')}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {Array.from({ length: 9 }).map((_, idx) => {
                  const picked = myMg?.myChoice?.vaultIndex === idx;
                  const canPick = canPlayAsPlayer && mg.participants?.includes(myId);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canPick}
                      onClick={() => canPick && emitWithFeedback('player:miniGameBombVault', { vaultIndex: idx })}
                      className={`relative py-4 rounded-2xl border-t-2 border-l-2 border-r-2 border-b-[5px] font-black text-xl md:text-2xl transition flex flex-col items-center justify-center gap-0.5 ${
                        picked
                          ? 'bg-gradient-to-b from-yellow-300 to-amber-500 text-black border-white scale-105 shadow-xl ring-4 ring-yellow-200/70'
                          : canPick
                            ? 'bg-gradient-to-b from-slate-700 to-slate-900 hover:from-slate-600 hover:to-slate-800 border-amber-400/80 text-yellow-100 cursor-pointer active:translate-y-0.5'
                            : 'bg-slate-900/80 border-slate-600/60 text-white/80 cursor-default'
                      }`}
                      style={{
                        boxShadow: picked
                          ? '0 5px 0 #b45309, 0 12px 24px rgba(250, 204, 21, 0.35)'
                          : '0 5px 0 #020617, 0 10px 18px rgba(0, 0, 0, 0.5)'
                      }}
                    >
                      <span>{picked ? '🔓' : '🔐'} #{idx + 1}</span>
                      {picked && (
                        <span className="px-1.5 py-0.5 rounded bg-black/80 text-yellow-300 text-xs font-black">
                          ✓ Seu cofre
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <ParticipantStatusStrip
                participantIds={mg.participants}
                committedIds={committedIds}
                resolvePlayer={resolvePlayer}
                doneLabel="🔐 Escolheu"
              />
            </div>
          )}
        </div>
      )}

      {/* ==================== FASE: MINIGAME_REVEAL ==================== */}
      {phase === 'MINIGAME_REVEAL' && mg.result && (
        <div className="flex-1 flex flex-col justify-center items-center gap-3 text-center">
          {mg.isLegendaryEvent && !mg.result.isDraw ? (
            <LegendaryRevealFlip
              award={mg.result.legendaryAwarded}
              winnerPlayer={winnerProfile}
              fallbackTitle={t('minigame.legendaryEventBadge')}
            />
          ) : (
            <div className="text-5xl pop-in">{mg.result.isDraw ? '🤝' : '🏆'}</div>
          )}

          <div className="text-lg md:text-2xl font-black text-yellow-300 telop-text">
            {mg.result.summary}
          </div>

          {mg.result.oddEvenDetail && (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-black/55 border-2 border-cyan-400 text-sm font-black pop-in">
              <span className="inline-flex items-center gap-1.5">
                <AvatarArt character={challengerProfile} size="xs" />
                <span>
                  {mg.result.oddEvenDetail.challengerNumber} ({mg.result.oddEvenDetail.challengerParity.toUpperCase()})
                </span>
              </span>
              <span>+</span>
              <span className="inline-flex items-center gap-1.5">
                <AvatarArt character={defenderProfile} size="xs" />
                <span>{mg.result.oddEvenDetail.defenderNumber}</span>
              </span>
              <span>=</span>
              <span className="text-yellow-300">
                {mg.result.oddEvenDetail.sum} ({mg.result.oddEvenDetail.sumLabel})
              </span>
            </div>
          )}

          {typeof mg.result.ball === 'number' && (
            <div className="w-full max-w-md space-y-1.5">
              <div
                className="rounded-2xl bg-[#06091E] border-2 border-yellow-400 p-2.5"
                style={{ boxShadow: 'inset 0 3px 10px rgba(0,0,0,0.85), 0 4px 0 #78350f' }}
              >
                <div className="relative h-7 rounded-full bg-slate-900 border border-white/25 overflow-hidden">
                  {[25, 50, 75].map((tick) => (
                    <span
                      key={tick}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/20"
                      style={{ left: `${tick}%` }}
                    />
                  ))}
                  <div
                    className="absolute top-0 bottom-0 w-3.5 -ml-1.5 rounded-full bg-yellow-300 shadow-[0_0_14px_#fde047] transition-all duration-700 ease-out"
                    style={{ left: `${ballRevealed ? mg.result.ball : 0}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-black text-cyan-200/80 tabular-nums mt-1 px-1">
                  <span>0</span>
                  <span>25</span>
                  <span>50</span>
                  <span>75</span>
                  <span>100</span>
                </div>
              </div>
              <div className="text-xs font-black text-yellow-300 tabular-nums">
                🎯 {t('minigame.rangeBall.ballResult', { ball: mg.result.ball })}
              </div>
            </div>
          )}

          {Array.isArray(mg.result.vaults) && (
            <div className="grid grid-cols-3 gap-2 w-64 pop-in">
              {mg.result.vaults.map((v, i) => (
                <div
                  key={i}
                  className={`py-2.5 rounded-xl border-b-4 border text-center font-black flex flex-col items-center ${
                    v === 'treasure'
                      ? 'bg-yellow-400/95 border-white text-black shadow-[0_0_14px_rgba(250,204,21,0.55)]'
                      : v === 'bomb'
                        ? 'bg-red-800/95 border-red-300 text-white'
                        : 'bg-slate-800/85 border-white/25 text-white/75'
                  }`}
                >
                  <span className="text-lg leading-none">{v === 'treasure' ? '🏆' : v === 'bomb' ? '💣' : '📦'}</span>
                  <span className="text-xs font-black opacity-80">#{i + 1}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
            {(mg.result.breakdown || []).map((b, i) => (
              <span
                key={`${b.playerId}_${i}`}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border ${
                  b.delta > 0
                    ? 'bg-emerald-700/90 border-emerald-200'
                    : b.delta < 0
                      ? 'bg-red-800/90 border-red-300'
                      : 'bg-slate-800 border-white/25'
                }`}
              >
                <AvatarArt character={resolvePlayer(b)} size="xs" />
                <span>
                  {b.name}: {b.delta >= 0 ? `+${b.delta}` : b.delta} {ptsAbbr} {b.note ? `(${b.note})` : ''}{' '}
                  {b.matchPoint ? `🔥 ${t('badges.matchPoint')}` : ''}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
