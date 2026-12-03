export type Role = 'student' | 'admin' | 'superadmin';

export interface SessionUser {
  id: string;
  fullName: string;
  role: Role;
  profilePicture: string | null;
}

export interface SessionData {
  user: SessionUser | null;
  authenticationAvailable: boolean;
  csrfToken: string | null;
  expiresAt: string | null;
}

export interface ChallengeData { nextStep: 'fullName' | 'code'; expiresAt: string }
