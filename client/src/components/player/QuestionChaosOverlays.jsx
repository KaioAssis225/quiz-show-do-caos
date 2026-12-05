import React from 'react';
import { useI18n } from '../../context/I18nContext.jsx';

export function CrackedScreenOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[25] overflow-hidden rounded-2xl"
    >
      <svg
        viewBox="0 0 400 400"
        preserveAspectRatio="none"
        className="w-full h-full opacity-90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
      >
        <g stroke="rgba(255,255,255,0.78)" strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M 330 45 L 250 115 L 185 160 L 95 235 L 15 310" />
          <path d="M 330 45 L 385 15" />
          <path d="M 330 45 L 390 95" />
          <path d="M 330 45 L 295 5" />
          <path d="M 250 115 L 315 190 L 380 245" />
          <path d="M 250 115 L 195 75 L 125 25" />
          <path d="M 185 160 L 220 265 L 270 385" />
          <path d="M 185 160 L 90 140 L 10 95" />
          <path d="M 95 235 L 120 340 L 145 395" />
          <path d="M 95 235 L 20 225" />
        </g>
        <g stroke="rgba(186,230,253,0.5)" strokeWidth="1.2" fill="none">
          <polygon points="330,45 292,78 308,112 346,85" />
          <polygon points="185,160 154,186 196,204 214,174" />
        </g>
      </svg>
    </div>
  );
}

export function TvStaticOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[25] rounded-2xl tv-static-overlay"
    />
  );
}

export function ChaosSirenOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[25] rounded-2xl chaos-siren-overlay"
    />
  );
}

export function FlashlightOverlay({ pos }) {
  const x = pos?.x ?? 50;
  const y = pos?.y ?? 50;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 rounded-2xl"
      style={{
        background: `radial-gradient(circle 86px at ${x}% ${y}%, transparent 0%, rgba(2, 6, 23, 0.48) 54%, rgba(2, 6, 23, 0.985) 84%)`
      }}
    />
  );
}

export function StudioBlackoutOverlay({ remainingMs }) {
  const { t } = useI18n();
  const secs = Math.max(1, Math.ceil((remainingMs || 0) / 1000));
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[25] rounded-3xl flex flex-col items-center justify-center text-center p-6"
      style={{
        background:
          'radial-gradient(circle 120px at 50% 50%, rgba(15, 23, 42, 0.58) 0%, rgba(2, 6, 23, 0.96) 65%, rgba(0, 0, 0, 0.985) 100%)'
      }}
    >
      <div className="px-4 py-2 rounded-2xl bg-black/85 border-2 border-yellow-300 shadow-2xl">
        <div className="text-lg md:text-2xl font-black text-yellow-300">
          💡 {t('effects.studioBlackoutBanner')} ({secs}{t('secondsAbbr')})
        </div>
        <div className="text-xs font-bold text-amber-100 mt-0.5">
          {t('effects.flashlightInstruction')}
        </div>
      </div>
    </div>
  );
}
