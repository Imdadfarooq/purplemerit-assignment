import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, refreshSession, tokenStore } from '@/lib/api';
import type { SessionResponse, User } from '@/lib/types';

interface AuthState {
  status: 'loading' | 'authenticated' | 'anonymous';
  user: User | null;
  /** Stores a session returned by login/register/OTP endpoints. */
  acceptSession: (session: SessionResponse) => User;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthState['status']>('loading');

  // Restore the session from the httpOnly refresh cookie on first load.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ok = await refreshSession();
      if (!ok) return !cancelled && setStatus('anonymous');
      try {
        const { user } = await api<{ user: User }>('/auth/me');
        if (!cancelled) {
          setUser(user);
          setStatus('authenticated');
        }
      } catch {
        if (!cancelled) setStatus('anonymous');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // If a refresh fails later (expired session), drop to anonymous.
  useEffect(
    () =>
      tokenStore.subscribe((token) => {
        if (!token) {
          setUser(null);
          setStatus('anonymous');
        }
      }),
    [],
  );

  const acceptSession = useCallback((session: SessionResponse) => {
    tokenStore.set(session.accessToken);
    setUser(session.user);
    setStatus('authenticated');
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST', auth: false }).catch(() => undefined);
    tokenStore.set(null);
  }, []);

  const value = useMemo(() => ({ status, user, acceptSession, setUser, logout }), [status, user, acceptSession, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export const pathForUser = (user: User) =>
  user.nextStep === 'profile' ? '/onboarding/profile' : user.nextStep === 'website' ? '/onboarding/website' : '/dashboard';
