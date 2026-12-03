import type { UpsertResult } from 'mariadb';
import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor, StudentRecord } from '../types/database.js';

interface StudentRow extends Omit<StudentRecord, 'id' | 'createdByAdminId' | 'createdBySuperadmin'> {
  id: bigint;
  createdByAdminId: bigint | null;
  createdBySuperadmin: number;
}

export interface CreateStudentInput {
  fullName: string;
  lrn: string;
  gradeLevel?: string;
  section?: string;
  academicYear?: string;
  profilePicture?: string;
  creator: { role: 'admin'; id: string } | { role: 'superadmin' };
}

const studentColumns = `id, full_name AS fullName, lrn, status, grade_level AS gradeLevel,
  section, academic_year AS academicYear, profile_picture AS profilePicture,
  created_by_admin_id AS createdByAdminId, created_by_superadmin AS createdBySuperadmin, created_at AS createdAt`;

function mapStudent(row: StudentRow | undefined): StudentRecord | null {
  return row ? { ...row, id: String(row.id), createdByAdminId: row.createdByAdminId === null ? null : String(row.createdByAdminId), createdBySuperadmin: Boolean(row.createdBySuperadmin) } : null;
}

export const studentModel = {
  async create(input: CreateStudentInput, executor: DatabaseExecutor = getDatabasePool()): Promise<string> {
    const result = await executor.query<UpsertResult>(`INSERT INTO students
      (full_name, lrn, grade_level, section, academic_year, profile_picture, created_by_admin_id, created_by_superadmin)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [input.fullName.trim(), input.lrn, input.gradeLevel ?? null,
      input.section ?? null, input.academicYear ?? null, input.profilePicture ?? null,
      input.creator.role === 'admin' ? input.creator.id : null, input.creator.role === 'superadmin']);
    return String(result.insertId);
  },

  async findById(id: string, executor: DatabaseExecutor = getDatabasePool()): Promise<StudentRecord | null> {
    const rows = await executor.query<StudentRow[]>(`SELECT ${studentColumns} FROM students WHERE id = ?`, [id]);
    return mapStudent(rows[0]);
  },

  async findActiveByIdentity(fullName: string, lrn: string, executor: DatabaseExecutor = getDatabasePool()): Promise<StudentRecord | null> {
    const rows = await executor.query<StudentRow[]>(`SELECT ${studentColumns} FROM students
      WHERE lrn = ? AND BINARY lrn = BINARY ?
      AND full_name_key = LOWER(TRIM(REGEXP_REPLACE(?, '[[:space:]]+', ' '))) COLLATE utf8mb4_bin
      AND status = 'ACTIVE' LIMIT 1`, [lrn, lrn, fullName]);
    return mapStudent(rows[0]);
  },
};
