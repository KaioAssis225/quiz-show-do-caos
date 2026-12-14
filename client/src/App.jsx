import React, { useEffect, useState } from 'react';
import { MainMenu } from './components/menu/MainMenu.jsx';
import { I18nProvider, useI18n } from './context/I18nContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { applyReduceFxAttribute, getReduceFx } from './utils/reduceFx.js';
import { soundEngine } from './utils/soundEngine.js';
import { readPlayerSession } from './utils/playerSession.js';

const HostView = React.lazy(() => import('./components/host/HostView.jsx').then(m => ({ default: m.HostView })));
const PlayerView = React.lazy(() => import('./components/player/PlayerView.jsx').then(m => ({ default: m.PlayerView })));
const SocketProvider = React.lazy(() => import('./context/SocketContext.jsx').then(m => ({ default: m.SocketProvider })));

function LoadingScreen() {
  const { t } = useI18n();
  return <div role="status" className="grid min-h-screen place-items-center">{t('loading')}</div>;
}

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const urlMode = params.get('mode');
  const urlHost = params.get('host');
  const urlCode = params.get('code') || '';
  const urlSource = params.get('source');

  const [mode, setMode] = useState(() => {
    if (urlMode === 'host' || urlHost === '1' || urlHost === 'true') return 'host';
    if (urlCode || readPlayerSession()) return 'player';
    return 'home';
  });

  const [hostSource, setHostSource] = useState(() =>
    urlSource === 'guest_cta' || urlSource === 'rematch_new_room' ? urlSource : 'menu'
  );

  useEffect(() => {
    applyReduceFxAttribute(getReduceFx());
    const handleReduceFxChange = (e) => {
      const enabled = typeof e?.detail?.enabled === 'boolean' ? e.detail.enabled : getReduceFx();
      applyReduceFxAttribute(enabled);
    };
    window.addEventListener('qdc:reduceFxChange', handleReduceFxChange);
    return () => window.removeEventListener('qdc:reduceFxChange', handleReduceFxChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let unlocked = false;
    const handleFirstGesture = () => {
      if (unlocked) return;
      unlocked = true;
      soundEngine.unlock();
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
    };
    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.device = mode === 'host' ? 'tv' : 'phone';
    }
  }, [mode]);

  const handleSelectMode = (nextMode) => {
    if (nextMode === 'host') setHostSource('menu');
    setMode(nextMode);
  };

  return (
    <I18nProvider>
      <AuthProvider>
        <React.Suspense fallback={<LoadingScreen />}>
          {mode === 'host' ? (
            <SocketProvider key="host">
              <HostView
                initialSource={hostSource}
                onBack={() => {
                  setHostSource('menu');
                  setMode('home');
                }}
              />
            </SocketProvider>
          ) : mode === 'player' || mode === 'demo' ? (
            <SocketProvider key="player">
              <PlayerView demo={mode === 'demo'} initialCode={urlCode} onBack={() => setMode('home')} />
            </SocketProvider>
          ) : (
            <MainMenu onSelect={handleSelectMode} />
          )}
        </React.Suspense>
      </AuthProvider>
    </I18nProvider>
  );
}
