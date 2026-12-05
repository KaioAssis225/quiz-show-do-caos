import { ArrowLeft, Zap } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';
import './menu.css';

export function MenuFrame({ children, onBack, actions, className = '' }) {
  const { t } = useI18n();
  const brand = <><span className="caos-mark"><Zap size={19} fill="currentColor" /></span> {t('common.brandName')}</>;

  return (
    <div className={`caos-menu ${className}`}>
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
  );
}

export function MenuBack({ onBack, children }) {
  const { t } = useI18n();
  return <button type="button" className="caos-back" onClick={onBack}><ArrowLeft size={16} /> {children || t('common.menuInitial')}</button>;
}

export function MenuStatus({ children, ready = false }) {
  return <span className={`caos-status ${ready ? 'is-ready' : ''}`} role="status"><i aria-hidden="true" />{children}</span>;
}
