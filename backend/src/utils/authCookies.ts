import type { CookieOptions, Request, Response } from 'express';
import { env } from '../config/env.js';
import { noExpirationDate } from '../config/auth.js';
import type { IssuedSession } from '../types/auth.js';

export const cookieNames = { session: env.SESSION_COOKIE_NAME, csrf: `${env.SESSION_COOKIE_NAME}_csrf`, challenge: `${env.SESSION_COOKIE_NAME}_challenge` };
const options: CookieOptions = { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/api' };

export function readCookie(request: Request, name: string): string | undefined {
  const value: unknown = request.cookies?.[name];
  return typeof value === 'string' ? value : undefined;
}

export function setCsrfCookie(response: Response, token: string): void {
  response.cookie(cookieNames.csrf, token, { ...options, expires: noExpirationDate });
}

export function setSessionCookies(response: Response, session: IssuedSession): void {
  response.cookie(cookieNames.session, session.token, { ...options, expires: noExpirationDate });
  setCsrfCookie(response, session.csrfToken);
  clearChallengeCookie(response);
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(cookieNames.session, options);
}

export function setChallengeCookie(response: Response, value: string): void {
  response.cookie(cookieNames.challenge, value, { ...options, path: '/api/auth', expires: noExpirationDate });
}

export function clearChallengeCookie(response: Response): void {
  response.clearCookie(cookieNames.challenge, { ...options, path: '/api/auth' });
}
