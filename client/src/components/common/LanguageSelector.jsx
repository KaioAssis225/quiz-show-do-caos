import { Globe } from 'lucide-react';
import { useI18n } from '../../context/I18nContext.jsx';

export function LanguageSelector({
  value,
  onChange,
  variant = 'compact',
  label,
  id = 'language-selector'
}) {
  const { language, languages, setLanguage, t } = useI18n();
  const currentValue = value || language || 'pt';
  const ariaLabel = label || t('selectLanguage');

  const handleChange = (event) => {
    const nextCode = event.target.value;
    if (onChange) {
      onChange(nextCode);
    } else {
      setLanguage(nextCode);
    }
  };

  if (variant === 'panel') {
    return (
      <div className="caos-lang-panel">
        <label htmlFor={id} className="caos-label">
          <span className="caos-lang-label-row">
            <Globe size={15} aria-hidden="true" />
            <span>{ariaLabel}</span>
          </span>
          <select
            id={id}
            value={currentValue}
            onChange={handleChange}
            className="caos-input caos-lang-select"
            aria-label={ariaLabel}
          >
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.nativeName}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }

  return (
    <label className="caos-top-link caos-lang-compact" title={ariaLabel}>
      <Globe size={16} aria-hidden="true" />
      <select
        id={id}
        value={currentValue}
        onChange={handleChange}
        aria-label={ariaLabel}
        className="caos-lang-native"
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.flag} {lang.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
