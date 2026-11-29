import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { apiClient } from '../api/client';
import type { AuthSession } from '../types/auth';

const storageKey = 'artgallery.session';

interface AuthContextValue {
  session: AuthSession | null;
  signIn: (session: AuthSession) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): AuthSession | null {
  const stored = sessionStorage.getItem(storageKey);
  if (!stored) return null;

  try {
    const session = JSON.parse(stored) as AuthSession;
    if (new Date(session.expiresAtUtc).getTime() <= Date.now()) {
      sessionStorage.removeItem(storageKey);
      return null;
    }
    return session;
  } catch {
    sessionStorage.removeItem(storageKey);
    return null;
  }
}

function applyAuthorization(session: AuthSession | null) {
  if (session) {
    apiClient.defaults.headers.common.Authorization = `${session.tokenType} ${session.accessToken}`;
    return;
  }
  delete apiClient.defaults.headers.common.Authorization;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => {
    const stored = readSession();
    applyAuthorization(stored);
    return stored;
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      signIn(nextSession) {
        sessionStorage.setItem(storageKey, JSON.stringify(nextSession));
        applyAuthorization(nextSession);
        setSession(nextSession);
      },
      signOut() {
        sessionStorage.removeItem(storageKey);
        applyAuthorization(null);
        setSession(null);
      },
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}
