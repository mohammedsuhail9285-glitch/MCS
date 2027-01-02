import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { endpoints } from '@/services/endpoints';
import { tokenStore } from '@/services/api';
import type { DemoAccount, RuntimeConfig, User } from '@/types/api';

interface AuthValue {
  user: User | null;
  loading: boolean;
  config: RuntimeConfig | null;
  demoAccounts: DemoAccount[];
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => tokenStore.getUser());
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<RuntimeConfig | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    let active = true;
    endpoints.config().then((c) => {
      if (!active) return;
      setConfig(c);
      if (c.demo_enabled) {
        endpoints.demoAccounts().then((d) => { if (active) setDemoAccounts(d.accounts); }).catch(() => setDemoAccounts([]));
      }
    }).catch(() => setConfig(null)).finally(() => { if (active) setLoading(false); });
    if (tokenStore.getAccess()) {
      endpoints.me().then((u) => { if (active) { setUser(u); tokenStore.setUser(u); } })
        .catch(() => { if (active) { tokenStore.clear(); setUser(null); } });
    }
    const onUnauthorized = () => setUser(null);
    window.addEventListener('cc:unauthorized', onUnauthorized);
    return () => { active = false; window.removeEventListener('cc:unauthorized', onUnauthorized); };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await endpoints.login(email, password);
    tokenStore.save(tokens);
    setUser(tokens.user);
    return tokens.user;
  }, []);
  const register = useCallback(async (payload: Record<string, unknown>) => {
    const tokens = await endpoints.register(payload);
    tokenStore.save(tokens);
    setUser(tokens.user);
    return tokens.user;
  }, []);
  const logout = useCallback(async () => {
    const refresh = tokenStore.getRefresh();
    if (refresh) { try { await endpoints.logout(refresh); } catch { /* best effort revocation */ } }
    tokenStore.clear();
    setUser(null);
  }, []);
  const refreshUser = useCallback(async () => {
    if (!tokenStore.getAccess()) return;
    const u = await endpoints.me();
    setUser(u);
    tokenStore.setUser(u);
  }, []);

  const value = useMemo<AuthValue>(() => ({ user, loading, config, demoAccounts, login, register, logout, refreshUser, setUser }),
    [user, loading, config, demoAccounts, login, register, logout, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
