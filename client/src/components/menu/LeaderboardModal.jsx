import { useEffect, useState } from 'react';
import { Crown, Target, Trophy, User, X, Zap } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { MenuDialog } from './MenuFrame.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { soundEngine } from '../../utils/soundEngine.js';

const SORT_TABS = [
  { id: 'wins', icon: Trophy },
  { id: 'score', icon: Zap },
  { id: 'accuracy', icon: Target },
  { id: 'cups', icon: Crown }
];

export function LeaderboardModal({ open, onClose, onOpenAccount }) {
  const { t } = useI18n();
  const { account } = useAuth();
  const [sort, setSort] = useState('wins');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [requestFailed, setRequestFailed] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setLoading(true);
    setRequestFailed(false);
    fetch(`/api/leaderboard?sort=${encodeURIComponent(sort)}&limit=50`)
      .then((res) => {
        if (!res.ok) throw new Error('Leaderboard unavailable');
        return res.json();
      })
      .then((data) => {
        if (!cancelled) {
          setEntries(Array.isArray(data?.entries) ? data.entries : []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRequestFailed(true);
          setEntries([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, sort]);

  return (
    <MenuDialog open={open} onClose={onClose} labelledBy="qdc-ranking-title" className="caos-ranking-modal">
      <div className="studio-panel flex max-h-[85dvh] w-full flex-col rounded-3xl border-2 border-[var(--studio-border)] p-4 text-white sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 text-lg font-black text-[var(--gold-show)] md:text-xl">
            <Trophy size={22} aria-hidden="true" />
            <h2 id="qdc-ranking-title">{t('ranking.title')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/15 cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {SORT_TABS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={sort === id}
              onClick={() => {
                soundEngine.playClick();
                setSort(id);
              }}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-black transition cursor-pointer ${
                sort === id
                  ? 'border-[var(--gold-show)] bg-amber-500/20 text-[var(--gold-show)]'
                  : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
              }`}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{t(`ranking.${id}`)}</span>
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {loading ? (
            <p role="status" className="py-10 text-center text-sm font-bold text-white/65">{t('loading')}</p>
          ) : requestFailed ? (
            <p role="alert" className="py-10 text-center text-sm font-bold text-rose-300">{t('ranking.loadError')}</p>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-4 py-10 text-center">
              <Trophy size={36} className="text-amber-300/70" aria-hidden="true" />
              <p className="text-base font-black text-white">{t('ranking.empty')}</p>
              <p className="max-w-sm text-xs text-white/75">
                {t('ranking.emptyHelp')}
              </p>
              {!account && onOpenAccount && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                    onOpenAccount();
                  }}
                  className="mt-1 inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/20 px-4 py-2 text-xs font-black text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                >
                  <User size={14} aria-hidden="true" />
                  <span>{t('account.signInGoogle')}</span>
                </button>
              )}
            </div>
          ) : (
            <ol className="space-y-2">
              {entries.map((entry) => {
                const isMe = account && account.id === entry.id;
                const medalClass =
                  entry.rank === 1
                    ? 'border-amber-400/70 bg-amber-500/15'
                    : entry.rank === 2
                      ? 'border-slate-300/50 bg-slate-400/10'
                      : entry.rank === 3
                        ? 'border-orange-400/50 bg-orange-500/10'
                        : 'border-white/10 bg-black/30';

                return (
                  <li
                    key={entry.id}
                    className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 ${medalClass} ${
                      isMe ? 'ring-2 ring-[var(--neon-cyan)]' : ''
                    }`}
                  >
                    <span className="w-7 text-center text-base font-black tabular-nums text-[var(--gold-show)]">
                      #{entry.rank}
                    </span>
                    {entry.avatarUrl ? (
                      <img
                        src={entry.avatarUrl}
                        alt={entry.displayName}
                        referrerPolicy="no-referrer"
                        className="size-9 shrink-0 rounded-full border border-white/25 object-cover"
                      />
                    ) : (
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-xs font-black text-white">
                        {entry.displayName.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-black text-white">
                        {entry.displayName} {isMe ? t('ranking.you') : ''}
                      </p>
                      <p className="text-xs text-white/65">
                        {t('ranking.games', { count: entry.gamesPlayed })} · {entry.accuracyPct}% {t('ranking.accuracy')}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      {sort === 'score' ? (
                        <div className="text-sm font-black text-white">{entry.totalScore} {t('common.ptsAbbr')}</div>
                      ) : sort === 'accuracy' ? (
                        <div className="text-sm font-black text-[var(--neon-cyan)]">{entry.accuracyPct}%</div>
                      ) : sort === 'cups' ? (
                        <div className="text-sm font-black text-amber-300">{entry.nightCups} {t('ranking.cups')}</div>
                      ) : (
                        <div className="text-sm font-black text-[var(--gold-show)]">
                          {entry.wins} {t('ranking.wins')}
                        </div>
                      )}
                      {sort !== 'score' && <div className="text-xs text-white/55">{entry.totalScore} {t('common.ptsAbbr')}</div>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </MenuDialog>
  );
}
