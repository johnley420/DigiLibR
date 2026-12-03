import { env } from './env.js';
import { AppError } from '../utils/AppError.js';

export const noExpirationDate = new Date('9999-12-31T23:59:59.000Z');
export const noExpirationEpochSeconds = 9_999_999_999;
export const maxChallengeAttempts = 5;
export const jwtIssuer = 'digilibr-api';
export const jwtAudience = 'digilibr-web';

export function authenticationAvailable(): boolean {
  return Boolean(env.JWT_SECRET && env.JWT_SECRET.length >= 32);
}

export function signingSecret(): string {
  if (!authenticationAvailable()) throw new AppError(503, 'AUTH_CONFIGURATION_REQUIRED', 'Authentication is not configured. Ask your system administrator to complete server setup.');
  return env.JWT_SECRET!;
}

export function superAdminConfigured(): void {
  signingSecret();
  if (!env.SUPER_ADMIN_SECRET_KEY || !env.SUPER_ADMIN_SECRET_PASSWORD || !env.SUPER_ADMIN_6_DIGIT_CODE) {
    throw new AppError(503, 'AUTH_CONFIGURATION_REQUIRED', 'Super Admin authentication is not configured on the server.');
  }
}
