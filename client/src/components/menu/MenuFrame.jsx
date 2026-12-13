import { startTransition, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Zap } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import AuditoriumStage25D from './AuditoriumStage25D.jsx';
import './menu.css';

export function MenuFrame({ children, onBack, actions, className = '' }) {
  const { t } = useI18n();
  const root = useRef(null);
  const [stageReady, setStageReady] = useState(false);
  // Let the interactive menu paint before mounting the decorative SVG crowd.
  useEffect(() => {
    const frame = requestAnimationFrame(() => startTransition(() => setStageReady(true)));
    return () => cancelAnimationFrame(frame);
  }, []);
  const brand = <><span className="caos-mark"><Zap size={19} fill="currentColor" /></span> {t('common.brandName')}</>;

  return (
    <div ref={root} className={`caos-menu ${className}`}>
      {stageReady && <AuditoriumStage25D menuRef={root} />}
      <div className="caos-menu-shell">
        <header className="caos-top">
          {onBack ? (
            <button type="button" className="caos-brand" onClick={onBack} aria-label={t('common.backToMainMenu')}>{brand}</button>
          ) : (
            <span className="caos-brand">{brand}</span>
          )}
          {actions && <div className="caos-top-actions">{actions}</div>}
        </header>
        {children}
      </div>
    </div>
  );
}

export function MenuBack({ onBack, children }) {
  const { t } = useI18n();
  return <button type="button" className="caos-back" onClick={onBack}><ArrowLeft size={16} /> {children || t('common.menuInitial')}</button>;
}

export function MenuStatus({ children, ready = false }) {
  return <span className={`caos-status ${ready ? 'is-ready' : ''}`} role="status"><i aria-hidden="true" />{children}</span>;
}

export function MenuDialog({ open, onClose, labelledBy, className, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`caos-menu-modal ${className}`}
    >
      {open && children}
    </dialog>
  );
}
