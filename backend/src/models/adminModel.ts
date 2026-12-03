import type { UpsertResult } from 'mariadb';
import { getDatabasePool } from '../config/database.js';
import type { AdminRecord, DatabaseExecutor } from '../types/database.js';

interface AdminRow extends Omit<AdminRecord, 'id'> { id: bigint }
interface CredentialsRow extends AdminRow { passwordHash: string }

export interface CreateAdminInput {
  fullName: string;
  email: string;
  passwordHash: string;
  contactNumber?: string;
  profilePicture?: string;
}

const adminColumns = `id, full_name AS fullName, email, contact_number AS contactNumber,
  profile_picture AS profilePicture, status, created_at AS createdAt`;

export const adminModel = {
  async create(input: CreateAdminInput, executor: DatabaseExecutor = getDatabasePool()): Promise<string> {
    const result = await executor.query<UpsertResult>(`INSERT INTO admins
      (full_name, email, password_hash, contact_number, profile_picture) VALUES (?, ?, ?, ?, ?)`,
    [input.fullName.trim(), input.email.trim().toLowerCase(), input.passwordHash, input.contactNumber ?? null, input.profilePicture ?? null]);
    return String(result.insertId);
  },

  async findById(id: string, executor: DatabaseExecutor = getDatabasePool()): Promise<AdminRecord | null> {
    const rows = await executor.query<AdminRow[]>(`SELECT ${adminColumns} FROM admins WHERE id = ?`, [id]);
    return rows[0] ? { ...rows[0], id: String(rows[0].id) } : null;
  },

  // Authentication-only method. Never use this row as an HTTP response.
  async findCredentialsByEmail(email: string, executor: DatabaseExecutor = getDatabasePool()): Promise<(AdminRecord & { passwordHash: string }) | null> {
    const rows = await executor.query<CredentialsRow[]>(`SELECT ${adminColumns}, password_hash AS passwordHash FROM admins WHERE email = ? LIMIT 1`, [email.trim().toLowerCase()]);
    return rows[0] ? { ...rows[0], id: String(rows[0].id) } : null;
  },
};
