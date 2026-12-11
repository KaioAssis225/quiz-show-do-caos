import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AUTH_TOKEN_KEY = 'qdc.authToken';

const AuthContext = createContext({
  mode: 'guest',
  account: null,
  token: null,
  googleClientId: null,
  loading: true,
  signInWithGoogleCredential: async () => ({ ok: false }),
  updateDisplayName: async () => ({ ok: false }),
  signOut: () => {},
  refreshAccount: async () => {}
});

function readStoredToken() {
  if (typeof localStorage === 'undefined') return null;
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

function writeStoredToken(token) {
  if (typeof localStorage === 'undefined') return;
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStoredToken());
  const [account, setAccount] = useState(null);
  const [googleClientId, setGoogleClientId] = useState(
    () => (import.meta.env?.VITE_GOOGLE_CLIENT_ID || '').trim() || null
  );
  const [loading, setLoading] = useState(true);

  const refreshAccount = useCallback(async (overrideToken) => {
    const activeToken = overrideToken !== undefined ? overrideToken : readStoredToken();
    if (!activeToken) {
      setAccount(null);
      return null;
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.ok && data.account) {
        setAccount(data.account);
        return data.account;
      }
      writeStoredToken(null);
      setToken(null);
      setAccount(null);
      return null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cfgRes = await fetch('/api/auth/config');
        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          if (!cancelled && cfg?.googleClientId) {
            setGoogleClientId(cfg.googleClientId);
          }
        }
      } catch {
        // Ignore config fetch error
      }
      if (!cancelled) {
        await refreshAccount();
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshAccount]);

  const signInWithGoogleCredential = useCallback(async (credential) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || !data.token) {
        return { ok: false, error: data?.error || 'GOOGLE_AUTH_FAILED' };
      }
      writeStoredToken(data.token);
      setToken(data.token);
      setAccount(data.account);
      return { ok: true, account: data.account };
    } catch {
      return { ok: false, error: 'NETWORK_ERROR' };
    }
  }, []);

  const updateDisplayName = useCallback(
    async (displayName) => {
      const activeToken = token || readStoredToken();
      if (!activeToken) return { ok: false, error: 'UNAUTHORIZED' };
      try {
        const res = await fetch('/api/auth/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeToken}`
          },
          body: JSON.stringify({ displayName })
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          return { ok: false, error: data?.error || 'UPDATE_FAILED' };
        }
        setAccount(data.account);
        return { ok: true, account: data.account };
      } catch {
        return { ok: false, error: 'NETWORK_ERROR' };
      }
    },
    [token]
  );

  const signOut = useCallback(() => {
    writeStoredToken(null);
    setToken(null);
    setAccount(null);
    try {
      window.google?.accounts?.id?.disableAutoSelect?.();
    } catch {
      // Ignore GIS error
    }
  }, []);

  const value = {
    mode: account ? 'google' : 'guest',
    account,
    token,
    googleClientId,
    loading,
    signInWithGoogleCredential,
    updateDisplayName,
    signOut,
    refreshAccount
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
