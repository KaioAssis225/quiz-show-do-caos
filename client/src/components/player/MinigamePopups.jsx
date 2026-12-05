import React, { useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { soundEngine } from '../../utils/soundEngine.js';

const RETRO_POPUPS = [
  {
    id: 'ram',
    title: 'CRITICAL_ERROR_98.EXE'
  },
  {
    id: 'prize',
    title: 'CONGRATS_VISITOR.BAT'
  },
  {
    id: 'virus',
    title: 'CHAOS_ANTIVIRUS.DLL'
  }
];

export function MinigamePopups({ closed = 0, onClosePopup }) {
  const { t } = useI18n();
  const [notice, setNotice] = useState('');
  const clampedClosed = Math.min(3, Math.max(0, closed));
  const remaining = RETRO_POPUPS.slice(clampedClosed);

  const handleClose = () => {
    soundEngine.playClick();
    setNotice('');
    onClosePopup?.((res) => {
      if (res?.error) {
        setNotice(res.error);
      }
    });
  };

  return (
    <div className="absolute inset-0 z-30 rounded-3xl overflow-hidden bg-slate-950/90 backdrop-blur-xs border-4 border-rose-500 p-2.5 sm:p-3.5 flex flex-col justify-between gap-2 select-none">
      <div className="w-full bg-red-700 border-2 border-yellow-300 rounded-xl px-3 py-2 text-center shadow-lg shrink-0">
        <div className="text-xs sm:text-sm font-black text-white">
          ⚠️ {t('effects.fakePopupsTitle')} ({t('effects.fakePopupsRemaining', { count: remaining.length })})
        </div>
        <div className="text-[11px] font-bold text-yellow-200">
          {notice || t('effects.fakePopupsInstruction')}
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col justify-center gap-2 overflow-hidden">
        {remaining.map((win, idx) => (
          <div
            key={win.id}
            className="w-full min-w-0 rounded-lg border-2 border-slate-100 bg-slate-200 text-slate-900 shadow-[4px_4px_0_rgba(0,0,0,0.75)] overflow-hidden"
            style={{
              transform: idx === 0 ? 'none' : `translateX(${Math.min(idx * 4, 8)}px)`
            }}
          >
            <div className="bg-gradient-to-r from-blue-900 via-blue-700 to-cyan-700 text-white px-2.5 py-1 flex items-center justify-between gap-2">
              <span className="text-[11px] font-black tracking-tight truncate">
                🖥️ {win.title}
              </span>
              <button
                type="button"
                onClick={handleClose}
                aria-label={`${t('effects.fakePopupCloseAria')} ${win.title}`}
                className="min-w-[44px] min-h-[44px] w-11 h-11 shrink-0 rounded-md bg-red-600 hover:bg-red-500 active:scale-95 text-white font-black text-lg border-2 border-white flex items-center justify-center shadow cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="px-2.5 py-1.5 min-w-0">
              <div className="text-xs font-black text-red-700 leading-tight break-words">
                ⚠️ {t('effects.fakePopupsTitle')}
              </div>
              <div className="text-[11px] font-bold text-slate-800 leading-snug break-words mt-0.5">
                {t('effects.fakePopupsInstruction')}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="w-full bg-slate-900 rounded-full h-3.5 overflow-hidden border-2 border-white shrink-0">
        <div
          className="bg-emerald-400 h-full transition-all duration-150"
          style={{ width: `${(clampedClosed / 3) * 100}%` }}
        />
      </div>
    </div>
  );
}
