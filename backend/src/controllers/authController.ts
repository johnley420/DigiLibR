import type { Request, RequestHandler, Response } from 'express';
import { authenticationAvailable } from '../config/auth.js';
import { getDatabasePool, withTransaction } from '../config/database.js';
import { beginAdminLogin, beginSuperAdminLogin, loginStudent } from '../services/authenticationService.js';
import { cancelChallenge, verifyChallenge } from '../services/challengeService.js';
import { logoutSession, publicUser } from '../services/sessionService.js';
import { clearChallengeCookie, clearSessionCookie, cookieNames, readCookie, setChallengeCookie, setCsrfCookie, setSessionCookies } from '../utils/authCookies.js';
import { digest, newCsrfToken, secureEqual, validCsrfToken } from '../utils/authCrypto.js';
import { AppError } from '../utils/AppError.js';
import type { AuthenticationContext, IssuedSession } from '../types/auth.js';

function context(request: Request): AuthenticationContext {
  return { ipAddress: request.ip?.slice(0, 45), userAgent: request.get('user-agent')?.slice(0, 512) };
}

function respondWithSession(response: Response, issued: IssuedSession): void {
  setSessionCookies(response, issued);
  response.json({ success: true, data: { user: issued.user, csrfToken: issued.csrfToken, expiresAt: issued.expiresAt, authenticationAvailable: true } });
}

export const requireAnonymous: RequestHandler = (request, _response, next) => {
  if (request.auth) throw new AppError(409, 'ALREADY_AUTHENTICATED', 'You are already signed in. Sign out before switching accounts.');
  next();
};

export const session: RequestHandler = async (request, response) => {
  if (!authenticationAvailable()) {
    response.json({ success: true, data: { user: null, csrfToken: null, expiresAt: null, authenticationAvailable: false } });
    return;
  }
  let csrfToken = readCookie(request, cookieNames.csrf);
  if (!validCsrfToken(csrfToken) || (request.auth && !secureEqual(request.auth.csrfTokenHash, digest(csrfToken)))) {
    csrfToken = newCsrfToken();
    if (request.auth) await getDatabasePool().query('UPDATE auth_sessions SET csrf_token_hash = ? WHERE id = ? AND revoked_at IS NULL', [digest(csrfToken), request.auth.sessionId]);
    setCsrfCookie(response, csrfToken);
  }
  response.json({ success: true, data: { user: request.auth ? publicUser(request.auth) : null,
    csrfToken, expiresAt: request.auth?.expiresAt ?? null, authenticationAvailable: true } });
};

export const studentLogin: RequestHandler = async (request, response) => {
  const input = response.locals.validatedBody as { fullName: string; lrn: string };
  respondWithSession(response, await loginStudent(input.fullName, input.lrn, context(request)));
};

export const adminLogin: RequestHandler = async (request, response) => {
  const input = response.locals.validatedBody as { email: string; password: string };
  const challenge = await beginAdminLogin(input.email, input.password, request.get('x-csrf-token')!, readCookie(request, cookieNames.challenge), context(request));
  setChallengeCookie(response, challenge.token);
  response.json({ success: true, data: { nextStep: challenge.nextStep, expiresAt: challenge.expiresAt } });
};

export const superAdminLogin: RequestHandler = async (request, response) => {
  const input = response.locals.validatedBody as { secretKey: string; secretPassword: string };
  const challenge = await beginSuperAdminLogin(input.secretKey, input.secretPassword, request.get('x-csrf-token')!, readCookie(request, cookieNames.challenge), context(request));
  setChallengeCookie(response, challenge.token);
  response.json({ success: true, data: { nextStep: challenge.nextStep, expiresAt: challenge.expiresAt } });
};

export const verifyAdmin: RequestHandler = async (request, response) => {
  const input = response.locals.validatedBody as { fullName: string };
  respondWithSession(response, await verifyChallenge('admin', readCookie(request, cookieNames.challenge), input.fullName, request.get('x-csrf-token')!, context(request)));
};

export const verifySuperAdmin: RequestHandler = async (request, response) => {
  const input = response.locals.validatedBody as { code: string };
  respondWithSession(response, await verifyChallenge('superadmin', readCookie(request, cookieNames.challenge), input.code, request.get('x-csrf-token')!, context(request)));
};

export const cancelVerification: RequestHandler = async (request, response) => {
  await withTransaction((connection) => cancelChallenge(readCookie(request, cookieNames.challenge), connection));
  clearChallengeCookie(response);
  response.json({ success: true, data: { cancelled: true } });
};

export const logout: RequestHandler = async (request, response) => {
  await logoutSession(request.auth, context(request));
  clearSessionCookie(response);
  clearChallengeCookie(response);
  const csrfToken = newCsrfToken();
  setCsrfCookie(response, csrfToken);
  response.json({ success: true, data: { user: null, csrfToken, expiresAt: null, authenticationAvailable: true } });
};

export const profile: RequestHandler = (request, response) => {
  response.json({ success: true, data: { user: publicUser(request.auth!) } });
};
