import type { UpsertResult } from 'mariadb';
import { getDatabasePool } from '../config/database.js';
import type { AdminRecord, AdminStatus, DatabaseExecutor } from '../types/database.js';

interface AdminRow extends Omit<AdminRecord, 'id'> { id: bigint; updatedAt: string }

export interface AdminManagementRecord extends AdminRecord { updatedAt: string }

function mapAdmin(row: AdminRow): AdminManagementRecord { return { ...row, id: String(row.id) }; }

function where(filters: { q: string; status?: AdminStatus }) {
  const clauses: string[] = [];
  const values: unknown[] = [];
  if (filters.status) { clauses.push('status = ?'); values.push(filters.status); }
  if (filters.q) { clauses.push('(full_name LIKE ? OR email LIKE ? OR contact_number LIKE ?)'); const term = `%${filters.q}%`; values.push(term, term, term); }
  return { sql: clauses.length ? clauses.join(' AND ') : '1 = 1', values };
}

export const superadminModel = {
  async listAdmins(filters: { q: string; status?: AdminStatus; page: number; pageSize: number }, executor: DatabaseExecutor = getDatabasePool()) {
    const condition = where(filters);
    const offset = (filters.page - 1) * filters.pageSize;
    const totalRows = await executor.query<{ total: bigint }[]>(`SELECT COUNT(*) AS total FROM admins WHERE ${condition.sql}`, condition.values);
    const rows = await executor.query<AdminRow[]>(`SELECT id, full_name AS fullName, email, contact_number AS contactNumber,
      profile_picture AS profilePicture, status, created_at AS createdAt, updated_at AS updatedAt FROM admins
      WHERE ${condition.sql} ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`, [...condition.values, filters.pageSize, offset]);
    const totalItems = Number(totalRows[0]?.total ?? 0);
    return { items: rows.map(mapAdmin), pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / filters.pageSize)) } };
  },

  async findAdminById(id: string, executor: DatabaseExecutor = getDatabasePool()) {
    const rows = await executor.query<AdminRow[]>(`SELECT id, full_name AS fullName, email, contact_number AS contactNumber,
      profile_picture AS profilePicture, status, created_at AS createdAt, updated_at AS updatedAt FROM admins WHERE id = ?`, [id]);
    return rows[0] ? mapAdmin(rows[0]) : null;
  },

  async createAdmin(input: { fullName: string; email: string; passwordHash: string; contactNumber?: string }, executor: DatabaseExecutor) {
    const result = await executor.query<UpsertResult>('INSERT INTO admins (full_name, email, password_hash, contact_number) VALUES (?, ?, ?, ?)', [input.fullName, input.email, input.passwordHash, input.contactNumber ?? null]);
    return String(result.insertId);
  },

  async updateAdmin(id: string, input: { fullName: string; email: string; contactNumber?: string }, executor: DatabaseExecutor) {
    await executor.query('UPDATE admins SET full_name = ?, email = ?, contact_number = ? WHERE id = ?', [input.fullName, input.email, input.contactNumber ?? null, id]);
  },

  async setAdminStatus(id: string, status: AdminStatus, executor: DatabaseExecutor) {
    await executor.query('UPDATE admins SET status = ?, terminated_at = ? WHERE id = ?', [status, status === 'TERMINATED' ? new Date() : null, id]);
  },
};
