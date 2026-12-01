import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getStoredToken,
  ProblemDetailError,
  registerUnauthorizedHandler,
  setStoredToken,
} from '../../../shared/api/httpClient';
import { getCurrentUser, signOut as signOutApi } from '../api/authApi';
import type { AuthResult, UserProfile } from '../types/auth.types';

/**
 * Authentication session context contract.
 */
export interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  establishSession: (result: AuthResult) => void;
  logout: () => Promise<void>;
  clearSession: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provides session state backed by `sessionStorage` and `/api/v1/auth/me` hydration on reload.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setIsHydrating(false);
    queryClient.clear();
  }, [queryClient]);

  const establishSession = useCallback((result: AuthResult) => {
    setStoredToken(result.token);
    setToken(result.token);
    setUser(result.user);
    setIsHydrating(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOutApi();
    } catch {
      // Clear local session even if logout request fails (AC-022)
    } finally {
      clearSession();
    }
  }, [clearSession]);

  useEffect(() => {
    registerUnauthorizedHandler(clearSession);
    return () => registerUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setIsHydrating(false);
      return;
    }

    if (user) {
      setIsHydrating(false);
      return;
    }

    let cancelled = false;
    setIsHydrating(true);

    getCurrentUser()
      .then((profile) => {
        if (!cancelled) {
          setUser(profile);
          setIsHydrating(false);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (error instanceof ProblemDetailError && error.status === 401) {
            clearSession();
          } else {
            setIsHydrating(false);
          }
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession, user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token),
      isHydrating,
      establishSession,
      logout,
      clearSession,
    }),
    [user, token, isHydrating, establishSession, logout, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Accesses the current {@link AuthContextValue}. Must be used within {@link AuthProvider}.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
