import { Lightbulb, X } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';

export function FirstTimeTip({ text, onDismiss, className = '' }) {
  const { t } = useI18n();
  if (!text) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-950/90 px-3 py-2 text-xs font-bold text-amber-100 shadow-lg ${className}`}
    >
      <span className="flex items-center gap-2 min-w-0">
        <Lightbulb size={16} className="shrink-0 text-amber-300" aria-hidden="true" />
        <span className="leading-snug">{text}</span>
      </span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t('tips.dismiss', null, 'Entendi')}
        className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-amber-300/50 bg-amber-400/20 px-2.5 py-1 text-xs font-black text-amber-200 hover:bg-amber-400/35 cursor-pointer"
      >
        <span>{t('tips.dismiss', null, 'Entendi')}</span>
        <X size={13} aria-hidden="true" />
      </button>
    </div>
  );
}
