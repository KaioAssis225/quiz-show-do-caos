import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { CHARACTERS_BY_ID } from '../../utils/avatars.js';

const VALID_MOODS = new Set(['neutro', 'feliz', 'triste', 'maldoso', 'implacavel']);

const SIZE_CLASSES = {
  xs: 'size-7 text-sm',
  sm: 'size-10 text-lg',
  md: 'size-14 text-2xl',
  lg: 'size-24 text-4xl',
  xl: 'size-32 text-5xl'
};

const MOOD_HALO_STYLES = {
  neutro: 'radial-gradient(circle, rgba(56,189,248,0.45) 0%, transparent 72%)',
  feliz: 'radial-gradient(circle, rgba(250,204,21,0.58) 0%, rgba(34,197,94,0.3) 48%, transparent 74%)',
  triste: 'radial-gradient(circle, rgba(96,165,250,0.42) 0%, transparent 72%)',
  maldoso: 'radial-gradient(circle, rgba(236,72,153,0.58) 0%, rgba(192,38,211,0.35) 50%, transparent 74%)',
  implacavel: 'radial-gradient(circle, rgba(239,68,68,0.65) 0%, rgba(249,115,22,0.38) 50%, transparent 74%)'
};

export function AvatarArt({
  character,
  mood,
  size,
  className = '',
  lazy = false,
  fetchPriority,
  ariaLabel
}) {
  const { t } = useI18n();
  const isStringChar = typeof character === 'string';
  const id = isStringChar
    ? character
    : character?.characterId ?? character?.avatar ?? character?.id;
  const profile = CHARACTERS_BY_ID.get(id);

  const requestedMood = mood ?? (!isStringChar ? character?.mood : undefined);
  const resolvedMood = VALID_MOODS.has(requestedMood) ? requestedMood : 'neutro';

  const src = profile
    ? `${import.meta.env.BASE_URL}assets/characters/${encodeURIComponent(id)}/${resolvedMood}.webp`
    : null;
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const imgRef = useRef(null);

  useEffect(() => {
    const img = imgRef.current;
    if (src && img?.complete && img.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  const showImage = Boolean(src && failedSrc !== src);
  const isLoaded = Boolean(src && loadedSrc === src);

  const moodLabel = t(`moods.${resolvedMood}`, null, resolvedMood);
  const displayName = profile?.label || (!isStringChar ? character?.name : '') || '';
  const accessibleTitle = displayName ? `${displayName} · ${moodLabel}` : undefined;
  const resolvedAriaLabel =
    typeof ariaLabel === 'string' && ariaLabel.trim()
      ? ariaLabel
      : ariaLabel === true
        ? accessibleTitle
        : undefined;

  const sizeCls = size ? SIZE_CLASSES[size] || SIZE_CLASSES.md : '';
  const rootSizeClass = [sizeCls, className].filter(Boolean).join(' ') || 'size-12 text-2xl';

  return (
    <span
      data-mood={resolvedMood}
      className={`standee-25d relative inline-flex shrink-0 items-center justify-center ${rootSizeClass}`}
      title={accessibleTitle}
      aria-label={resolvedAriaLabel}
      aria-hidden={resolvedAriaLabel ? undefined : 'true'}
    >
      {/* Die-cut rear mood halo (no opaque box clipping the cutout) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6%] rounded-full blur-md opacity-60 transition-all duration-300"
        style={{ background: MOOD_HALO_STYLES[resolvedMood] || MOOD_HALO_STYLES.neutro }}
      />

      {showImage ? (
        <>
          {!isLoaded && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span
                className={`flex aspect-square h-[82%] max-h-full max-w-[82%] items-center justify-center rounded-full bg-gradient-to-br ${profile.color} opacity-35 animate-pulse`}
              >
                <svg viewBox="0 0 24 24" className="size-3/5 fill-white/45" aria-hidden="true">
                  <circle cx="12" cy="8.5" r="4" />
                  <path d="M5 20a7 7 0 0 1 14 0z" />
                </svg>
              </span>
            </span>
          )}
          <img
            ref={imgRef}
            key={src}
            src={src}
            alt={resolvedAriaLabel || ''}
            width={384}
            height={384}
            loading={lazy ? 'lazy' : 'eager'}
            fetchPriority={fetchPriority}
            decoding="async"
            draggable={false}
            className={`relative z-10 size-full object-contain transition-opacity duration-150 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              filter:
                resolvedMood === 'triste'
                  ? 'saturate(0.72) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.65))'
                  : 'drop-shadow(0 6px 10px rgba(0, 0, 0, 0.68))'
            }}
            onLoad={() => setLoadedSrc(src)}
            onError={() => setFailedSrc(src)}
          />
        </>
      ) : (
        <span className="relative z-10">
          {(!isStringChar ? character?.emoji : null) || profile?.emoji || '🎮'}
        </span>
      )}
    </span>
  );
}
