import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../context/I18nContext.jsx';
import { getCardFrameMeta } from './CardArt.jsx';

const LONG_PRESS_MS = 350;
const MOVE_CANCEL_PX = 10;
const TOUCH_AUTO_HIDE_MS = 4500;

export function CardPreviewTrigger({
  card,
  children,
  className = '',
  disabled = false,
  targetName = ''
}) {
  const { t } = useI18n();
  const wrapperRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const autoHideTimerRef = useRef(null);
  const touchStartRef = useRef(null);
  const lastTouchAtRef = useRef(0);
  const suppressNextClickRef = useRef(false);

  const [previewState, setPreviewState] = useState(null); // { left, top, placeBelow }

  const clearTimers = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  const hidePreview = useCallback(() => {
    clearTimers();
    setPreviewState(null);
  }, [clearTimers]);

  const openPreview = useCallback((isTouch = false) => {
    if (disabled || !card || !wrapperRef.current || typeof window === 'undefined') return;
    const rect = wrapperRef.current.getBoundingClientRect();
    if (!rect.width && !rect.height) return;

    const cardWidth = Math.min(288, window.innerWidth - 24);
    const centerX = rect.left + rect.width / 2;
    const left = Math.max(12 + cardWidth / 2, Math.min(window.innerWidth - 12 - cardWidth / 2, centerX));
    const placeBelow = rect.top < 190;
    const top = placeBelow ? rect.bottom + 10 : rect.top - 10;

    setPreviewState({ left, top, placeBelow, width: cardWidth });

    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
    if (isTouch) {
      autoHideTimerRef.current = setTimeout(() => {
        setPreviewState(null);
      }, TOUCH_AUTO_HIDE_MS);
    }
  }, [card, disabled]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    if (!previewState || typeof window === 'undefined') return undefined;
    const dismissOnScrollOrOutside = (ev) => {
      if (wrapperRef.current && ev.target instanceof Node && wrapperRef.current.contains(ev.target)) {
        return;
      }
      hidePreview();
    };
    window.addEventListener('scroll', hidePreview, true);
    window.addEventListener('pointerdown', dismissOnScrollOrOutside, true);
    return () => {
      window.removeEventListener('scroll', hidePreview, true);
      window.removeEventListener('pointerdown', dismissOnScrollOrOutside, true);
    };
  }, [previewState, hidePreview]);

  const handleMouseEnter = () => {
    // Evita hover fantasma logo após toque no celular
    if (Date.now() - lastTouchAtRef.current < 600) return;
    openPreview(false);
  };

  const handleMouseLeave = () => {
    if (Date.now() - lastTouchAtRef.current < 600) return;
    hidePreview();
  };

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' || disabled || !card) return;
    lastTouchAtRef.current = Date.now();
    suppressNextClickRef.current = false;
    touchStartRef.current = { x: e.clientX, y: e.clientY };

    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null;
      suppressNextClickRef.current = true;
      openPreview(true);
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e) => {
    if (!touchStartRef.current || !longPressTimerRef.current) return;
    const dist = Math.hypot(
      e.clientX - touchStartRef.current.x,
      e.clientY - touchStartRef.current.y
    );
    if (dist > MOVE_CANCEL_PX) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerUpOrCancel = (e) => {
    if (e.pointerType !== 'mouse') {
      lastTouchAtRef.current = Date.now();
    }
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    touchStartRef.current = null;
  };

  const handleClickCapture = (e) => {
    if (suppressNextClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextClickRef.current = false;
    }
  };

  const handleContextMenu = (e) => {
    if (Date.now() - lastTouchAtRef.current < 1000) {
      e.preventDefault();
    }
  };

  const frame = getCardFrameMeta(card);
  const targetLabel =
    frame.targetType === 'single'
      ? targetName
        ? `${frame.seal} ${t('badges.targetSingle', null, '1 Rival')}: ${targetName}`
        : `${frame.seal} ${t('badges.targetSingle', null, '1 Rival')}`
      : frame.targetType === 'global'
        ? `${frame.seal} ${t('badges.targetGlobal', null, 'Sala Toda')}`
        : `${frame.seal} ${t('badges.targetSelf', null, 'Próprio')}`;

  return (
    <div
      ref={wrapperRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={() => openPreview(false)}
      onBlur={hidePreview}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onClickCapture={handleClickCapture}
      onContextMenu={handleContextMenu}
      style={{ WebkitTouchCallout: 'none' }}
      className={`inline-flex shrink-0 ${className}`}
    >
      {children}
      {previewState &&
        card &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            style={{
              left: `${previewState.left}px`,
              top: `${previewState.top}px`,
              width: `${previewState.width}px`,
              transform: previewState.placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)'
            }}
            className="pointer-events-none fixed z-[85] rounded-2xl border-2 border-yellow-300 bg-slate-950/95 p-3 text-left text-white shadow-2xl backdrop-blur-md"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <strong className="text-xs font-black text-yellow-300 leading-tight">
                {card.name}
              </strong>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-black ${frame.badgeClass}`}
              >
                {targetLabel}
              </span>
            </div>
            {card.description && (
              <p className="text-xs font-bold leading-snug text-white/95">
                {card.description}
              </p>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
