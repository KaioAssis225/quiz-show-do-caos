import { useEffect, useState } from 'react';
import { BookOpen, Flame, Globe, Shield, Sparkles } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import { CardBack } from './CardBack.jsx';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

const baseUrl = import.meta.env.BASE_URL;

const FAMILY_STYLES = {
  sabotage: { key: 'sabotage', label: 'Trapaça', Icon: Flame },
  buff: { key: 'buff', label: 'Conhecimento', Icon: BookOpen },
  defense: { key: 'defense', label: 'Defesa', Icon: Shield },
  global: { key: 'global', label: 'Caos Global', Icon: Globe },
  legendary: { key: 'legendary', label: 'Lendárias', Icon: Sparkles }
};

export function resolveCardFamily(card, isLegendaryOverride) {
  const legendary = typeof isLegendaryOverride === 'boolean' ? isLegendaryOverride : Boolean(card?.isLegendary);
  if (legendary) return FAMILY_STYLES.legendary;

  const raw = String(card?.attribute || card?.category || card?.type || '').trim().toLowerCase();
  if (raw.includes('sabot') || raw.includes('trapac') || raw.includes('trapaç')) return FAMILY_STYLES.sabotage;
  if (raw.includes('def')) return FAMILY_STYLES.defense;
  if (raw.includes('glob') || raw.includes('caos') || raw.includes('chaos')) return FAMILY_STYLES.global;
  if (raw.includes('buff') || raw.includes('conhec')) return FAMILY_STYLES.buff;

  if (card?.targetType === 'single') return FAMILY_STYLES.sabotage;
  if (card?.targetType === 'global') return FAMILY_STYLES.global;
  return FAMILY_STYLES.buff;
}

export function getCardFrameMeta(card) {
  const targetType = card?.targetType === 'single' || card?.targetType === 'global' ? card.targetType : 'self';
  const isLegendary = Boolean(card?.isLegendary);

  const byTarget = {
    single: {
      targetType: 'single',
      seal: '🎯',
      selectedRingClass: 'ring-4 ring-rose-400 shadow-[0_18px_28px_rgba(244,63,94,0.5)]',
      badgeClass: 'bg-rose-600 border-rose-200 text-white',
      panelClass: 'border-rose-400/90 bg-rose-950/65 text-rose-100',
      shadowColor: '#881337'
    },
    global: {
      targetType: 'global',
      seal: '🌍',
      selectedRingClass: 'ring-4 ring-fuchsia-400 shadow-[0_18px_28px_rgba(217,70,239,0.5)]',
      badgeClass: 'bg-fuchsia-600 border-fuchsia-200 text-white',
      panelClass: 'border-fuchsia-400/90 bg-fuchsia-950/65 text-fuchsia-100',
      shadowColor: '#701a75'
    },
    self: {
      targetType: 'self',
      seal: '🙋',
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
      selectedRingClass: 'ring-4 ring-teal-200 shadow-[0_18px_30px_rgba(153,246,228,0.45)]',
      shadowColor: '#164e63'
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
  liftOnSelect = true,
  isLegendary,
  flipped = false,
  interactiveTilt = true,
  loading = 'lazy',
  alt = ''
}) {
  return (
    <CardImage
      key={card?.id || card?.name || 'card'}
      card={card}
      className={className}
      selected={selected}
      liftOnSelect={liftOnSelect}
      isLegendary={isLegendary}
      flipped={flipped}
      interactiveTilt={interactiveTilt}
      loading={loading}
      alt={alt}
    />
  );
}

function CardImage({ card, className, selected, liftOnSelect, isLegendary, flipped, interactiveTilt, loading, alt }) {
  const { language, t, tCard } = useI18n();
  const [unavailable, setUnavailable] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const hasPaintedFamilyIcon = card?.id === 'squid_ink' && !unavailable;
  const legendary = typeof isLegendary === 'boolean' ? isLegendary : Boolean(card?.isLegendary);
  const frame = getCardFrameMeta({ ...card, isLegendary: legendary });
  const family = resolveCardFamily(card, legendary);
  const FamilyIcon = family.Icon;
  const localizedCard = tCard(card);
  const title = localizedCard?.name !== card?.id ? localizedCard?.name : '';
  const brand = t('common.brandTitle', null, 'Quiz do Caos').replace(/^[¡!]+|[!！]+$/g, '').trim();
  const brandSize = Math.min(6.6, 71 / Array.from(brand).length);
  const titleWidth = hasPaintedFamilyIcon ? 99 : 109;
  const titleSize = Math.min(7.8, Math.max(5.5, titleWidth / (title?.length || 1)));
  const translatedFamily = t(`menu.catalog.${family.key}`, null, family.label);
  const familyLabel = language === 'pt' && (card?.attribute || legendary)
    ? family.label
    : (legendary ? translatedFamily : localizedCard?.attributeLabel || translatedFamily);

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
        selected && liftOnSelect ? '-translate-y-7 scale-105 z-20' : ''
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
        <div
          className={`card-25d qdc-card-frame relative size-full overflow-hidden rounded-[5%] ${
            legendary ? 'foil' : ''
          } ${selected ? frame.selectedRingClass : ''} ${hasPaintedFamilyIcon ? 'qdc-card-frame--painted-icon' : ''}`}
          data-card-family={family.key}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            boxShadow: legendary
              ? `0 5px 0 ${frame.shadowColor}, 0 12px 24px rgba(153, 246, 228, 0.3)`
              : `0 5px 0 ${frame.shadowColor}, 0 10px 20px rgba(0, 0, 0, 0.5)`
          }}
        >
          {!card?.id || unavailable ? (
            <div className="flex size-full items-center justify-center bg-[#0B1033]">
              <span className="text-2xl" aria-hidden="true">{card?.emoji || '🃏'}</span>
            </div>
          ) : (
            <img
              src={`${baseUrl}card-art/${encodeURIComponent(card.id)}.webp`}
              alt={alt || title || ''}
              width={480}
              height={672}
              loading={loading}
              decoding="async"
              draggable={false}
              className="qdc-card-art-img"
              onError={() => setUnavailable(true)}
            />
          )}

          {title && (
            <>
              <div className="qdc-card-brand" aria-hidden="true" style={{ fontSize: `${brandSize}cqi` }}>{brand}</div>
              <div className="qdc-card-family">
                {!hasPaintedFamilyIcon && <FamilyIcon className="qdc-card-family-icon" aria-hidden="true" />}
                <span className="qdc-card-family-label">{familyLabel}</span>
              </div>
              {Number.isFinite(card?.cost) && card.cost > 0 && (
                <span className="qdc-card-cost-pill">{card.cost}</span>
              )}
              <div className="qdc-card-title" style={{ fontSize: `${titleSize}cqi` }}>
                <span>{title}</span>
              </div>
            </>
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
