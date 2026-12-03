import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { signingSecret, superAdminConfigured } from '../config/auth.js';
import { withTransaction } from '../config/database.js';
import { adminModel } from '../models/adminModel.js';
import { studentModel } from '../models/studentModel.js';
import { findAuthenticationAccount, superAdminAccount } from '../models/authAccountModel.js';
import { AppError } from '../utils/AppError.js';
import { credentialFingerprint, secureEqual } from '../utils/authCrypto.js';
import { cancelChallenge, createChallenge } from './challengeService.js';
import { issueSession } from './sessionService.js';
import type { AuthenticationContext } from '../types/auth.js';

let dummyHash: Promise<string> | undefined;
const invalidCredentials = () => new AppError(401, 'INVALID_CREDENTIALS', 'The sign-in details are incorrect or this account is unavailable.');

export async function loginStudent(fullName: string, lrn: string, context: AuthenticationContext) {
  signingSecret();
  return withTransaction(async (connection) => {
    const student = await studentModel.findActiveByIdentity(fullName, lrn, connection);
    if (!student) throw invalidCredentials();
    const account = await findAuthenticationAccount('student', student.id, connection, true);
    // Recheck the submitted identity after locking, in case an edit raced the lookup.
    const stillMatches = await studentModel.findActiveByIdentity(fullName, lrn, connection);
    if (!account || stillMatches?.id !== student.id) throw invalidCredentials();
    return issueSession(account, context, connection);
  });
}

export async function beginAdminLogin(email: string, password: string, csrfToken: string, previousChallenge: string | undefined, context: AuthenticationContext) {
  signingSecret();
  const admin = await adminModel.findCredentialsByEmail(email);
  dummyHash ??= bcrypt.hash(randomBytes(32).toString('hex'), 12);
  const matches = await bcrypt.compare(password, admin?.passwordHash ?? await dummyHash);
  if (!admin || !matches || admin.status !== 'ACTIVE') throw invalidCredentials();
  return withTransaction(async (connection) => {
    await cancelChallenge(previousChallenge, connection);
    const account = await findAuthenticationAccount('admin', admin.id, connection, true);
    if (!account || !secureEqual(account.credentialFingerprint, credentialFingerprint('admin', admin.id, admin.passwordHash))) throw invalidCredentials();
    return createChallenge(account, csrfToken, context, connection);
  });
}

export async function beginSuperAdminLogin(secretKey: string, secretPassword: string, csrfToken: string, previousChallenge: string | undefined, context: AuthenticationContext) {
  superAdminConfigured();
  const keyMatches = secureEqual(secretKey, env.SUPER_ADMIN_SECRET_KEY!);
  const passwordMatches = secureEqual(secretPassword, env.SUPER_ADMIN_SECRET_PASSWORD!);
  if (!keyMatches || !passwordMatches) throw invalidCredentials();
  return withTransaction(async (connection) => {
    await cancelChallenge(previousChallenge, connection);
    return createChallenge(superAdminAccount(), csrfToken, context, connection);
  });
}
