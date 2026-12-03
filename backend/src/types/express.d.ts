import type { AuthenticatedIdentity } from './auth.js';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      auth?: AuthenticatedIdentity;
    }
  }
}

export {};
