import { useEffect, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { getBossVisual } from '../../utils/bossVisuals.js';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

const BOSS_SIZES = '(max-width: 768px) 96px, 256px';

function getBossAssetUrls(bossId) {
  const encodedId = encodeURIComponent(bossId);
  return {
    full: `${import.meta.env.BASE_URL}assets/bosses/${encodedId}.webp`,
    compact: `${import.meta.env.BASE_URL}assets/bosses/${encodedId}@627.webp`
  };
}

export function BossRoundBanner({ state, variant = 'stage' }) {
  const { t } = useI18n();
  const boss = state?.currentBoss;
  const bossId = boss?.id;
  const isStage = variant !== 'compact';
  const [entering, setEntering] = useState(false);

  useEffect(() => {
    if (!state?.isBossRound || state?.phase !== 'PREPARATION' || !bossId) return;
    const { full, compact } = getBossAssetUrls(bossId);
    const isCompact =
      !isStage ||
      (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 768px)')?.matches);
    const preloader = new Image();
    preloader.decoding = 'async';
    preloader.sizes = BOSS_SIZES;
    preloader.srcset = `${compact} 627w, ${full} 1254w`;
    preloader.src = isCompact ? compact : full;
  }, [state?.isBossRound, state?.phase, bossId, isStage]);

  // Dramatic 2.5s stage entrance when the boss round starts (dutch tilt + slide + stamp)
  useEffect(() => {
    if (!isStage || !state?.isBossRound || state?.phase !== 'PREPARATION' || !bossId) {
      setEntering(false);
      return undefined;
    }
    if (isReducedMotionActive()) {
      setEntering(false);
      return undefined;
    }
    setEntering(true);
    const timer = setTimeout(() => setEntering(false), 2500);
    return () => clearTimeout(timer);
  }, [isStage, state?.isBossRound, state?.phase, bossId]);

  if (!state?.isBossRound || !boss) return null;

  const revealed = state.phase === 'REVEAL';
  const defeated =
    revealed &&
    Boolean(
      typeof state.lastReveal?.bossDefeated === 'boolean'
        ? state.lastReveal.bossDefeated
        : state.lastReveal?.breakdown?.some(result => result.isCorrect)
    );
  const column = state.phase === 'QUESTION' || (revealed && !defeated) ? 1 : 0;
  const row = revealed ? 1 : 0;

  const visual = getBossVisual(boss.id);
  const bossName = t(`bosses.${boss.id}.name`, null, boss.name);
  const bossPowerName = t(`bosses.${boss.id}.powerName`, null, boss.powerName);
  const bossPowerDesc = t(`bosses.${boss.id}.powerDesc`, null, boss.powerDesc);

  const revealStampLabel = defeated
    ? t('bossVisual.defeatedStamp', null, 'CHEFE DERROTADO!')
    : t('bossVisual.massacreStamp', null, 'MASSACRE DO CHEFE!');

  if (!isStage) {
    return (
      <div
        data-boss={boss.id}
        data-climate={visual.climate}
        className="relative flex items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left shadow-xl"
        style={{
          background: visual.bgTint,
          borderColor: visual.border,
          boxShadow: `0 4px 0 rgba(9, 13, 38, 0.85), 0 10px 24px rgba(0, 0, 0, 0.55)`
        }}
      >
        <div className="relative shrink-0">
          <BossArt key={boss.id} boss={boss} column={column} row={row} variant="compact" />
          {revealed && (
            <span
              className={`stamp-anim pointer-events-none absolute inset-x-0 bottom-0 z-20 rounded-md border border-black px-1.5 py-0.5 text-center text-xs font-black uppercase shadow ${
                defeated ? 'bg-emerald-400 text-black' : 'bg-red-600 text-yellow-200'
              }`}
            >
              {revealStampLabel}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="text-sm font-black uppercase text-yellow-200">{bossName}</div>
            <span className="rounded-lg bg-black/60 px-2 py-0.5 text-xs font-black text-yellow-200">
              {t('bosses.poolBadge', { pts: state.bossPoolPoints })}
            </span>
          </div>
          <div className="mt-1 text-xs font-bold text-white">
            <strong style={{ color: visual.accent }}>{bossPowerName}</strong> · {bossPowerDesc}
          </div>
        </div>
      </div>
    );
  }

  // Stage variant (Telão): 192-256px Mega-Boss frame-break above the frame + 2.5s dutch-tilt entrance
  const reduceMotion = isReducedMotionActive();

  return (
    <div
      data-boss={boss.id}
      data-climate={visual.climate}
      className={`relative mt-8 md:mt-12 overflow-visible rounded-3xl border-3 px-5 py-4 text-left shadow-2xl ${
        reduceMotion ? '' : 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
      }`}
      style={{
        background: visual.bgTint,
        borderColor: visual.border,
        transform: entering && !reduceMotion ? 'rotate(-1.5deg) translateY(0)' : 'rotate(0deg)',
        boxShadow: `0 6px 0 rgba(9, 13, 38, 0.9), 0 18px 36px rgba(0, 0, 0, 0.65), 0 0 42px ${visual.spotA}33`
      }}
    >
      {/* Spot glows anchored behind the Mega-Boss */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl opacity-45"
      >
        <div
          className="absolute -left-10 -top-10 size-52 rounded-full blur-2xl"
          style={{ background: visual.spotA }}
        />
        <div
          className="absolute -right-10 -bottom-10 size-52 rounded-full blur-2xl"
          style={{ background: visual.spotB }}
        />
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4 md:gap-6">
        {/* Mega-Boss Standee breaking above the frame */}
        <div
          className={`relative -mt-12 md:-mt-16 shrink-0 ${
            entering && !reduceMotion ? 'pop-in' : ''
          }`}
        >
          <BossArt key={boss.id} boss={boss} column={column} row={row} variant="stage" />

          {revealed && (
            <div
              className={`stamp-anim pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 -rotate-12 whitespace-nowrap rounded-xl border-3 border-black px-3 py-1.5 text-sm md:text-base font-black uppercase shadow-2xl ${
                defeated ? 'bg-emerald-400 text-black' : 'bg-red-600 text-yellow-200'
              }`}
            >
              {revealStampLabel}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/55 px-3 py-0.5 text-xs font-black uppercase tracking-wider"
              style={{ color: visual.accent }}
            >
              <span>👑</span>
              <span>{visual.label}</span>
            </span>
            <span className="rounded-xl border border-yellow-300/60 bg-black/65 px-3 py-1 text-xs md:text-sm font-black text-yellow-200 tabular-nums">
              {t('bosses.poolBadge', { pts: state.bossPoolPoints })}
            </span>
          </div>

          <h2 className="mt-1.5 text-xl md:text-3xl font-black uppercase tracking-tight text-yellow-200 telop-text">
            {bossName}
          </h2>

          <div
            className={`mt-2 inline-block rounded-xl border bg-black/55 px-3.5 py-2 text-xs md:text-sm font-bold text-white ${
              entering && !reduceMotion ? 'stamp-anim' : ''
            }`}
            style={{ borderColor: visual.border }}
          >
            <strong className="uppercase" style={{ color: visual.accent }}>
              ⚡ {bossPowerName}
            </strong>{' '}
            · {bossPowerDesc}
          </div>
        </div>
      </div>
    </div>
  );
}

function BossArt({ boss, column, row, variant = 'stage' }) {
  const [failed, setFailed] = useState(false);
  const urls = boss?.id ? getBossAssetUrls(boss.id) : null;
  const isCompact = variant === 'compact';
  const sizeClass = isCompact ? 'size-24 text-4xl' : 'size-48 md:size-64 text-6xl';

  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden ${sizeClass}`}
      style={{
        filter: 'drop-shadow(0 12px 18px rgba(0, 0, 0, 0.72))'
      }}
    >
      {urls && !failed ? (
        <img
          src={isCompact ? urls.compact : urls.full}
          srcSet={isCompact ? undefined : `${urls.compact} 627w, ${urls.full} 1254w`}
          sizes={isCompact ? '96px' : BOSS_SIZES}
          width={isCompact ? 627 : 1254}
          height={isCompact ? 627 : 1254}
          loading="lazy"
          decoding="async"
          alt=""
          className="absolute h-[200%] w-[200%] max-w-none"
          style={{ left: `${-100 * column}%`, top: `${-100 * row}%` }}
          onError={() => setFailed(true)}
        />
      ) : (
        boss.emoji
      )}
    </span>
  );
}
