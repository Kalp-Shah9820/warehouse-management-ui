import { createContext, useContext } from 'react';
import type { User } from '../api/types';

/** Where the session stands. "checking" and "unreachable" only occur with a stored token. */
export type AuthStatus = 'signedOut' | 'checking' | 'unreachable' | 'signedIn';

/** Why the last session on this page is over. */
export type EndReason = 'loggedOut' | 'expired' | null;

export interface Auth {
  status: AuthStatus;
  /** Set only while status is "signedIn". */
  user: User | null;
  endReason: EndReason;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Ask the API for the user again, after it could not be reached. */
  retry: () => void;
}

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider above it.');
  return auth;
}

/** The signed-in user. Only for components inside RequireAuth. */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('useUser needs RequireAuth above it.');
  return user;
}
