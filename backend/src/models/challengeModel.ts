import type { DatabaseExecutor } from '../types/database.js';
import type { AuthenticationContext } from '../types/auth.js';

export interface ChallengeRow {
  id: string;
  role: 'ADMIN' | 'SUPERADMIN';
  adminId: bigint | null;
  csrfTokenHash: string | null;
  credentialFingerprint: string | null;
  attempts: number;
}

export const challengeModel = {
  async insert(input: AuthenticationContext & { id: string; role: 'admin' | 'superadmin'; adminId: string | null; challengeHash: string; csrfTokenHash: string; credentialFingerprint: string; expiresAt: string }, executor: DatabaseExecutor): Promise<void> {
    await executor.query(`INSERT INTO auth_challenges (id, role, admin_id, challenge_hash, csrf_token_hash,
      credential_fingerprint, expires_at, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.id, input.role.toUpperCase(), input.adminId, input.challengeHash, input.csrfTokenHash, input.credentialFingerprint,
      input.expiresAt, input.ipAddress ?? null, input.userAgent ?? null]);
  },

  async lockActive(id: string, hash: string, executor: DatabaseExecutor): Promise<ChallengeRow | null> {
    const rows = await executor.query<ChallengeRow[]>(`SELECT id, role, admin_id AS adminId, csrf_token_hash AS csrfTokenHash,
      credential_fingerprint AS credentialFingerprint, attempts FROM auth_challenges WHERE id = ? AND challenge_hash = ?
      AND consumed_at IS NULL FOR UPDATE`, [id, hash]);
    return rows[0] ?? null;
  },

  async consume(id: string, executor: DatabaseExecutor): Promise<void> {
    await executor.query('UPDATE auth_challenges SET consumed_at = COALESCE(consumed_at, UTC_TIMESTAMP(3)) WHERE id = ?', [id]);
  },

  async recordFailure(id: string, limit: number, executor: DatabaseExecutor): Promise<void> {
    await executor.query(`UPDATE auth_challenges SET consumed_at = CASE WHEN attempts + 1 >= ? THEN UTC_TIMESTAMP(3) ELSE consumed_at END,
      attempts = attempts + 1 WHERE id = ?`, [limit, id]);
  },
};
