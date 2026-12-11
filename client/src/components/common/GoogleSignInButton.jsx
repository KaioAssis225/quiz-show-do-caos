import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let gsiLoadPromise = null;
function loadGsiScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.accounts?.id) return Promise.resolve(true);
  if (gsiLoadPromise) return gsiLoadPromise;
  gsiLoadPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  }).then((loaded) => {
    if (!loaded) gsiLoadPromise = null;
    return loaded;
  });
  return gsiLoadPromise;
}

export function GoogleSignInButton({ onSuccess, onError }) {
  const { langMeta, t } = useI18n();
  const { googleClientId, signInWithGoogleCredential } = useAuth();
  const btnContainerRef = useRef(null);
  const [setupHintOpen, setSetupHintOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!googleClientId || !btnContainerRef.current) return undefined;
    let cancelled = false;

    loadGsiScript().then((loaded) => {
      if (cancelled || !btnContainerRef.current) return;
      if (!loaded) {
        onError?.('account.googleError');
        return;
      }
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (response) => {
            if (!response?.credential) return;
            setBusy(true);
            const result = await signInWithGoogleCredential(response.credential);
            setBusy(false);
            if (result.ok) {
              onSuccess?.(result.account);
            } else {
              onError?.('account.googleError');
            }
          }
        });
        btnContainerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(btnContainerRef.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          locale: langMeta?.speechLang,
          width: Math.min(280, btnContainerRef.current.clientWidth)
        });
      } catch {
        onError?.('account.googleError');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [googleClientId, signInWithGoogleCredential, onSuccess, onError, langMeta?.speechLang]);

  if (googleClientId) {
    return (
      <div className="flex w-full flex-col items-center gap-2">
        <div ref={btnContainerRef} className="flex min-h-[44px] w-full justify-center" />
        {busy && <p className="text-xs font-bold text-amber-300">{t('account.googleValidating')}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <button
        type="button"
        onClick={() => setSetupHintOpen((prev) => !prev)}
        className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-white/25 bg-white px-5 py-2.5 text-sm font-extrabold text-slate-900 shadow-lg transition hover:bg-slate-100 cursor-pointer"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.09A12 12 0 0 0 12 24Z" />
          <path fill="#FBBC05" d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.61H1.29a12 12 0 0 0 0 10.78l4-3.09Z" />
          <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.09C6.23 6.86 8.88 4.75 12 4.75Z" />
        </svg>
        <span>{t('account.googleContinue')}</span>
      </button>
      {setupHintOpen && (
        <p className="rounded-xl border border-amber-400/35 bg-amber-950/50 px-3 py-2 text-center text-xs text-amber-100">
          {t('account.googleUnavailable')}
        </p>
      )}
    </div>
  );
}
