import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => api.getToken());
  const [user, setUser] = useState(() => api.getStoredUser());
  // Only "loading" if there's a token to validate on mount.
  const [loading, setLoading] = useState(() => Boolean(api.getToken()));

  // On mount, if we have a stored token, validate it with /auth/me. If it's
  // stale the api client clears the session and 401-redirects; we mirror that
  // here by dropping the user/token from state.
  useEffect(() => {
    if (!api.getToken()) {
      setLoading(false);
      return;
    }
    let active = true;
    api
      .me()
      .then((u) => {
        if (active) {
          setUser(u);
          setToken(api.getToken());
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setToken(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const u = await api.login(email, password);
    setUser(u);
    setToken(api.getToken());
    return u;
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
