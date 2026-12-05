import React, { useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { soundEngine } from '../../utils/soundEngine.js';

export function MinigamePigeon({ hits = 0, onShoo }) {
  const { t } = useI18n();
  const [bouncing, setBouncing] = useState(false);
  const [rateHint, setRateHint] = useState('');

  const handleTap = () => {
    soundEngine.playSabotage();
    setBouncing(true);
    setTimeout(() => setBouncing(false), 240);
    setRateHint('');
    onShoo?.((res) => {
      if (res?.error) {
        setRateHint(res.error);
      }
    });
  };

  const clampedHits = Math.min(3, Math.max(0, hits));

  return (
    <div
      className="absolute inset-0 z-30 rounded-3xl overflow-hidden select-none flex flex-col items-center justify-between p-3.5 sm:p-4 text-center border-4 border-amber-300 shadow-2xl"
      style={{
        background:
          'radial-gradient(circle at 50% 45%, rgba(254, 243, 199, 0.94) 0%, rgba(120, 53, 15, 0.96) 78%, rgba(69, 26, 3, 0.98) 100%)',
        backdropFilter: 'blur(6px)'
      }}
    >
      <div className="w-full bg-red-600 border-2 border-yellow-300 rounded-2xl p-2.5 shadow-xl">
        <div className="text-sm font-black text-white">🐦 {t('effects.stagePigeonTitle')}</div>
        <div className="text-xs font-bold text-yellow-200">
          {t('effects.stagePigeonInstruction')}
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 my-1">
        <button
          type="button"
          onClick={handleTap}
          aria-label={t('effects.stagePigeonTitle')}
          className={`min-w-[144px] min-h-[144px] sm:min-w-[164px] sm:min-h-[164px] px-6 py-4 rounded-full bg-amber-100/95 hover:bg-white border-4 border-amber-500 shadow-2xl flex flex-col items-center justify-center cursor-pointer active:scale-90 transition-transform ${
            bouncing ? 'shake-hit scale-105' : 'float-slow'
          }`}
        >
          <span className="text-7xl leading-none drop-shadow-md">🐦</span>
          <span className="mt-1.5 px-3 py-1 rounded-full bg-amber-600 text-white text-xs font-black uppercase">
            👋 {t('effects.stagePigeonProgress', { hits: clampedHits })}
          </span>
        </button>

        <div className="px-4 py-1.5 rounded-full bg-amber-950/95 border-2 border-yellow-300 text-lg font-black text-yellow-300 tabular-nums">
          {t('effects.stagePigeonProgress', { hits: clampedHits })}
        </div>

        <div className="text-xs font-black text-amber-950 bg-white/90 px-3 py-1 rounded-full max-w-full">
          {rateHint || t('effects.stagePigeonInstruction')}
        </div>
      </div>

      <div className="w-full bg-amber-950/75 rounded-full h-4 overflow-hidden border-2 border-white">
        <div
          className="bg-yellow-400 h-full transition-all duration-150"
          style={{ width: `${(clampedHits / 3) * 100}%` }}
        />
      </div>
    </div>
  );
}
