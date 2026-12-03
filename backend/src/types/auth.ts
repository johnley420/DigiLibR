export type Role = 'student' | 'admin' | 'superadmin';

export interface AuthenticatedIdentity {
  id: string;
  role: Role;
  fullName: string;
  sessionId: string;
  profilePicture: string | null;
  csrfTokenHash: string;
  expiresAt: string;
}

export interface SessionUser {
  id: string;
  role: Role;
  fullName: string;
  profilePicture: string | null;
}

export interface AuthenticationAccount extends SessionUser {
  credentialFingerprint: string;
}

export interface AuthenticationContext {
  ipAddress?: string;
  userAgent?: string;
}

export interface IssuedSession {
  token: string;
  csrfToken: string;
  expiresAt: string;
  user: SessionUser;
}
