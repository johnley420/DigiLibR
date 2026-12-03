import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor, JsonValue } from '../types/database.js';

export interface AdminAuditLogFilters {
  q: string;
  actorRole?: 'ADMIN' | 'SUPERADMIN';
  adminId?: string;
  action?: string;
  targetType?: string;
  dateFrom?: string;
  dateTo?: string;
  page: number;
  pageSize: number;
}

export interface AdminAuditLogRecord {
  id: string;
  adminId: string | null;
  actorRole: 'ADMIN' | 'SUPERADMIN';
  adminName: string;
  action: string;
  targetType: string;
  targetId: string | null;
  targetLabel: string | null;
  description: string;
  metadata: JsonValue | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

interface AdminAuditLogRow extends Omit<AdminAuditLogRecord, 'id' | 'adminId' | 'metadata'> { id: bigint; adminId: bigint | null; metadata: string | null }

function where(filters: AdminAuditLogFilters) {
  const clauses: string[] = [];
  const values: unknown[] = [];
  if (filters.actorRole) { clauses.push('actor_role = ?'); values.push(filters.actorRole); }
  if (filters.adminId) { clauses.push('admin_id = ?'); values.push(filters.adminId); }
  if (filters.action) { clauses.push('action = ?'); values.push(filters.action); }
  if (filters.targetType) { clauses.push('target_type = ?'); values.push(filters.targetType); }
  if (filters.dateFrom) { clauses.push('created_at >= ?'); values.push(`${filters.dateFrom} 00:00:00.000`); }
  if (filters.dateTo) { clauses.push('created_at <= ?'); values.push(`${filters.dateTo} 23:59:59.999`); }
  if (filters.q) { clauses.push('(admin_name LIKE ? OR action LIKE ? OR target_label LIKE ? OR description LIKE ?)'); const term = `%${filters.q}%`; values.push(term, term, term, term); }
  return { sql: clauses.length ? clauses.join(' AND ') : '1 = 1', values };
}

function map(row: AdminAuditLogRow): AdminAuditLogRecord {
  return { ...row, id: String(row.id), adminId: row.adminId === null ? null : String(row.adminId), metadata: row.metadata ? JSON.parse(row.metadata) as JsonValue : null };
}

export const adminAuditModel = {
  async list(filters: AdminAuditLogFilters, executor: DatabaseExecutor = getDatabasePool()) {
    const condition = where(filters);
    const offset = (filters.page - 1) * filters.pageSize;
    const totalRows = await executor.query<{ total: bigint }[]>(`SELECT COUNT(*) AS total FROM admin_activity_logs WHERE ${condition.sql}`, condition.values);
    const rows = await executor.query<AdminAuditLogRow[]>(`SELECT id, admin_id AS adminId, actor_role AS actorRole, admin_name AS adminName,
      action, target_type AS targetType, target_id AS targetId, target_label AS targetLabel, description, metadata,
      ip_address AS ipAddress, user_agent AS userAgent, created_at AS createdAt
      FROM admin_activity_logs WHERE ${condition.sql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`, [...condition.values, filters.pageSize, offset]);
    const totalItems = Number(totalRows[0]?.total ?? 0);
    return { items: rows.map(map), pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / filters.pageSize)) } };
  },
};
