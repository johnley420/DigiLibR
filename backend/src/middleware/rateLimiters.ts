import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

export const createApiLimiter = () => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_request, _response, next) => {
    next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Please try again shortly.'));
  },
});

export const createAuthenticationLimiter = () => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_request, _response, next) => {
    next(new AppError(429, 'LOGIN_RATE_LIMITED', 'Too many sign-in attempts. Please try again in 15 minutes.'));
  },
});
