import React, { useEffect, useState } from 'react';
import { HostView } from './components/host/HostView.jsx';
import { PlayerView } from './components/player/PlayerView.jsx';
import { MainMenu } from './components/menu/MainMenu.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { I18nProvider } from './context/I18nContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { applyReduceFxAttribute, getReduceFx } from './utils/reduceFx.js';
import { soundEngine } from './utils/soundEngine.js';
import { readPlayerSession } from './utils/playerSession.js';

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
        ) : mode === 'player' ? (
          <SocketProvider key="player">
            <PlayerView initialCode={urlCode} onBack={() => setMode('home')} />
          </SocketProvider>
        ) : (
          <MainMenu onSelect={handleSelectMode} />
        )}
      </AuthProvider>
    </I18nProvider>
  );
}
