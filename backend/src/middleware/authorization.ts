import type { RequestHandler } from 'express';
import type { Role } from '../types/auth.js';
import { AppError } from '../utils/AppError.js';

// req.auth is populated only by verified, database-backed session middleware.
export const requireAuthentication: RequestHandler = (request, _response, next) => {
  if (!request.auth) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.'));
    return;
  }
  next();
};

export function requireRole(...allowedRoles: Role[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.auth) {
      next(new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.'));
      return;
    }
    if (!allowedRoles.includes(request.auth.role)) {
      next(new AppError(403, 'FORBIDDEN', 'Your account does not have access to this resource.'));
      return;
    }
    next();
  };
}
