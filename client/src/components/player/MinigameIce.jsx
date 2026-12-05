import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { isReducedMotionActive } from '../../utils/reduceFx.js';
import { soundEngine } from '../../utils/soundEngine.js';

const ICE_SHARDS = [
  { top: '24%', left: '22%', tx: '-44px', ty: '-52px', rot: '-28deg' },
  { top: '28%', left: '72%', tx: '48px', ty: '-44px', rot: '26deg' },
  { top: '52%', left: '18%', tx: '-56px', ty: '18px', rot: '-42deg' },
  { top: '54%', left: '78%', tx: '54px', ty: '24px', rot: '38deg' },
  { top: '72%', left: '34%', tx: '-28px', ty: '52px', rot: '-18deg' },
  { top: '74%', left: '64%', tx: '30px', ty: '50px', rot: '22deg' }
];

export function MinigameIce({ serverHits = 0, onHit }) {
  const { t } = useI18n();
  const [shaking, setShaking] = useState(false);
  const [shattering, setShattering] = useState(false);
  const hits = Math.max(0, Math.min(5, Number(serverHits) || 0));
  const prevHitsRef = useRef(hits);

  const handleTap = useCallback(() => {
    soundEngine.playSabotage();
    if (!isReducedMotionActive()) {
      setShaking(true);
      setTimeout(() => setShaking(false), 240);
    }
    if (hits >= 4) {
      setShattering(true);
    }
    onHit?.();
  }, [hits, onHit]);

  useEffect(() => {
    if (hits >= 5 && prevHitsRef.current < 5) {
      setShattering(true);
    }
    prevHitsRef.current = hits;
  }, [hits]);

  // Spacebar shortcut to break ice (ignores inputs/textareas/selects)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onKeyDown = (e) => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.repeat) return;
      const target = e.target;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      handleTap();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap]);

  const reduceMotion = isReducedMotionActive();

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${t('effects.iceTitle')} — ${t('effects.iceProgress', { hits })}`}
      onClick={handleTap}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleTap();
        }
      }}
      className={`absolute inset-0 z-40 rounded-3xl overflow-hidden cursor-pointer select-none flex flex-col items-center justify-between p-4 text-center ${
        shaking && !reduceMotion ? 'shake-hit' : ''
      }`}
      style={{
        background:
          'radial-gradient(circle, rgba(186,230,253,0.92) 0%, rgba(14,165,233,0.95) 70%, rgba(3,105,161,0.98) 100%)',
        backdropFilter: 'blur(6px)',
        border: '4px solid #e0f2fe'
      }}
    >
      {/* Progressive SVG Ice Cracks (1 to 5 hits) */}
      <svg
        viewBox="0 0 320 420"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full z-10"
      >
        {hits >= 1 && (
          <g stroke="#f0f9ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.9">
            <path d="M160 190 L132 154 L106 142" />
            <path d="M160 190 L184 166 L204 152" />
            <path d="M160 190 L146 226" />
          </g>
        )}
        {hits >= 2 && (
          <g stroke="#e0f2fe" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.92">
            <path d="M106 142 L68 112 L34 104" />
            <path d="M184 166 L232 134 L276 118" />
            <path d="M146 226 L124 272 L96 306" />
          </g>
        )}
        {hits >= 3 && (
          <g stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.95">
            <path d="M160 190 L214 224 L252 262 L288 286" />
            <path d="M132 154 L142 94 L156 52" />
            <path d="M124 272 L174 294 L208 338" />
          </g>
        )}
        {hits >= 4 && (
          <g stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M68 112 L54 58 L28 24" />
            <path d="M232 134 L258 76 L296 38" />
            <path d="M96 306 L52 346 L22 392" />
            <path d="M252 262 L282 328 L302 388" />
            <polygon points="150,180 168,176 174,198 154,206" fill="rgba(255,255,255,0.28)" />
          </g>
        )}
        {hits >= 5 && (
          <g stroke="#fef08a" strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M160 190 L88 212 L20 228" />
            <path d="M160 190 L234 196 L304 192" />
            <path d="M160 190 L164 310 L158 404" />
          </g>
        )}
      </svg>

      {/* Shatter shards effect at 5/5 */}
      {(shattering || hits >= 5) && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
          {ICE_SHARDS.map((shard, idx) => (
            <span
              key={idx}
              className="absolute block size-6 bg-gradient-to-br from-white via-cyan-100 to-sky-300 shadow-lg"
              style={{
                top: shard.top,
                left: shard.left,
                clipPath: 'polygon(50% 0%, 100% 65%, 20% 100%)',
                transform: reduceMotion
                  ? 'scale(1)'
                  : `translate(${shard.tx}, ${shard.ty}) rotate(${shard.rot}) scale(1.15)`,
                opacity: reduceMotion ? 0.65 : 0.9,
                transition: reduceMotion ? 'none' : 'transform 280ms ease-out, opacity 280ms ease-out'
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-20 w-full bg-red-600 border-2 border-yellow-300 rounded-2xl p-2.5 shadow-xl">
        <div className="text-sm font-black">❄️ {t('effects.iceTitle')}</div>
        <div className="text-xs font-bold text-yellow-200">{t('effects.iceInstruction')}</div>
      </div>

      <div className="relative z-20 flex flex-col items-center">
        <div className="text-7xl drop-shadow-xl active:scale-125 transition-transform">🔨</div>
        <div className="mt-3 px-5 py-2 rounded-full bg-sky-950/90 border-2 border-cyan-300 text-2xl font-black text-cyan-200 tabular-nums">
          {t('effects.iceProgress', { hits })}
        </div>
        <div className="text-xs font-black text-sky-950 mt-2 bg-white/85 px-3 py-1 rounded-full">
          {hits === 0 ? t('effects.icePrompt0') : hits < 3 ? t('effects.icePromptMid') : `${t('effects.icePromptAlmost')} 💥`}
        </div>
      </div>

      <div className="relative z-20 w-full bg-sky-950/60 rounded-full h-4 overflow-hidden border-2 border-white">
        <div
          className="bg-yellow-400 h-full transition-all duration-150"
          style={{ width: `${(hits / 5) * 100}%` }}
        />
      </div>
    </div>
  );
}
