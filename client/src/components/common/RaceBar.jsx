import React from 'react';
import { useI18n } from '../../context/I18nContext.jsx';

export function RaceBar({ player, targetScore = 2000, compact = false }) {
  const { t } = useI18n();
  if (!player) return null;

  const safeTarget = Math.max(1, Number(targetScore) || 2000);
  const score = Number(player.score) || 0;
  const pct = Math.max(0, Math.min(100, Math.round((score / safeTarget) * 100)));
  const isDangerZone = pct >= 80;
  const isMatchPoint = Boolean(player.matchPoint || score >= safeTarget);
  const streak = Number(player.correctStreak) || 0;
  const ptsAbbr = t('common.ptsAbbr', null, 'PTS');

  const fillClass = player.inDebt
    ? 'bg-red-500'
    : isMatchPoint
      ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400'
      : isDangerZone
        ? 'bg-gradient-to-r from-orange-400 to-yellow-300'
        : 'bg-gradient-to-r from-cyan-400 to-sky-300';

  return (
    <div className={compact ? 'w-full space-y-1' : 'w-full space-y-1.5'}>
      <div className="flex items-center justify-between gap-2 text-[11px] font-black">
        <span className="tabular-nums text-white/90">
          {score} / {safeTarget} {ptsAbbr} ({pct}%)
        </span>
        <div className="flex items-center gap-1 flex-wrap justify-end">
          {player.inDebt && (
            <span className="px-1.5 py-0.5 rounded bg-red-600 border border-yellow-300 text-xs font-black text-white">
              {t('badges.inDebtShort', null, 'NOME SUJO')}
            </span>
          )}
          {streak >= 3 && (
            <span className="px-1.5 py-0.5 rounded bg-orange-600 border border-yellow-300 text-xs font-black text-white">
              🔥 {t('race.onFireStreak', { count: streak }, `EM CHAMAS x${streak}`)}
            </span>
          )}
          {isMatchPoint && (
            <span className="px-1.5 py-0.5 rounded bg-yellow-400 text-black border border-white text-xs font-black">
              🏁 {t('badges.matchPoint', null, 'MATCH POINT!')}
            </span>
          )}
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeTarget}
        aria-valuenow={Math.max(0, score)}
        aria-label={t(
          'race.progressAria',
          { name: player.name, score, target: safeTarget },
          `${player.name}: ${score} de ${safeTarget} pontos`
        )}
        className={`relative w-full ${compact ? 'h-2.5' : 'h-3.5'} rounded-full bg-black/55 border border-white/25 overflow-hidden`}
      >
        {/* Marco 50% */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 w-px bg-white/35 z-10 pointer-events-none"
        />
        {/* Zona de perigo 80% */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-[80%] w-px bg-amber-300/75 z-10 pointer-events-none"
        />
        <div
          className={`race-bar h-full rounded-full ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
