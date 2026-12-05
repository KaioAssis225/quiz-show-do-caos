import React, { useId } from 'react';

/**
 * Official 2.5D card back for Quiz do Caos!
 * Used in card flips, swaps, decoys, and legendary reveals.
 */
export function CardBack({ prismatic = false, className = '', label }) {
  const patternId = useId();

  return (
    <div
      aria-label={label || undefined}
      aria-hidden={label ? undefined : 'true'}
      className={`card-25d relative aspect-[5/7] overflow-hidden rounded-xl select-none flex items-center justify-center ${
        prismatic
          ? 'foil ring-2 ring-yellow-300 border-2 border-white'
          : 'border-2 border-amber-300/85'
      } ${className}`}
      style={{
        backgroundColor: '#0B1033',
        backgroundImage: prismatic
          ? 'linear-gradient(135deg, rgba(250,204,21,0.22) 0%, rgba(236,72,153,0.28) 35%, rgba(56,189,248,0.28) 68%, rgba(253,224,71,0.26) 100%), radial-gradient(circle at 50% 45%, #1e296b 0%, #0b1033 75%)'
          : 'radial-gradient(circle at 50% 45%, #161d52 0%, #0b1033 78%)',
        boxShadow: prismatic
          ? '0 5px 0 #b45309, 0 12px 24px rgba(250, 204, 21, 0.35)'
          : '0 5px 0 #090d26, 0 10px 20px rgba(0, 0, 0, 0.5)'
      }}
    >
      {/* Art Deco gold geometric auditorium floor pattern */}
      <svg
        viewBox="0 0 140 196"
        className="pointer-events-none absolute inset-0 size-full opacity-45"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id={patternId} width="28" height="28" patternUnits="userSpaceOnUse">
            <path
              d="M14 2 L26 14 L14 26 L2 14 Z"
              fill="none"
              stroke="#FACC15"
              strokeWidth="1.2"
              strokeOpacity="0.65"
            />
            <path
              d="M0 14 L14 0 M14 28 L28 14 M0 14 L14 28 M14 0 L28 14"
              stroke="#FDE047"
              strokeWidth="0.7"
              strokeOpacity="0.35"
            />
            <circle cx="14" cy="14" r="2.2" fill="#FACC15" fillOpacity="0.55" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="140" height="196" fill={`url(#${patternId})`} />
        <rect
          x="7"
          y="7"
          width="126"
          height="182"
          rx="8"
          fill="none"
          stroke={prismatic ? '#FDE047' : '#FACC15'}
          strokeWidth="2.2"
          strokeOpacity="0.85"
        />
        <rect
          x="12"
          y="12"
          width="116"
          height="172"
          rx="5"
          fill="none"
          stroke="#EC4899"
          strokeWidth="1"
          strokeOpacity="0.55"
        />
      </svg>

      {/* Prismatic sheen strip for Legendary backs */}
      {prismatic && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'linear-gradient(120deg, transparent 15%, rgba(253,224,71,0.45) 36%, rgba(56,189,248,0.45) 52%, rgba(236,72,153,0.45) 68%, transparent 86%)'
          }}
        />
      )}

      {/* Center tilted ? + CAOS! medallion */}
      <div className="relative z-10 flex flex-col items-center justify-center -rotate-6">
        <div
          className="flex size-12 sm:size-14 items-center justify-center rounded-full border-3 border-black shadow-lg"
          style={{
            background: 'linear-gradient(145deg, #EC4899 0%, #FACC15 100%)',
            boxShadow: '0 4px 0 #090d26, 0 0 18px rgba(236, 72, 153, 0.55)'
          }}
        >
          <span className="text-2xl sm:text-3xl font-black leading-none text-yellow-200 telop-text">
            ?
          </span>
        </div>
        <span
          className="-mt-2 rounded-md border-2 border-black bg-yellow-400 px-2 py-0.5 text-xs font-black tracking-wider text-white uppercase shadow"
          style={{
            background: 'linear-gradient(90deg, #EC4899 0%, #FACC15 100%)',
            textShadow: '1.5px 1.5px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000'
          }}
        >
          CAOS!
        </span>
      </div>
    </div>
  );
}
