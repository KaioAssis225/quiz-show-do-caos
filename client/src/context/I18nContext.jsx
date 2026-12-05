import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_LANGUAGES,
  LANG_STORAGE_KEY,
  PT_UI_FALLBACK,
  translateCard,
  translateTheme,
  translateUi
} from '../utils/i18n.js';
import { applyReduceFxAttribute, getReduceFx, setReduceFx as persistReduceFx } from '../utils/reduceFx.js';

const I18nContext = createContext(null);

function readStoredLang(validCodes) {
  if (typeof window === 'undefined') return 'pt';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && validCodes.has(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'pt';
}

export function I18nProvider({ children }) {
  const [languages, setLanguages] = useState(DEFAULT_LANGUAGES);
  const validCodes = useMemo(() => new Set(languages.map(l => l.code)), [languages]);

  const [preferredLanguage, setPreferredLanguage] = useState(() =>
    readStoredLang(new Set(DEFAULT_LANGUAGES.map(l => l.code)))
  );
  const [roomLanguage, setRoomLanguage] = useState(null);
  const [bundles, setBundles] = useState(() => ({
    pt: {
      langMeta: DEFAULT_LANGUAGES[0],
      ui: PT_UI_FALLBACK,
      themes: {},
      cards: {}
    }
  }));
  const [loading, setLoading] = useState(false);
  const [reduceFx, setReduceFxState] = useState(() => getReduceFx());
  const inFlightRef = useRef(new Set());

  useEffect(() => {
    applyReduceFxAttribute(reduceFx);
  }, [reduceFx]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onReduceFxChange = (event) => {
      const next = typeof event?.detail?.enabled === 'boolean' ? event.detail.enabled : getReduceFx();
      setReduceFxState(next);
    };
    window.addEventListener('qdc:reduceFxChange', onReduceFxChange);
    return () => window.removeEventListener('qdc:reduceFxChange', onReduceFxChange);
  }, []);

  const setReduceFx = useCallback((enabled) => {
    const active = persistReduceFx(enabled);
    setReduceFxState(active);
    return active;
  }, []);

  const toggleReduceFx = useCallback(() => {
    return setReduceFx(!reduceFx);
  }, [reduceFx, setReduceFx]);

  const language = roomLanguage && validCodes.has(roomLanguage)
    ? roomLanguage
    : validCodes.has(preferredLanguage)
      ? preferredLanguage
      : 'pt';

  // Fetch supported languages list from backend on mount
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/i18n/languages', { signal: controller.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!controller.signal.aborted && Array.isArray(data) && data.length > 0) {
          setLanguages(data);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const ensureBundle = useCallback((code) => {
    const target = code || 'pt';
    if (inFlightRef.current.has(target)) return;
    inFlightRef.current.add(target);
    if (target !== 'pt') setLoading(true);

    fetch(`/api/i18n/${encodeURIComponent(target)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data && data.ui) {
          setBundles(prev => ({ ...prev, [data.langMeta?.code || target]: data }));
        }
      })
      .catch(() => {})
      .finally(() => {
        inFlightRef.current.delete(target);
        setLoading(false);
      });
  }, []);

  // Preload PT bundle (for themes/cards) and active language bundle
  useEffect(() => {
    if (!bundles.pt?.themes || Object.keys(bundles.pt.themes).length === 0) {
      ensureBundle('pt');
    }
  }, [bundles.pt, ensureBundle]);

  useEffect(() => {
    const existing = bundles[language];
    if (!existing || !existing.themes || Object.keys(existing.themes).length === 0) {
      ensureBundle(language);
    }
  }, [language, bundles, ensureBundle]);

  const langMeta = useMemo(() => {
    return (
      bundles[language]?.langMeta ||
      languages.find(l => l.code === language) ||
      languages[0] ||
      DEFAULT_LANGUAGES[0]
    );
  }, [bundles, language, languages]);

  // Sync <html dir="..." lang="...">
  useEffect(() => {
    if (typeof document === 'undefined' || !langMeta) return;
    document.documentElement.dir = langMeta.dir === 'rtl' ? 'rtl' : 'ltr';
    document.documentElement.lang = langMeta.code || 'pt';
  }, [langMeta]);

  const setLanguage = useCallback(
    (code, { persist = true } = {}) => {
      const normalized = typeof code === 'string' ? code.trim().toLowerCase() : 'pt';
      const next = validCodes.has(normalized) ? normalized : 'pt';
      setPreferredLanguage(next);
      if (persist && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(LANG_STORAGE_KEY, next);
        } catch {
          // Ignore storage errors
        }
      }
    },
    [validCodes]
  );

  const syncRoomLanguage = useCallback(
    (code) => {
      if (!code) {
        setRoomLanguage(null);
        return;
      }
      const normalized = typeof code === 'string' ? code.trim().toLowerCase() : 'pt';
      setRoomLanguage(validCodes.has(normalized) ? normalized : 'pt');
    },
    [validCodes]
  );

  const activeBundle = bundles[language] || bundles.pt;
  const ptBundle = bundles.pt;

  const t = useCallback(
    (key, vars, fallbackText) =>
      translateUi(activeBundle?.ui, ptBundle?.ui, key, vars, fallbackText),
    [activeBundle, ptBundle]
  );

  const tTheme = useCallback(
    (themeKey) => translateTheme(activeBundle?.themes || ptBundle?.themes, themeKey),
    [activeBundle, ptBundle]
  );

  const tCard = useCallback(
    (card) => translateCard(activeBundle?.cards || ptBundle?.cards, card),
    [activeBundle, ptBundle]
  );

  const getLanguageMeta = useCallback(
    (code) => languages.find(l => l.code === code) || DEFAULT_LANGUAGES.find(l => l.code === code) || languages[0],
    [languages]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = t('common.brandTitle');
  }, [t]);

  const value = useMemo(
    () => ({
      language,
      preferredLanguage,
      roomLanguage,
      langMeta,
      languages,
      loading,
      reduceFx,
      setReduceFx,
      toggleReduceFx,
      setLanguage,
      syncRoomLanguage,
      t,
      tTheme,
      tCard,
      getLanguageMeta
    }),
    [
      language,
      preferredLanguage,
      roomLanguage,
      langMeta,
      languages,
      loading,
      reduceFx,
      setReduceFx,
      toggleReduceFx,
      setLanguage,
      syncRoomLanguage,
      t,
      tTheme,
      tCard,
      getLanguageMeta
    ]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
