import { createContext } from 'react';
import type { SessionData, SessionUser } from '../types/auth';

export interface AuthContextValue {
  user: SessionUser | null;
  status: 'loading' | 'anonymous' | 'authenticated' | 'error';
  error: string | null;
  authenticationAvailable: boolean;
  expiresAt: string | null;
  refresh: () => Promise<void>;
  acceptSession: (session: SessionData) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
