import React from 'react';
import { useI18n } from '../../context/I18nContext.jsx';

const DIFFICULTY_COLORS = {
  1: 'text-emerald-400 bg-emerald-950/70 border-emerald-500/50',
  2: 'text-teal-300 bg-teal-950/70 border-teal-500/50',
  3: 'text-amber-300 bg-amber-950/70 border-amber-500/50',
  4: 'text-orange-400 bg-orange-950/70 border-orange-500/50',
  5: 'text-red-400 bg-red-950/70 border-red-500/50'
};

export function DifficultyBadge({ difficulty = 3, showLabel = true, className = '' }) {
  const { t } = useI18n();
  const diff = Math.min(Math.max(Number(difficulty) || 3, 1), 5);
  const color = DIFFICULTY_COLORS[diff] || DIFFICULTY_COLORS[3];
  const label = t(`difficulty.${diff}`);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-black shadow-sm ${color} ${className}`}
      title={t('common.difficultyTooltip', { label, level: diff })}
    >
      <span className="tracking-widest">
        {'★'.repeat(diff)}
        <span className="opacity-40">{'☆'.repeat(5 - diff)}</span>
      </span>
      {showLabel && <span className="text-xs uppercase font-bold tracking-normal opacity-90">({label})</span>}
    </span>
  );
}
