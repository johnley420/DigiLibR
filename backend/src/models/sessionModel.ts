import type { DatabaseExecutor } from '../types/database.js';
import type { AuthenticationContext, Role } from '../types/auth.js';

export interface SessionRow {
  id: string;
  role: Uppercase<Role>;
  studentId: bigint | null;
  adminId: bigint | null;
  csrfTokenHash: string;
  credentialFingerprint: string | null;
  expiresAt: string;
}

export const sessionModel = {
  async insert(input: AuthenticationContext & { id: string; role: Role; accountId: string; tokenHash: string; csrfTokenHash: string; credentialFingerprint: string; expiresAt: string }, executor: DatabaseExecutor): Promise<void> {
    await executor.query(`INSERT INTO auth_sessions (id, role, student_id, admin_id, token_hash, csrf_token_hash,
      credential_fingerprint, expires_at, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.id, input.role.toUpperCase(), input.role === 'student' ? input.accountId : null,
      input.role === 'admin' ? input.accountId : null, input.tokenHash, input.csrfTokenHash,
      input.credentialFingerprint, input.expiresAt, input.ipAddress ?? null, input.userAgent ?? null]);
  },

  async findActive(id: string, tokenHash: string, executor: DatabaseExecutor): Promise<SessionRow | null> {
    const rows = await executor.query<SessionRow[]>(`SELECT id, role, student_id AS studentId, admin_id AS adminId,
      csrf_token_hash AS csrfTokenHash, credential_fingerprint AS credentialFingerprint, expires_at AS expiresAt
      FROM auth_sessions WHERE id = ? AND token_hash = ? AND revoked_at IS NULL`, [id, tokenHash]);
    return rows[0] ?? null;
  },

  async revoke(id: string, executor: DatabaseExecutor): Promise<boolean> {
    const result = await executor.query<{ affectedRows: number }>('UPDATE auth_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE id = ? AND revoked_at IS NULL', [id]);
    return result.affectedRows === 1;
  },
};
