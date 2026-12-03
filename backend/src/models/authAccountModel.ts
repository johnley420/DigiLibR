import type { DatabaseExecutor } from '../types/database.js';
import type { AuthenticationAccount, Role } from '../types/auth.js';
import { env } from '../config/env.js';
import { superAdminConfigured } from '../config/auth.js';
import { credentialFingerprint } from '../utils/authCrypto.js';

export function superAdminAccount(): AuthenticationAccount {
  superAdminConfigured();
  return { id: 'superadmin', role: 'superadmin', fullName: env.SUPER_ADMIN_DISPLAY_NAME, profilePicture: null,
    credentialFingerprint: credentialFingerprint('superadmin', env.SUPER_ADMIN_SECRET_KEY!, env.SUPER_ADMIN_SECRET_PASSWORD!, env.SUPER_ADMIN_6_DIGIT_CODE!) };
}

// Account rows are locked during session/challenge issuance to prevent an
// account-status or password change from racing the final authentication step.
export async function findAuthenticationAccount(role: Role, id: string, executor: DatabaseExecutor, lock = false): Promise<AuthenticationAccount | null> {
  if (role === 'superadmin') return id === 'superadmin' ? superAdminAccount() : null;
  const suffix = lock ? ' FOR UPDATE' : '';
  if (role === 'student') {
    const rows = await executor.query<{ fullName: string; nameKey: string; lrn: string; status: string; profilePicture: string | null }[]>(
      `SELECT full_name AS fullName, full_name_key AS nameKey, lrn, status, profile_picture AS profilePicture FROM students WHERE id = ?${suffix}`, [id]);
    const row = rows[0];
    return row?.status === 'ACTIVE' ? { id, role, fullName: row.fullName, profilePicture: row.profilePicture,
      credentialFingerprint: credentialFingerprint(role, id, row.nameKey, row.lrn) } : null;
  }
  const rows = await executor.query<{ fullName: string; passwordHash: string; status: string; profilePicture: string | null }[]>(
    `SELECT full_name AS fullName, password_hash AS passwordHash, status, profile_picture AS profilePicture FROM admins WHERE id = ?${suffix}`, [id]);
  const row = rows[0];
  return row?.status === 'ACTIVE' ? { id, role, fullName: row.fullName, profilePicture: row.profilePicture,
    credentialFingerprint: credentialFingerprint(role, id, row.passwordHash) } : null;
}

export async function matchesAdminName(id: string, fullName: string, executor: DatabaseExecutor): Promise<boolean> {
  const rows = await executor.query<{ id: bigint }[]>(`SELECT id FROM admins WHERE id = ?
    AND full_name_key = LOWER(TRIM(REGEXP_REPLACE(?, '[[:space:]]+', ' '))) COLLATE utf8mb4_bin`, [id, fullName]);
  return rows.length === 1;
}
