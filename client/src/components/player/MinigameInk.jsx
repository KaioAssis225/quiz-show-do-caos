import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

export function MinigameInk({ onCleared, onRestoreFocus }) {
  const { t } = useI18n();
  const canvasRef = useRef(null);
  const clearButtonRef = useRef(null);
  const restoreFocus = useRef(onRestoreFocus);
  restoreFocus.current = onRestoreFocus;
  const [progress, setProgress] = useState(0);
  const [cleanFlash, setCleanFlash] = useState(false);
  const strokesRef = useRef(0);
  const drawingRef = useRef(false);
  const clearedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width || 320;
    canvas.height = rect.height || 440;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#1e1b4b';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(
        Math.random() * canvas.width,
        Math.random() * canvas.height,
        24 + Math.random() * 44,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }, []);

  useEffect(() => {
    const button = clearButtonRef.current;
    button?.focus({ preventScroll: true });
    return () => {
      if (document.activeElement !== button && document.activeElement !== document.body) return;
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) restoreFocus.current?.();
      });
    };
  }, []);

  const scrub = (clientX, clientY) => {
    if (clearedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const ctx = canvas.getContext('2d');

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 36, 0, Math.PI * 2);
    ctx.fill();

    strokesRef.current += 1;
    const pct = Math.min(100, Math.round((strokesRef.current / 36) * 100));
    setProgress(pct);
    if (pct >= 100 && !clearedRef.current) {
      clearedRef.current = true;
      setCleanFlash(true);
      onCleared?.();
    }
  };

  const scrubBurst = () => {
    if (clearedRef.current) return;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(
          Math.random() * canvas.width,
          Math.random() * canvas.height,
          44,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    strokesRef.current += 6;
    const pct = Math.min(100, Math.round((strokesRef.current / 36) * 100));
    setProgress(pct);
    if (pct >= 100 && !clearedRef.current) {
      clearedRef.current = true;
      setCleanFlash(true);
      onCleared?.();
    }
  };

  const reduceMotion = isReducedMotionActive();

  return (
    <div className="absolute inset-0 z-30 rounded-3xl overflow-hidden select-none touch-none flex flex-col justify-between">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full cursor-crosshair"
        onMouseDown={(e) => {
          drawingRef.current = true;
          scrub(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => {
          if (drawingRef.current) scrub(e.clientX, e.clientY);
        }}
        onMouseUp={() => {
          drawingRef.current = false;
        }}
        onMouseLeave={() => {
          drawingRef.current = false;
        }}
        onTouchStart={(e) => {
          drawingRef.current = true;
          const touch = e.touches[0];
          if (touch) scrub(touch.clientX, touch.clientY);
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (drawingRef.current && touch) scrub(touch.clientX, touch.clientY);
        }}
        onTouchEnd={() => {
          drawingRef.current = false;
        }}
      />

      {/* Clean flash sweep at 100% */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 rounded-3xl ${
          reduceMotion ? '' : 'transition-opacity duration-200 ease-out'
        } ${cleanFlash ? 'opacity-90' : 'opacity-0'}`}
        style={{
          background:
            'radial-gradient(circle at center, rgba(255,255,255,0.92) 0%, rgba(165,243,252,0.72) 52%, transparent 88%)'
        }}
      />

      <div className="relative z-10 m-3 bg-red-600 border-2 border-yellow-300 rounded-2xl p-2.5 text-center shadow-2xl pointer-events-none">
        <div className="text-sm font-black">🚨 {t('effects.inkTitle')} 🦑</div>
        <div className="text-xs font-bold text-yellow-200">{t('effects.inkInstruction')}</div>
      </div>

      <div className="relative z-10 m-3 flex flex-col items-center gap-2">
        <div
          role="progressbar"
          aria-label={t('ux.inkProgress', null, 'Progresso da limpeza da tinta')}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2.5 w-48 overflow-hidden rounded-full border border-yellow-400/70 bg-black/85 pointer-events-none"
        >
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-cyan-300 transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
        <button
          type="button"
          ref={clearButtonRef}
          onClick={scrubBurst}
          className="px-4 py-2 rounded-full bg-black/90 hover:bg-slate-900 border-2 border-yellow-400 text-xs font-black text-yellow-300 tabular-nums shadow-lg active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <span aria-hidden="true">🧽</span> {t('ux.clearInk', null, 'Limpar tinta')} · {progress}%
        </button>
      </div>
    </div>
  );
}
