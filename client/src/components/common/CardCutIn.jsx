import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { AvatarArt } from './AvatarArt.jsx';
import { CardArt } from './CardArt.jsx';
import { compressCutInDuration } from '../../utils/feedback.js';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

/**
 * Center-stage FIFO cut-in overlay for played cards.
 * Displays the card art alongside the author's standee (maldoso/feliz)
 * and optional target's standee (triste), compressing duration when 3+ stack.
 */
export function CardCutIn({
  battleFeed = [],
  players = [],
  events = null,
  onCutInStart,
  className = ''
}) {
  const { tCard } = useI18n();
  const [queue, setQueue] = useState([]);
  const seenIdsRef = useRef(new Set());
  const onCutInStartRef = useRef(onCutInStart);
  onCutInStartRef.current = onCutInStart;

  const sourceFeed = Array.isArray(events) ? events : battleFeed;

  useEffect(() => {
    if (!Array.isArray(sourceFeed) || sourceFeed.length === 0) return;

    // battleFeed is newest-first (unshift); process oldest-unseen first for FIFO order
    const unseen = [];
    for (let i = sourceFeed.length - 1; i >= 0; i -= 1) {
      const ev = sourceFeed[i];
      if (!ev?.cardId) continue;
      const evKey = ev.id || `${ev.cardId}_${ev.authorId || 'anon'}_${ev.targetId || 'all'}_${i}`;
      if (!seenIdsRef.current.has(evKey)) {
        seenIdsRef.current.add(evKey);
        unseen.push({ ...ev, _cutInKey: evKey });
      }
    }

    if (seenIdsRef.current.size > 120) {
      const recent = Array.from(seenIdsRef.current).slice(-60);
      seenIdsRef.current = new Set(recent);
    }

    if (unseen.length > 0) {
      setQueue((prev) => [...prev, ...unseen]);
    }
  }, [sourceFeed]);

  const active = queue[0] || null;
  const activeKey = active?._cutInKey || active?.id || null;
  const queueLen = queue.length;

  useEffect(() => {
    if (!activeKey) return undefined;
    onCutInStartRef.current?.(active);
    const duration = compressCutInDuration(queueLen);
    const timer = setTimeout(() => {
      setQueue((prev) => prev.slice(1));
    }, duration);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  if (!active) return null;

  const reduceMotion = isReducedMotionActive();
  const author =
    players.find((p) => p.id === active.authorId) ||
    (active.authorId ? { id: active.authorId, emoji: '🎭', name: active.authorName || '' } : null);
  const target = active.targetId
    ? players.find((p) => p.id === active.targetId) || {
        id: active.targetId,
        emoji: '🎯',
        name: active.targetName || ''
      }
    : null;

  const isLegendary = Boolean(active.isLegendary || active.cardId?.startsWith('legend_') || active.type === 'legendary');
  const isPositiveSelf = active.type === 'self' || active.targetType === 'self';
  const authorMood = isPositiveSelf ? 'feliz' : 'maldoso';
  const localizedCard = tCard({ id: active.cardId, name: active.cardName || active.cardId });

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 ${className}`}
    >
      <div
        key={activeKey}
        className={`relative flex flex-col items-center gap-3 rounded-3xl border-3 border-yellow-300 bg-[#090D26]/92 px-6 py-5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-md ${
          reduceMotion ? '' : 'pop-in'
        }`}
      >
        <div className="flex items-center justify-center gap-4 md:gap-6">
          {author && (
            <div className="flex flex-col items-center gap-1">
              <AvatarArt character={author} mood={authorMood} size="lg" />
              {author.name && (
                <span className="max-w-28 truncate rounded-lg bg-black/70 px-2 py-0.5 text-xs font-black text-yellow-200">
                  {author.name}
                </span>
              )}
            </div>
          )}

          <CardArt
            card={{
              ...localizedCard,
              type: active.type === 'shield' ? 'defense' : active.type,
              targetType: active.targetId ? 'single' : active.targetType,
              isLegendary
            }}
            isLegendary={isLegendary}
            interactiveTilt={false}
            className="w-28 md:w-36 shrink-0"
          />

          {target && (
            <div className="flex items-center gap-3">
              <span className="text-2xl md:text-3xl font-black text-rose-400 telop-text">➔</span>
              <div className="flex flex-col items-center gap-1">
                <AvatarArt character={target} mood="triste" size="lg" />
                {target.name && (
                  <span className="max-w-28 truncate rounded-lg bg-black/70 px-2 py-0.5 text-xs font-black text-rose-200">
                    {target.name}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="text-center">
          <div className="text-sm md:text-lg font-black uppercase tracking-wide text-yellow-300 telop-text">
            {localizedCard?.name || active.cardId}
          </div>
          {active.text && (
            <div className="mt-0.5 max-w-md text-xs md:text-sm font-bold text-white/95">
              {active.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
