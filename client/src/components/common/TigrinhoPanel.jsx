import React, { useEffect, useId, useRef, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { AvatarArt } from './AvatarArt.jsx';
import { isReducedMotionActive } from '../../utils/reduceFx.js';
import { soundEngine } from '../../utils/soundEngine.js';
import './tigrinhoVictory.css';

const VICTORY_SPARKS = [
  [-108, -32], [-148, 10], [-102, 38], [-68, -47],
  [108, -32], [148, 10], [102, 38], [68, -47]
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeSector(cx, cy, r, startDeg, endDeg) {
  const sweep = endDeg - startDeg;
  if (sweep >= 360) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  }
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

export function TigrinhoPanel({
  socket,
  publicTigrinho,
  privateTigrinho,
  playerScore,
  inDebt,
  canPlay = true,
  requireQuizClose = false,
  paused = false,
  players = []
}) {
  const { t } = useI18n();
  const uid = useId();
  const [selectedTierIdx, setSelectedTierIdx] = useState(1); // Padrão: Clássico Tigrinho
  const [betAmount, setBetAmount] = useState(50);
  const [spinning, setSpinning] = useState(false);
  const [requestPending, setRequestPending] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [displayResult, setDisplayResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const spinTimeoutRef = useRef(null);

  useEffect(() => () => {
    if (spinTimeoutRef.current) {
      clearTimeout(spinTimeoutRef.current);
      spinTimeoutRef.current = null;
    }
    soundEngine.stopTigrinhoSpin();
  }, []);

  const tiers = publicTigrinho?.tiers || [];
  const maxBet = privateTigrinho?.maxBet || 0;
  const hasSpun = Boolean(privateTigrinho?.hasSpun);
  const spinInProgress = requestPending || spinning;
  const settledResult = spinInProgress ? null : displayResult || privateTigrinho?.myResult;
  const wheelResult = canPlay ? settledResult : publicTigrinho?.recentSpins?.[0];
  const activeTier = tiers.find((tier) => tier.id === wheelResult?.tierId) || tiers[selectedTierIdx] || tiers[0];
  const visibleRotation = wheelResult ? 360 - wheelResult.finalAngle : wheelRotation;

  useEffect(() => {
    if (maxBet >= 50 && betAmount > maxBet) {
      setBetAmount(maxBet);
    }
  }, [maxBet, betAmount]);

  if (!publicTigrinho || !activeTier) return null;

  const reduceMotion = isReducedMotionActive();
  const winDeg = Math.max(1, Math.min(359, Math.round((activeTier.winChance / 100) * 360)));
  const winMidDeg = winDeg / 2;
  const loseMidDeg = winDeg + (360 - winDeg) / 2;
  const winLabelPos = polarToCartesian(110, 110, 62, winMidDeg);
  const loseLabelPos = polarToCartesian(110, 110, 62, loseMidDeg);
  const winBoundaryEnd = polarToCartesian(110, 110, 96, winDeg);

  const winPatternId = `tigrinho-win-${uid}`;
  const losePatternId = `tigrinho-lose-${uid}`;

  const blockedReason = !canPlay
    ? null
    : hasSpun
      ? t('tigrinho.alreadySpun')
      : inDebt
        ? t('tigrinho.inDebtBlocked')
        : playerScore < 50
          ? t('tigrinho.minScoreBlocked')
          : null;

  const handleSpin = () => {
    if (!socket || !canPlay || paused || spinInProgress || blockedReason) return;
    setErrorMsg('');
    setRequestPending(true);
    soundEngine.playClick();
    socket.timeout(5000).emit(
      'player:spinTigrinho',
      { tierIndex: selectedTierIdx, betAmount },
      (error, res) => {
        setRequestPending(false);
        if (error || res?.error) {
          setErrorMsg(res?.error === 'paused' ? t('errors.paused') : res?.error || t('error'));
          return;
        }
        if (res?.result) {
          const r = res.result;
          setSpinning(true);
          const spins = reduceMotion ? 0 : 360 * 5;
          const targetRotation = spins + (360 - r.finalAngle);
          setWheelRotation(targetRotation);

          const settleDelay = reduceMotion ? 350 : 3200;
          soundEngine.playTigrinhoSpin(settleDelay, Boolean(r.won));
          if (spinTimeoutRef.current) {
            clearTimeout(spinTimeoutRef.current);
          }
          spinTimeoutRef.current = setTimeout(() => {
            spinTimeoutRef.current = null;
            setSpinning(false);
            setDisplayResult(r);
            if (r.won) soundEngine.playCorrect();
            else soundEngine.playWrong();
            if (soundEngine.getRole() !== 'phone') {
              soundEngine.playCrowd(r.won ? 'tigrinho_win' : 'tigrinho_loss');
            }
          }, settleDelay);
        }
      }
    );
  };

  const ptsAbbr = t('common.ptsAbbr');
  const maxProfit = Math.min(publicTigrinho.maxNetProfitCap, Math.round(betAmount * (activeTier.multiplier - 1)));

  return (
    <div className="min-w-0 flex flex-col gap-3">
      {/* Cabeçalho Tigrinho */}
      <div className="rounded-xl border border-amber-400/40 bg-black/40 p-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black text-yellow-200">🐯 {t('tigrinho.headerTitle')}</h2>
          <div className="text-xs font-semibold text-white/85">
            {t('tigrinho.headerSubtitle', { cap: publicTigrinho.maxNetProfitCap })}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="px-3 py-1.5 rounded-xl bg-red-600 border border-yellow-300 text-xs font-black text-center">
          {errorMsg}
        </div>
      )}

      {settledResult && (
        <div
          role="status"
          className={
            settledResult.won
              ? `tigrinho-victory${displayResult?.id === settledResult.id ? ' tigrinho-victory--reveal' : ''}`
              : 'w-full rounded-xl border-2 border-red-300 bg-red-800/95 px-3 py-2 text-center text-xs font-black text-white'
          }
        >
          {settledResult.won ? (
            <>
              <div className="tigrinho-victory__sparks" aria-hidden="true">
                {VICTORY_SPARKS.map(([x, y]) => (
                  <span key={x} style={{ '--spark-x': `${x}px`, '--spark-y': `${y}px` }} />
                ))}
              </div>
              <div className="tigrinho-victory__reward">
                <span className="tigrinho-victory__medal" aria-hidden="true">
                  <Trophy size={26} strokeWidth={2.4} />
                </span>
                <div className="tigrinho-victory__copy">
                  <div className="tigrinho-victory__title">{t('tigrinho.wonTitle')}</div>
                  <div className="tigrinho-victory__payout">
                    <strong><bdi>+{settledResult.delta}</bdi> <span>{ptsAbbr}</span></strong>
                    <bdi className="tigrinho-victory__multiplier">{settledResult.multiplier}×</bdi>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <><span aria-hidden="true">✕ 💀 </span>{t('tigrinho.lostBanner', { delta: settledResult.delta })}</>
          )}
          {settledResult.matchPoint && requireQuizClose && (
            <div className="mt-1 text-yellow-300">🔥 {t('badges.matchPointCloseQuiz')}</div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
        {/* Coluna da Roleta 2.5D Acessível */}
        <div className="md:col-span-5 flex flex-col items-center justify-center gap-3 bg-[#0B1033]/85 border-2 border-yellow-400/75 rounded-2xl p-4 shadow-xl">
          <div className="relative flex items-center justify-center">
            {/* Ponteiro fixo 2.5D no topo */}
            <div
              aria-hidden="true"
              className="absolute -top-3.5 z-30 flex flex-col items-center drop-shadow-[0_4px_6px_rgba(0,0,0,0.9)]"
            >
              <div className="w-5 h-2 rounded-t-md bg-amber-200 border border-black" />
              <div className="w-0 h-0 border-l-[13px] border-l-transparent border-r-[13px] border-r-transparent border-t-[20px] border-t-yellow-300" />
            </div>

            {/* Aro Estilo Cassino 2.5D */}
            <div
              className="relative rounded-full p-2.5 bg-gradient-to-b from-yellow-300 via-amber-500 to-amber-800 border-2 border-yellow-100"
              style={{
                boxShadow: '0 6px 0 #78350f, 0 16px 30px rgba(0, 0, 0, 0.65), 0 0 26px rgba(250, 204, 21, 0.32)'
              }}
            >
              {/* Lâmpadas decorativas no aro */}
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i * 30 * Math.PI) / 180;
                const x = 50 + Math.cos(angle) * 47;
                const y = 50 + Math.sin(angle) * 47;
                return (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={`pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-950 ${
                      i % 2 === 0 ? 'bg-yellow-100' : 'bg-amber-300'
                    }`}
                    style={{ left: `${x}%`, top: `${y}%` }}
                  />
                );
              })}

              {/* Disco da Roleta SVG com hachura + ícones ✓ / ✕ */}
              <div
                className="relative w-44 h-44 md:w-52 md:h-52 rounded-full border-3 border-black/80 bg-[#090D26] overflow-hidden flex items-center justify-center shadow-inner"
                style={{
                  transform: `rotate(${visibleRotation}deg)`,
                  transition: spinning
                    ? reduceMotion
                      ? 'transform 0.35s ease-out'
                      : 'transform 3.2s cubic-bezier(0.12, 0.85, 0.22, 1)'
                    : 'none'
                }}
              >
                <svg viewBox="0 0 220 220" className="size-full" aria-hidden="true">
                  <defs>
                    {/* Diagonal stripe hatch for WIN sector */}
                    <pattern id={winPatternId} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <rect width="12" height="12" fill="#059669" />
                      <line x1="0" y1="0" x2="0" y2="12" stroke="rgba(236, 253, 245, 0.42)" strokeWidth="4" />
                    </pattern>
                    {/* Cross-hatch pattern for LOSE sector */}
                    <pattern id={losePatternId} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
                      <rect width="12" height="12" fill="#b91c1c" />
                      <line x1="0" y1="0" x2="0" y2="12" stroke="rgba(254, 226, 226, 0.34)" strokeWidth="3" />
                      <line x1="0" y1="0" x2="12" y2="0" stroke="rgba(69, 10, 10, 0.45)" strokeWidth="2" />
                    </pattern>
                  </defs>

                  {/* Win Sector (0..winDeg) */}
                  <path
                    d={describeSector(110, 110, 106, 0, winDeg)}
                    fill={`url(#${winPatternId})`}
                  />

                  {/* Lose Sector (winDeg..360) */}
                  <path
                    d={describeSector(110, 110, 106, winDeg, 360)}
                    fill={`url(#${losePatternId})`}
                  />

                  {/* High-contrast sector boundary dividers */}
                  <line x1="110" y1="110" x2="110" y2="6" stroke="#FEF08A" strokeWidth="2.5" />
                  <line
                    x1="110"
                    y1="110"
                    x2={winBoundaryEnd.x}
                    y2={winBoundaryEnd.y}
                    stroke="#FEF08A"
                    strokeWidth="2.5"
                  />

                  {/* Colorblind-safe WIN icon & label */}
                  <g transform={`translate(${winLabelPos.x}, ${winLabelPos.y})`}>
                    <circle r="15" fill="#022c22" stroke="#A7F3D0" strokeWidth="2" />
                    <text
                      x="0"
                      y="5"
                      textAnchor="middle"
                      fill="#ECFDF5"
                      fontSize="16"
                      fontWeight="900"
                    >
                      ✓
                    </text>
                  </g>

                  {/* Colorblind-safe LOSE icon & label */}
                  <g transform={`translate(${loseLabelPos.x}, ${loseLabelPos.y})`}>
                    <circle r="15" fill="#450a0a" stroke="#FECACA" strokeWidth="2" />
                    <text
                      x="0"
                      y="5"
                      textAnchor="middle"
                      fill="#FEF2F2"
                      fontSize="15"
                      fontWeight="900"
                    >
                      ✕
                    </text>
                  </g>
                </svg>

                {/* Central brass hub */}
                <div
                  className="absolute z-10 w-16 h-16 rounded-full bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-700 border-3 border-white shadow-xl flex flex-col items-center justify-center text-black"
                  style={{ boxShadow: '0 3px 0 #78350f, 0 6px 14px rgba(0,0,0,0.65)' }}
                >
                  <span className="text-xl leading-none">{activeTier.emoji}</span>
                  <span className="text-xs font-black tabular-nums">{activeTier.multiplier}x</span>
                </div>
              </div>
            </div>
          </div>

          {/* Legenda daltônico-safe com hachura repeating-linear-gradient + ✓/✕ + rótulos */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-black mt-1">
            <span
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 px-2.5 py-1 text-emerald-100 shadow"
              style={{
                background:
                  'repeating-linear-gradient(45deg, rgba(5,150,105,0.92) 0px, rgba(5,150,105,0.92) 6px, rgba(16,185,129,0.72) 6px, rgba(16,185,129,0.72) 12px)'
              }}
            >
              <span aria-hidden="true">✓</span>
              <span>{t('tigrinho.winChance', { pct: activeTier.winChance })}</span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-2.5 py-1 text-red-100 shadow"
              style={{
                background:
                  'repeating-linear-gradient(-45deg, rgba(185,28,28,0.92) 0px, rgba(185,28,28,0.92) 6px, rgba(127,29,29,0.92) 6px, rgba(127,29,29,0.92) 12px)'
              }}
            >
              <span aria-hidden="true">✕</span>
              <span>{t('tigrinho.loseChance', { pct: activeTier.loseChance })}</span>
            </span>
          </div>


        </div>

        {/* Coluna de Controles / Níveis */}
        <div className="order-first md:order-none md:col-span-7 min-w-0 flex flex-col gap-2.5">
          <div className="grid grid-cols-3 gap-2">
            {tiers.map((tier, idx) => {
              const isSelected = tier.id === activeTier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={paused || spinInProgress || hasSpun || Boolean(wheelResult)}
                  aria-pressed={isSelected}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedTierIdx(idx);
                    setWheelRotation(0);
                  }}
                  className={`rounded-2xl p-2.5 bg-gradient-to-br ${tier.color} border-2 text-center transition cursor-pointer ${
                    isSelected ? 'ring-3 ring-yellow-300 scale-[1.03] border-white' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ boxShadow: '0 4px 0 rgba(9, 13, 38, 0.7)' }}
                >
                  <div className="text-2xl">{tier.emoji}</div>
                  <div className="text-xs font-black leading-tight mt-0.5">{t(`tigrinho.tiers.${tier.id}`, null, tier.name)}</div>
                  <div className="mt-1 px-1.5 py-0.5 rounded bg-black/60 text-yellow-300 text-xs font-black tabular-nums">
                    {tier.multiplier}x
                  </div>
                  <div className="text-xs font-bold text-white/95 mt-0.5">{t('tigrinho.chanceShort', { pct: tier.winChance })}</div>
                </button>
              );
            })}
          </div>

          {canPlay && (
            <div className="bg-black/55 border border-white/20 rounded-xl p-3 space-y-2.5">
              <p className="text-sm font-black tabular-nums text-yellow-200">{t('tigrinho.balance', { score: playerScore })}</p>
              {spinInProgress ? (
                <p role="status" className="text-center text-sm font-black text-yellow-200">{t('tigrinho.spinningBtn')}</p>
              ) : blockedReason ? (
                <div className="text-center text-xs font-black text-amber-300 py-2">{blockedReason}</div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-yellow-300">💰 {t('tigrinho.betLabel')}</span>
                    <span className="text-white text-sm tabular-nums">{betAmount} {ptsAbbr}</span>
                  </div>
                  {maxBet > 50 && (
                    <>
                      <input
                        type="range"
                        aria-label={t('tigrinho.betLabel')}
                        min={50}
                        max={Math.max(50, maxBet)}
                        step={1}
                        value={Math.min(betAmount, Math.max(50, maxBet))}
                        onChange={(e) => setBetAmount(Number(e.target.value))}
                        disabled={paused || spinning}
                        className="w-full accent-yellow-400 cursor-pointer"
                      />
                      <div className="flex gap-1.5">
                        {[50, 100, maxBet]
                          .filter((v, i, arr) => v >= 50 && v <= maxBet && arr.indexOf(v) === i)
                          .map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              disabled={paused || spinning}
                              onClick={() => setBetAmount(preset)}
                              className="flex-1 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-black cursor-pointer"
                            >
                              {preset === maxBet ? t('tigrinho.maxPreset', { amount: preset }) : `${preset} ${ptsAbbr}`}
                            </button>
                          ))}
                      </div>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={paused || spinInProgress}
                    onClick={handleSpin}
                    className="tigrinho-spin-button w-full py-3 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-500 text-black font-black text-sm border-2 border-white shadow-xl hover:brightness-110 active:scale-95 transition cursor-pointer"
                    style={{ boxShadow: '0 4px 0 #9a3412' }}
                  >
                    🐯 {t('tigrinho.spinBtn', { bet: betAmount, maxProfit })}
                  </button>
                </>
              )}
            </div>
          )}

          {/* Feed ao vivo da sala no Tigrinho */}
          {publicTigrinho.recentSpins?.length > 0 && (
            <div className="bg-black/50 border border-yellow-400/40 rounded-xl p-2.5 space-y-1.5">
              <div className="text-xs font-black uppercase text-yellow-300">🎰 {t('tigrinho.recentSpinsTitle')}</div>
              <div className="space-y-1 max-h-28 overflow-y-auto">
                {publicTigrinho.recentSpins.map((s) => {
                  const playerObj =
                    players?.find((p) => p.id === s.playerId) || {
                      id: s.playerId,
                      name: s.playerName,
                      emoji: s.playerEmoji
                    };
                  return (
                    <div key={s.id} className="text-xs font-bold flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <AvatarArt character={playerObj} size="xs" />
                        <span className="truncate">
                          {s.playerName} ({s.tierEmoji} {s.winChance}%)
                        </span>
                      </span>
                      <span className={`shrink-0 tabular-nums font-black ${s.won ? 'text-emerald-300' : 'text-red-300'}`}>
                        {s.won ? '✓ ' : '✕ '}
                        {s.won ? `+${s.delta} ${ptsAbbr}` : `${s.delta} ${ptsAbbr}`} {s.matchPoint ? '🔥' : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
