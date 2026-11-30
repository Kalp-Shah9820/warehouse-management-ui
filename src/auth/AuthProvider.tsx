import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  api,
  clearToken,
  getToken,
  setSessionEndedHandler,
  setToken,
  TOKEN_KEY,
} from '../api/client';
import type { LoginResponse, User } from '../api/types';
import { AuthContext, type AuthStatus, type EndReason } from './AuthContext';

const ME = ['me'];
const LOGOUT_TIMEOUT_MS = 5000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // Only the token is stored in the browser. Who it belongs to is always asked from the API,
  // so editing localStorage cannot change the role.
  const [hasToken, setHasToken] = useState(() => getToken() !== null);
  const [endReason, setEndReason] = useState<EndReason>(null);
  const isLoggingOut = useRef(false);

  const me = useQuery({
    queryKey: ME,
    queryFn: ({ signal }) => api<User>('/api/auth/me/', { signal }),
    enabled: hasToken,
    // Asked again when the window gets focus, so a changed role shows up in the navigation.
    staleTime: 30_000,
  });

  const endSession = useCallback(
    (reason: EndReason) => {
      clearToken();
      // The next user must not see data loaded for this one.
      queryClient.clear();
      setHasToken(false);
      setEndReason(reason);
    },
    [queryClient],
  );

  // The API refused the token: it was deleted, or the user was deactivated.
  useEffect(() => {
    // If the token turns out to be invalid during a logout, it is still a logout.
    setSessionEndedHandler(() => endSession(isLoggingOut.current ? 'loggedOut' : 'expired'));
    return () => setSessionEndedHandler(() => {});
  }, [endSession]);

  // Another tab logged in or out. Start again with whatever is stored now.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      // key is null when everything was cleared.
      if (event.key === null || event.key === TOKEN_KEY) window.location.reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = async (username: string, password: string) => {
    const response = await api<LoginResponse>('/api/auth/login/', {
      method: 'POST',
      body: { username, password },
    });
    queryClient.setQueryData(ME, response.user);
    setToken(response.token);
    setEndReason(null);
    setHasToken(true);
  };

  const logout = async () => {
    const token = getToken();
    isLoggingOut.current = true;
    try {
      // Wait for it: if the user logged in again first, this would delete the new token.
      await api('/api/auth/logout/', {
        method: 'POST',
        signal: AbortSignal.timeout(LOGOUT_TIMEOUT_MS),
      });
    } catch {
      // Log out on this device even if the server cannot be reached.
    }
    isLoggingOut.current = false;
    // Not if the session is already over: someone may have logged in again meanwhile.
    if (getToken() === token) endSession('loggedOut');
  };

  const user = (hasToken && me.data) || null;
  let status: AuthStatus = 'checking';
  if (!hasToken) status = 'signedOut';
  else if (user) status = 'signedIn';
  else if (me.isError) status = 'unreachable';

  return (
    <AuthContext
      value={{ status, user, endReason, login, logout, retry: () => void me.refetch() }}
    >
      {children}
    </AuthContext>
  );
}
