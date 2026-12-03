import { useCallback, useEffect, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { toast } from 'sonner';
import { AuthContext } from './authContext';
import type { AuthContextValue } from './authContext';
import { authService } from '../services/authService';
import { getApiErrorMessage, setCsrfToken } from '../services/api';
import type { SessionData, SessionUser } from '../types/auth';

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<AuthContextValue['status']>('loading');
  const [error, setError] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [authenticationAvailable, setAvailable] = useState(false);
  const inFlight = useRef<AbortController | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);

  const applySession = useCallback((session: SessionData) => {
    setCsrfToken(session.csrfToken);
    setUser(session.user);
    setExpiresAt(session.expiresAt);
    setAvailable(session.authenticationAvailable);
    setStatus(session.user ? 'authenticated' : 'anonymous');
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    try {
      const session = await authService.getSession(controller.signal);
      if (!controller.signal.aborted) applySession(session);
    } catch (failure) {
      if (controller.signal.aborted) return;
      setUser(null);
      setCsrfToken(null);
      setStatus('error');
      setError(getApiErrorMessage(failure));
    }
  }, [applySession]);

  const acceptSession = useCallback((session: SessionData) => {
    inFlight.current?.abort();
    applySession(session);
    channel.current?.postMessage('session-changed');
  }, [applySession]);

  const logout = useCallback(async () => {
    const session = await authService.logout();
    acceptSession(session);
  }, [acceptSession]);

  useEffect(() => {
    void refresh();
    const expire = () => {
      inFlight.current?.abort();
      setUser(null); setExpiresAt(null); setStatus('anonymous'); setCsrfToken(null);
      toast.info('Your session has ended. Please sign in again.', { id: 'session-ended' });
      void refresh();
    };
    const visible = () => { if (document.visibilityState === 'visible') void refresh(); };
    window.addEventListener('session-expired', expire);
    document.addEventListener('visibilitychange', visible);
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('digilibr-auth');
      channel.current.onmessage = () => { void refresh(); };
    }
    return () => {
      inFlight.current?.abort();
      channel.current?.close(); channel.current = null;
      window.removeEventListener('session-expired', expire);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [refresh]);

  useEffect(() => {
    if (!user) return;
    const heartbeat = window.setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 60_000);
    return () => window.clearInterval(heartbeat);
  }, [user, refresh]);

  return <AuthContext.Provider value={{ user, status, error, authenticationAvailable, expiresAt, refresh, acceptSession, logout }}>{children}</AuthContext.Provider>;
}
