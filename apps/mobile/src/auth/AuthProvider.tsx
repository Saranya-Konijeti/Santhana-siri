import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import type { AuthPrincipalResponse } from '@santhana/validation';
import type { MessageKey } from '../i18n';
import { apiClient } from '../services/api';
import { errorMessageKey } from '../services/errors';

interface AuthContextValue {
  ready: boolean;
  principal: AuthPrincipalResponse | null;
  authError: MessageKey | null;
  login(username: string, password: string): Promise<void>;
  logout(): Promise<void>;
  retryRestore(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [principal, setPrincipal] = useState<AuthPrincipalResponse | null>(null);
  const [authError, setAuthError] = useState<MessageKey | null>(null);

  const restore = useCallback(async () => {
    setReady(false);
    setAuthError(null);
    try {
      setPrincipal(await apiClient.restoreSession());
    } catch (error) {
      setPrincipal(null);
      setAuthError(errorMessageKey(error, 'connectionFailed'));
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(restore);
  }, [restore]);

  const login = useCallback(async (username: string, password: string) => {
    setAuthError(null);
    await apiClient.login(username, password);
    setPrincipal(await apiClient.me());
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } catch (error) {
      setAuthError(errorMessageKey(error, 'logoutFailed'));
      throw error;
    } finally {
      setPrincipal(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      principal,
      authError,
      login,
      logout,
      retryRestore: restore,
    }),
    [authError, login, logout, principal, ready, restore],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
