import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { setAuthToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isInitialized, setIsInitialized] = useState(true);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!user && !!token;

  const checkInit = useCallback(async () => {
    try {
      const res = await api.get('/auth/check-init');
      setIsInitialized(res.data.initialized);
    } catch {
      setIsInitialized(false);
    }
  }, []);

  const login = useCallback(async (level, username, password) => {
    const res = await api.post('/auth/login', { level, username, password });
    const { token: newToken, user: userData } = res.data;
    
    // Set in-memory token for API calls and state
    setAuthToken(newToken);
    setToken(newToken);
    setUser(userData);
    return res.data;
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        // Only verify database initialization state on boot
        await checkInit();
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, [checkInit]);

  const value = {
    user,
    token,
    isAuthenticated,
    isInitialized,
    loading,
    login,
    logout,
    checkInit,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
