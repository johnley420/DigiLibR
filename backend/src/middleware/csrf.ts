import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { signingSecret } from '../config/auth.js';
import { cookieNames, readCookie } from '../utils/authCookies.js';
import { digest, secureEqual, validCsrfToken } from '../utils/authCrypto.js';
import { AppError } from '../utils/AppError.js';

export const requireCsrf: RequestHandler = (request, _response, next) => {
  signingSecret();
  const origin = request.get('origin');
  if ((origin && !env.FRONTEND_ORIGIN.includes(origin)) || (!origin && request.get('sec-fetch-site') === 'cross-site')) {
    throw new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed.');
  }
  const cookie = readCookie(request, cookieNames.csrf);
  const header = request.get('x-csrf-token');
  if (!validCsrfToken(cookie) || !header || !secureEqual(cookie, header)
      || (request.auth && !secureEqual(request.auth.csrfTokenHash, digest(header)))) {
    throw new AppError(403, 'CSRF_INVALID', 'Your security token has expired or changed. Refresh your session and try again.');
  }
  next();
};

export const protectSessionMutation: RequestHandler = (request, response, next) => {
  if (request.auth && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return requireCsrf(request, response, next);
  next();
};
