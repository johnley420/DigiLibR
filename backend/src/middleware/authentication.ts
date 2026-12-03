import type { RequestHandler } from 'express';
import { authenticationAvailable } from '../config/auth.js';
import { resolveSession } from '../services/sessionService.js';
import { clearSessionCookie, cookieNames, readCookie } from '../utils/authCookies.js';
import { AppError } from '../utils/AppError.js';

export const authenticateSession: RequestHandler = async (request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  const token = readCookie(request, cookieNames.session);
  if (token && authenticationAvailable()) {
    try {
      const identity = token.length <= 4096 ? await resolveSession(token) : null;
      if (identity) request.auth = identity;
      else clearSessionCookie(response);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(503, 'AUTH_SERVICE_UNAVAILABLE', 'The sign-in service is temporarily unavailable. Please try again.');
    }
  } else if (token) clearSessionCookie(response);
  next();
};
