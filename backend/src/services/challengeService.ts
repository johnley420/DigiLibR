import { randomBytes, randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { maxChallengeAttempts, noExpirationDate } from '../config/auth.js';
import { withTransaction } from '../config/database.js';
import { challengeModel } from '../models/challengeModel.js';
import { findAuthenticationAccount, matchesAdminName } from '../models/authAccountModel.js';
import { databaseDate, digest, secureEqual } from '../utils/authCrypto.js';
import { AppError } from '../utils/AppError.js';
import { issueSession } from './sessionService.js';
import type { AuthenticationAccount, AuthenticationContext, IssuedSession } from '../types/auth.js';
import type { DatabaseExecutor } from '../types/database.js';

function challengeId(token: string | undefined): string | null {
  return token && /^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(token) ? token.split('.')[0]! : null;
}

export async function cancelChallenge(token: string | undefined, executor: DatabaseExecutor): Promise<void> {
  const id = challengeId(token);
  if (!id || !token) return;
  const existing = await challengeModel.lockActive(id, digest(token), executor);
  if (existing) await challengeModel.consume(id, executor);
}

export async function createChallenge(account: AuthenticationAccount, csrfToken: string, context: AuthenticationContext, executor: DatabaseExecutor) {
  const id = randomUUID();
  const token = `${id}.${randomBytes(32).toString('hex')}`;
  const role = account.role as 'admin' | 'superadmin';
  await challengeModel.insert({ id, role, adminId: role === 'admin' ? account.id : null,
    challengeHash: digest(token), csrfTokenHash: digest(csrfToken), credentialFingerprint: account.credentialFingerprint,
    expiresAt: databaseDate(noExpirationDate), ...context }, executor);
  return { token, expiresAt: noExpirationDate.toISOString(), nextStep: role === 'admin' ? 'fullName' : 'code' };
}

export async function verifyChallenge(role: 'admin' | 'superadmin', token: string | undefined, answer: string, csrfToken: string, context: AuthenticationContext): Promise<IssuedSession> {
  const id = challengeId(token);
  if (!id || !token) throw new AppError(401, 'CHALLENGE_INVALID', 'Verification has expired. Please start sign-in again.');
  const result = await withTransaction(async (connection): Promise<{ session: IssuedSession } | { error: AppError }> => {
    const challenge = await challengeModel.lockActive(id, digest(token), connection);
    if (!challenge || challenge.role.toLowerCase() !== role || !challenge.csrfTokenHash || !secureEqual(challenge.csrfTokenHash, digest(csrfToken))) {
      return { error: new AppError(401, 'CHALLENGE_INVALID', 'Verification has expired or belongs to a different sign-in. Please start again.') };
    }
    if (challenge.attempts >= maxChallengeAttempts) {
      await challengeModel.consume(id, connection);
      return { error: new AppError(401, 'CHALLENGE_INVALID', 'Too many verification attempts. Please start sign-in again.') };
    }
    const account = await findAuthenticationAccount(role, role === 'admin' ? String(challenge.adminId) : 'superadmin', connection, true);
    if (!account || !challenge.credentialFingerprint || !secureEqual(account.credentialFingerprint, challenge.credentialFingerprint)) {
      await challengeModel.consume(id, connection);
      return { error: new AppError(401, 'CHALLENGE_INVALID', 'This sign-in can no longer be completed. Please start again.') };
    }
    const valid = role === 'admin' ? await matchesAdminName(account.id, answer, connection) : secureEqual(answer, env.SUPER_ADMIN_6_DIGIT_CODE!);
    if (!valid) {
      // Return the error from the transaction so the attempt counter commits.
      await challengeModel.recordFailure(id, maxChallengeAttempts, connection);
      const exhausted = challenge.attempts + 1 >= maxChallengeAttempts;
      return { error: new AppError(401, exhausted ? 'CHALLENGE_INVALID' : 'VERIFICATION_FAILED', exhausted
        ? 'Too many verification attempts. Please start sign-in again.'
        : role === 'admin' ? 'The full name does not match this account.' : 'The verification code is incorrect.') };
    }
    await challengeModel.consume(id, connection);
    return { session: await issueSession(account, context, connection) };
  });
  if ('error' in result) throw result.error;
  return result.session;
}
