import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../api/client';
import type { AuthUser, TopbarTelemetry } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  topbar: TopbarTelemetry | null;
  demoAccounts: any[];
  login: (email: string, password: string) => Promise<void>;
  switchPersona: (userId: string) => Promise<void>;
  logout: () => void;
  can: (permission: string) => boolean;
  refreshTopbar: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [topbar, setTopbar] = useState<TopbarTelemetry | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<any[]>([]);

  const refreshTopbar = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const data = await apiFetch<TopbarTelemetry>('/dashboard/topbar');
      setTopbar(data);
    } catch {
      // ignore transient poll failure
    }
  }, []);

  const loadAccounts = useCallback(async () => {
    try {
      const res = await apiFetch<{ accounts: any[] }>('/auth/demo-accounts');
      setDemoAccounts(res.accounts || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAccounts();
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch<{ user: AuthUser }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        refreshTopbar();
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [loadAccounts, refreshTopbar]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setTopbar(null);
    };
    window.addEventListener('soc-auth-expired', onExpired);
    return () => window.removeEventListener('soc-auth-expired', onExpired);
  }, []);

  useEffect(() => {
    if (!user) return;
    refreshTopbar();
    const id = setInterval(refreshTopbar, 12000);
    return () => clearInterval(id);
  }, [user, refreshTopbar]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await refreshTopbar();
  };

  const switchPersona = async (userId: string) => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/switch-persona', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await refreshTopbar();
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setTopbar(null);
  };

  const can = (permission: string): boolean => {
    if (!user) return false;
    if (user.roleCode === 'ADMINISTRATOR' || user.permissions.includes('*')) return true;
    return user.permissions.includes(permission);
  };

  return (
    <AuthContext.Provider value={{ user, loading, topbar, demoAccounts, login, switchPersona, logout, can, refreshTopbar }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
