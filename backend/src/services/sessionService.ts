import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { getDatabasePool, withTransaction } from '../config/database.js';
import { jwtAudience, jwtIssuer, noExpirationDate, signingSecret } from '../config/auth.js';
import { findAuthenticationAccount } from '../models/authAccountModel.js';
import { sessionModel } from '../models/sessionModel.js';
import { databaseDate, digest, newCsrfToken, secureEqual, utcIso } from '../utils/authCrypto.js';
import { recordSessionActivity } from './authAuditService.js';
import type { AuthenticatedIdentity, AuthenticationAccount, AuthenticationContext, IssuedSession, Role, SessionUser } from '../types/auth.js';
import type { DatabaseExecutor } from '../types/database.js';

export function publicUser(identity: SessionUser): SessionUser {
  return { id: identity.id, role: identity.role, fullName: identity.fullName, profilePicture: identity.profilePicture };
}

export async function issueSession(account: AuthenticationAccount, context: AuthenticationContext, executor: DatabaseExecutor): Promise<IssuedSession> {
  const id = randomUUID();
  const token = jwt.sign({ role: account.role }, signingSecret(), {
    algorithm: 'HS256', issuer: jwtIssuer, audience: jwtAudience, subject: `${account.role}:${account.id}`, jwtid: id,
  });
  const csrfToken = newCsrfToken();
  await sessionModel.insert({ id, role: account.role, accountId: account.id, tokenHash: digest(token), csrfTokenHash: digest(csrfToken),
    credentialFingerprint: account.credentialFingerprint, expiresAt: databaseDate(noExpirationDate), ...context }, executor);
  await recordSessionActivity(account, 'LOGIN', id, context, executor);
  return { token, csrfToken, expiresAt: noExpirationDate.toISOString(), user: publicUser(account) };
}

export async function resolveSession(token: string): Promise<AuthenticatedIdentity | null> {
  let claims: jwt.JwtPayload;
  try {
    const verified = jwt.verify(token, signingSecret(), { algorithms: ['HS256'], issuer: jwtIssuer, audience: jwtAudience });
    if (typeof verified === 'string') return null;
    claims = verified;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
  if (typeof claims.jti !== 'string' || !/^[a-f0-9-]{36}$/.test(claims.jti) || !['student', 'admin', 'superadmin'].includes(claims.role as string)) return null;
  const pool = getDatabasePool();
  const row = await sessionModel.findActive(claims.jti, digest(token), pool);
  if (!row || row.role.toLowerCase() !== claims.role) return null;
  const role = row.role.toLowerCase() as Role;
  const accountId = role === 'superadmin' ? 'superadmin' : String(role === 'student' ? row.studentId : row.adminId);
  const account = await findAuthenticationAccount(role, accountId, pool);
  if (!account || !row.credentialFingerprint || !secureEqual(account.credentialFingerprint, row.credentialFingerprint) || claims.sub !== `${role}:${accountId}`) {
    await sessionModel.revoke(row.id, pool);
    return null;
  }
  return { ...publicUser(account), sessionId: row.id, csrfTokenHash: row.csrfTokenHash, expiresAt: utcIso(row.expiresAt) };
}

export async function logoutSession(identity: AuthenticatedIdentity | undefined, context: AuthenticationContext): Promise<void> {
  if (!identity) return;
  await withTransaction(async (connection) => {
    if (await sessionModel.revoke(identity.sessionId, connection)) {
      await recordSessionActivity(identity, 'LOGOUT', identity.sessionId, context, connection);
    }
  });
}
