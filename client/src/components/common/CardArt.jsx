import { useEffect, useState } from 'react';
import { CardBack } from './CardBack.jsx';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

const baseUrl = import.meta.env.BASE_URL;

export function getCardFrameMeta(card) {
  const targetType = card?.targetType === 'single' || card?.targetType === 'global' ? card.targetType : 'self';
  const isLegendary = Boolean(card?.isLegendary);

  const byTarget = {
    single: {
      targetType: 'single',
      seal: '🎯',
      ringClass: 'ring-2 ring-rose-500/95 border-2 border-rose-300/75',
      selectedRingClass: 'ring-4 ring-rose-400 shadow-[0_18px_28px_rgba(244,63,94,0.5)]',
      badgeClass: 'bg-rose-600 border-rose-200 text-white',
      panelClass: 'border-rose-400/90 bg-rose-950/65 text-rose-100',
      shadowColor: '#881337'
    },
    global: {
      targetType: 'global',
      seal: '🌍',
      ringClass: 'ring-2 ring-fuchsia-500/95 border-2 border-fuchsia-300/75',
      selectedRingClass: 'ring-4 ring-fuchsia-400 shadow-[0_18px_28px_rgba(217,70,239,0.5)]',
      badgeClass: 'bg-fuchsia-600 border-fuchsia-200 text-white',
      panelClass: 'border-fuchsia-400/90 bg-fuchsia-950/65 text-fuchsia-100',
      shadowColor: '#701a75'
    },
    self: {
      targetType: 'self',
      seal: '🙋',
      ringClass: 'ring-2 ring-emerald-400/95 border-2 border-emerald-200/75',
      selectedRingClass: 'ring-4 ring-emerald-300 shadow-[0_18px_28px_rgba(52,211,153,0.45)]',
      badgeClass: 'bg-emerald-600 border-emerald-200 text-white',
      panelClass: 'border-emerald-400/90 bg-emerald-950/65 text-emerald-100',
      shadowColor: '#065f46'
    }
  }[targetType];

  if (isLegendary) {
    return {
      ...byTarget,
      isLegendary: true,
      ringClass: `foil ring-2 ring-amber-300 ${targetType === 'single' ? 'border-2 border-rose-400' : targetType === 'global' ? 'border-2 border-fuchsia-400' : 'border-2 border-emerald-400'}`,
      selectedRingClass: 'ring-4 ring-yellow-300 shadow-[0_18px_30px_rgba(250,204,21,0.5)]',
      shadowColor: '#b45309'
    };
  }

  return {
    ...byTarget,
    isLegendary: false
  };
}

export function CardArt({
  card,
  className = '',
  selected = false,
  isLegendary,
  flipped = false,
  interactiveTilt = true,
  alt = ''
}) {
  return (
    <CardImage
      key={card?.id || card?.name || 'card'}
      card={card}
      className={className}
      selected={selected}
      isLegendary={isLegendary}
      flipped={flipped}
      interactiveTilt={interactiveTilt}
      alt={alt}
    />
  );
}

function CardImage({ card, className, selected, isLegendary, flipped, interactiveTilt, alt }) {
  const [unavailable, setUnavailable] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const legendary = typeof isLegendary === 'boolean' ? isLegendary : Boolean(card?.isLegendary);
  const frame = getCardFrameMeta({ ...card, isLegendary: legendary });

  useEffect(() => {
    if (flipped || !interactiveTilt) {
      setTilt({ rx: 0, ry: 0 });
    }
  }, [flipped, interactiveTilt]);

  const handlePointerMove = (e) => {
    if (!interactiveTilt || flipped || e.pointerType !== 'mouse') return;
    if (isReducedMotionActive()) return;
    if (typeof window !== 'undefined' && window.matchMedia && !window.matchMedia('(pointer: fine)').matches) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 16).toFixed(2)),
      ry: Number((px * 20).toFixed(2))
    });
  };

  const resetTilt = () => {
    if (tilt.rx !== 0 || tilt.ry !== 0) {
      setTilt({ rx: 0, ry: 0 });
    }
  };

  const reduceMotion = isReducedMotionActive();
  const transformValue = flipped
    ? 'rotateY(180deg)'
    : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`;

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      className={`relative aspect-[5/7] select-none ${
        selected ? '-translate-y-7 scale-105 z-20' : ''
      } ${reduceMotion ? '' : 'transition-transform duration-200 ease-out'} ${className}`}
      style={{ perspective: '900px' }}
    >
      <div
        className={`relative size-full ${
          reduceMotion ? '' : 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
        style={{
          transformStyle: 'preserve-3d',
          transform: transformValue
        }}
      >
        {/* Front Face */}
        <div
          className={`card-25d relative size-full overflow-hidden rounded-xl ${frame.ringClass} ${
            selected ? frame.selectedRingClass : ''
          }`}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            boxShadow: legendary
              ? `0 5px 0 ${frame.shadowColor}, 0 12px 24px rgba(250, 204, 21, 0.35)`
              : `0 5px 0 ${frame.shadowColor}, 0 10px 20px rgba(0, 0, 0, 0.5)`
          }}
        >
          {!card?.id || unavailable ? (
            <div className="flex size-full items-center justify-center bg-[#0B1033]">
              <span className="text-2xl" aria-hidden="true">
                {card?.emoji || '🃏'}
              </span>
            </div>
          ) : (
            <img
              src={`${baseUrl}card-art/${encodeURIComponent(card.id)}.webp`}
              alt={alt}
              width={480}
              height={672}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="block size-full object-cover"
              onError={() => setUnavailable(true)}
            />
          )}
        </div>

        {/* Back Face */}
        <div
          className="absolute inset-0 size-full"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)'
          }}
        >
          <CardBack prismatic={legendary} className="size-full" />
        </div>
      </div>
    </div>
  );
}
