import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

const GRID_COLS = 8;
const GRID_ROWS = 10;
const TOTAL_CELLS = GRID_COLS * GRID_ROWS;
const TARGET_CELLS = Math.ceil(TOTAL_CELLS * 0.62); // ~62% de área real limpa

export function MinigameInk({ onCleared, onRestoreFocus }) {
  const { t } = useI18n();
  const canvasRef = useRef(null);
  const clearButtonRef = useRef(null);
  const restoreFocus = useRef(onRestoreFocus);
  restoreFocus.current = onRestoreFocus;
  const [progress, setProgress] = useState(0);
  const [cleanFlash, setCleanFlash] = useState(false);
  const clearedCellsRef = useRef(new Set());
  const drawingRef = useRef(false);
  const clearPendingRef = useRef(false);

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

  const updateProgress = () => {
    const pct = Math.min(100, Math.round((clearedCellsRef.current.size / TARGET_CELLS) * 100));
    setProgress(pct);
    if (pct < 100) return;
    clearPendingRef.current = true;
    onCleared((ok) => {
      clearPendingRef.current = Boolean(ok);
      if (ok) setCleanFlash(true);
    });
  };

  const markCoveredCells = (canvas, cx, cy, radius) => {
    const cellW = canvas.width / GRID_COLS;
    const cellH = canvas.height / GRID_ROWS;
    const r2 = radius * radius;
    const minCol = Math.max(0, Math.floor((cx - radius) / cellW));
    const maxCol = Math.min(GRID_COLS - 1, Math.floor((cx + radius) / cellW));
    const minRow = Math.max(0, Math.floor((cy - radius) / cellH));
    const maxRow = Math.min(GRID_ROWS - 1, Math.floor((cy + radius) / cellH));
    for (let row = minRow; row <= maxRow; row += 1) {
      const centerY = (row + 0.5) * cellH;
      const dy = centerY - cy;
      for (let col = minCol; col <= maxCol; col += 1) {
        const centerX = (col + 0.5) * cellW;
        const dx = centerX - cx;
        if (dx * dx + dy * dy <= r2) {
          clearedCellsRef.current.add(row * GRID_COLS + col);
        }
      }
    }
  };

  const scrub = (clientX, clientY) => {
    if (clearPendingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const ctx = canvas.getContext('2d');
    const radius = 34;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    markCoveredCells(canvas, x, y, radius);
    updateProgress();
  };

  const scrubBurst = () => {
    if (clearPendingRef.current) return;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.globalCompositeOperation = 'destination-out';
      const remaining = [];
      for (let idx = 0; idx < TOTAL_CELLS; idx += 1) {
        if (!clearedCellsRef.current.has(idx)) remaining.push(idx);
      }
      const cellW = canvas.width / GRID_COLS;
      const cellH = canvas.height / GRID_ROWS;
      const picks = Math.min(9, remaining.length);
      for (let i = 0; i < picks; i += 1) {
        const pickPos = Math.floor(Math.random() * remaining.length);
        const cellIdx = remaining.splice(pickPos, 1)[0];
        const col = cellIdx % GRID_COLS;
        const row = Math.floor(cellIdx / GRID_COLS);
        const cx = (col + 0.5) * cellW;
        const cy = (row + 0.5) * cellH;
        ctx.beginPath();
        ctx.arc(cx, cy, 42, 0, Math.PI * 2);
        ctx.fill();
        clearedCellsRef.current.add(cellIdx);
      }
    } else {
      for (let i = 0; i < 9; i += 1) {
        clearedCellsRef.current.add(clearedCellsRef.current.size);
      }
    }
    updateProgress();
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
