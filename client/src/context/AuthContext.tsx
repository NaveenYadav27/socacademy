import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, setStoredToken } from '../api/client';
import type { AuthUser, TopbarTelemetry } from '../types';

export interface OidcConfigState {
  oidcEnabled: boolean;
  legacyAuthEnabled: boolean;
  issuerUrl: string | null;
  loginUrl: string;
  logoutUrl: string;
}

export interface EntitlementSummary {
  authSource: 'legacy' | 'oidc';
  authorized: boolean;
  reason?: string;
  activeCourses: string[];
  hasSocAccess: boolean;
  hasGrcAccess: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  topbar: TopbarTelemetry | null;
  demoAccounts: any[];
  oidcConfig: OidcConfigState;
  entitlements: EntitlementSummary | null;
  login: (email: string, password: string) => Promise<void>;
  switchPersona: (userId: string) => Promise<void>;
  logout: () => void;
  can: (permission: string) => boolean;
  refreshTopbar: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEFAULT_OIDC_CONFIG: OidcConfigState = {
  oidcEnabled: false,
  legacyAuthEnabled: true,
  issuerUrl: null,
  loginUrl: '/api/auth/oidc/login',
  logoutUrl: '/api/auth/oidc/logout',
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [topbar, setTopbar] = useState<TopbarTelemetry | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<any[]>([]);
  const [oidcConfig, setOidcConfig] = useState<OidcConfigState>(DEFAULT_OIDC_CONFIG);
  const [entitlements, setEntitlements] = useState<EntitlementSummary | null>(null);

  const refreshTopbar = useCallback(async () => {
    try {
      const data = await apiFetch<TopbarTelemetry>('/dashboard/topbar');
      setTopbar(data);
    } catch {
      // ignore transient poll failure or GRC-only user without SOC dashboard entitlement
    }
  }, []);

  const loadEntitlements = useCallback(async () => {
    try {
      const ent = await apiFetch<EntitlementSummary>('/auth/oidc/entitlements');
      setEntitlements(ent);
    } catch {
      setEntitlements(null);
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
    apiFetch<OidcConfigState>('/auth/oidc/config')
      .then((cfg) => setOidcConfig(cfg))
      .catch(() => {});

    loadAccounts();

    // Always verify /auth/me (supports both host-only HttpOnly OIDC cookie and legacy JWT)
    apiFetch<{ user: AuthUser }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        void loadEntitlements();
        void refreshTopbar();
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
        setEntitlements(null);
      })
      .finally(() => setLoading(false));
  }, [loadAccounts, loadEntitlements, refreshTopbar]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setTopbar(null);
      setEntitlements(null);
    };
    window.addEventListener('soc-auth-expired', onExpired);
    return () => window.removeEventListener('soc-auth-expired', onExpired);
  }, []);

  useEffect(() => {
    if (!user) return;
    void refreshTopbar();
    const id = setInterval(() => void refreshTopbar(), 12000);
    return () => clearInterval(id);
  }, [user, refreshTopbar]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await loadEntitlements();
    await refreshTopbar();
  };

  const switchPersona = async (userId: string) => {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/auth/switch-persona', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await loadEntitlements();
    await refreshTopbar();
  };

  const logout = () => {
    const wasOidc = user?.authSource === 'oidc';
    setStoredToken(null);
    setUser(null);
    setTopbar(null);
    setEntitlements(null);
    if (wasOidc) {
      window.location.assign('/api/auth/oidc/logout');
    }
  };

  const can = (permission: string): boolean => {
    if (!user) return false;
    if (user.roleCode === 'ADMINISTRATOR' || user.permissions.includes('*')) return true;
    return user.permissions.includes(permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        topbar,
        demoAccounts,
        oidcConfig,
        entitlements,
        login,
        switchPersona,
        logout,
        can,
        refreshTopbar,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
