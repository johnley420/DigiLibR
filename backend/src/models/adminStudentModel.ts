import type { UpsertResult } from 'mariadb';
import { getDatabasePool } from '../config/database.js';
import type { AccountStatus, DatabaseExecutor, JsonValue, ResearchType } from '../types/database.js';

export interface AdminStudentInput {
  fullName: string;
  lrn: string;
}

export interface AdminStudentRecord extends AdminStudentInput {
  id: string;
  status: AccountStatus;
  createdByAdminId: string | null;
  createdBySuperadmin: boolean;
  createdAt: string;
  updatedAt: string;
}

interface StudentRow extends Omit<AdminStudentRecord, 'id' | 'createdByAdminId' | 'createdBySuperadmin'> { id: bigint; createdByAdminId: bigint | null; createdBySuperadmin: number }

export interface StudentActivityLogRecord {
  id: string;
  studentId: string;
  studentName: string;
  action: string;
  researchId: string | null;
  researchTitle: string | null;
  researchType: ResearchType | null;
  metadata: JsonValue | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

interface StudentActivityLogRow extends Omit<StudentActivityLogRecord, 'id' | 'studentId' | 'researchId' | 'metadata'> { id: bigint; studentId: bigint; researchId: bigint | null; metadata: string | null }

function mapStudent(row: StudentRow): AdminStudentRecord {
  return { ...row, id: String(row.id), createdByAdminId: row.createdByAdminId === null ? null : String(row.createdByAdminId), createdBySuperadmin: Boolean(row.createdBySuperadmin) };
}

function studentWhere(filters: { q: string; status?: AccountStatus }) {
  const clauses: string[] = [];
  const values: unknown[] = [];
  if (filters.status) { clauses.push('status = ?'); values.push(filters.status); }
  if (filters.q) { clauses.push('(full_name LIKE ? OR lrn LIKE ?)'); const term = `%${filters.q}%`; values.push(term, term); }
  return { sql: clauses.length ? clauses.join(' AND ') : '1 = 1', values };
}

function logWhere(filters: { q: string; studentId?: string; action?: string; dateFrom?: string; dateTo?: string }) {
  const clauses: string[] = [];
  const values: unknown[] = [];
  if (filters.studentId) { clauses.push('student_id = ?'); values.push(filters.studentId); }
  if (filters.action) { clauses.push('action = ?'); values.push(filters.action); }
  if (filters.dateFrom) { clauses.push('created_at >= ?'); values.push(`${filters.dateFrom} 00:00:00.000`); }
  if (filters.dateTo) { clauses.push('created_at <= ?'); values.push(`${filters.dateTo} 23:59:59.999`); }
  if (filters.q) { clauses.push('(student_name LIKE ? OR action LIKE ? OR research_title LIKE ?)'); const term = `%${filters.q}%`; values.push(term, term, term); }
  return { sql: clauses.length ? clauses.join(' AND ') : '1 = 1', values };
}

function mapLog(row: StudentActivityLogRow): StudentActivityLogRecord {
  return { ...row, id: String(row.id), studentId: String(row.studentId), researchId: row.researchId === null ? null : String(row.researchId), metadata: row.metadata ? JSON.parse(row.metadata) as JsonValue : null };
}

export const adminStudentModel = {
  async list(filters: { q: string; status?: AccountStatus; page: number; pageSize: number }, executor: DatabaseExecutor = getDatabasePool()) {
    const condition = studentWhere(filters);
    const offset = (filters.page - 1) * filters.pageSize;
    const totalRows = await executor.query<{ total: bigint }[]>(`SELECT COUNT(*) AS total FROM students WHERE ${condition.sql}`, condition.values);
    const rows = await executor.query<StudentRow[]>(`SELECT id, full_name AS fullName, lrn, grade_level AS gradeLevel, section, academic_year AS academicYear,
      status, created_by_admin_id AS createdByAdminId, created_by_superadmin AS createdBySuperadmin, created_at AS createdAt, updated_at AS updatedAt
      FROM students WHERE ${condition.sql} ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`, [...condition.values, filters.pageSize, offset]);
    const totalItems = Number(totalRows[0]?.total ?? 0);
    return { items: rows.map(mapStudent), pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / filters.pageSize)) } };
  },

  async findById(id: string, executor: DatabaseExecutor = getDatabasePool()) {
    const rows = await executor.query<StudentRow[]>(`SELECT id, full_name AS fullName, lrn, grade_level AS gradeLevel, section, academic_year AS academicYear,
      status, created_by_admin_id AS createdByAdminId, created_by_superadmin AS createdBySuperadmin, created_at AS createdAt, updated_at AS updatedAt FROM students WHERE id = ?`, [id]);
    return rows[0] ? mapStudent(rows[0]) : null;
  },

  async create(input: AdminStudentInput & { createdByAdminId: string }, executor: DatabaseExecutor) {
    const result = await executor.query<UpsertResult>(`INSERT INTO students (full_name, lrn, grade_level, section, academic_year, created_by_admin_id, created_by_superadmin)
      VALUES (?, ?, NULL, NULL, NULL, ?, FALSE)`, [input.fullName, input.lrn, input.createdByAdminId]);
    return String(result.insertId);
  },

  async update(id: string, input: AdminStudentInput, executor: DatabaseExecutor) {
    await executor.query('UPDATE students SET full_name = ?, lrn = ?, grade_level = NULL, section = NULL, academic_year = NULL WHERE id = ?', [input.fullName, input.lrn, id]);
  },

  async setStatus(id: string, status: AccountStatus, executor: DatabaseExecutor) {
    await executor.query('UPDATE students SET status = ? WHERE id = ?', [status, id]);
  },

  async logs(filters: { q: string; studentId?: string; action?: string; dateFrom?: string; dateTo?: string; page: number; pageSize: number }, executor: DatabaseExecutor = getDatabasePool()) {
    const condition = logWhere(filters);
    const offset = (filters.page - 1) * filters.pageSize;
    const totalRows = await executor.query<{ total: bigint }[]>(`SELECT COUNT(*) AS total FROM student_activity_logs WHERE ${condition.sql}`, condition.values);
    const rows = await executor.query<StudentActivityLogRow[]>(`SELECT id, student_id AS studentId, student_name AS studentName, action, research_id AS researchId,
      research_title AS researchTitle, research_type AS researchType, metadata, ip_address AS ipAddress, user_agent AS userAgent, created_at AS createdAt
      FROM student_activity_logs WHERE ${condition.sql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`, [...condition.values, filters.pageSize, offset]);
    const totalItems = Number(totalRows[0]?.total ?? 0);
    return { items: rows.map(mapLog), pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / filters.pageSize)) } };
  },
};
