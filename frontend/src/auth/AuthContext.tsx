import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { configureApiClient } from '../api/client';
import { authApi } from '../api/endpoints';
import type { AuthResponse, User } from '../api/types';
import { clearSession, loadSession, saveSession } from './sessionStorage';

interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthResponse | null>(loadSession);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  // Configured during render so the very first requests already carry the token
  configureApiClient({ getToken: () => sessionRef.current?.token ?? null, onUnauthorized: logout });

  const start = useCallback((next: AuthResponse) => {
    saveSession(next);
    sessionRef.current = next;
    setSession(next);
    return next.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isAdmin: session?.user.role === 'ADMIN',
      login: async (email, password) => start(await authApi.login({ email, password })),
      register: async (name, email, password) =>
        start(await authApi.register({ name, email, password })),
      logout,
    }),
    [session, start, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
