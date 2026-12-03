import type { PoolConnection, UpsertResult } from 'mariadb';
import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor, ResearchStatus, ResearchType } from '../types/database.js';

export interface AdminResearchInput {
  title: string;
  researchType: ResearchType;
  adviser?: string;
  gradeLevel: string;
  academicYear?: string;
  datePublished: string;
  pageCount?: number;
  members: string[];
}

export interface AdminResearchFileInput {
  pdfPath: string;
  originalFilename: string;
  pdfSizeBytes: number;
}

export interface AdminResearchRecord extends AdminResearchInput, AdminResearchFileInput {
  id: string;
  status: ResearchStatus;
  uploadedByAdminId: string;
  uploadedByAdminName: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  viewCount: number;
  downloadCount: number;
}

interface AdminResearchRow extends Omit<AdminResearchRecord, 'id' | 'uploadedByAdminId' | 'members' | 'pdfSizeBytes' | 'viewCount' | 'downloadCount'> {
  id: bigint;
  uploadedByAdminId: bigint;
  members: string | null;
  pdfSizeBytes: bigint;
  viewCount: bigint;
  downloadCount: bigint;
}

function map(row: AdminResearchRow): AdminResearchRecord {
  return { ...row, id: String(row.id), uploadedByAdminId: String(row.uploadedByAdminId), members: row.members ? row.members.split('\u001f') : [], pdfSizeBytes: Number(row.pdfSizeBytes), viewCount: Number(row.viewCount), downloadCount: Number(row.downloadCount) };
}

function where(filters: { status: ResearchStatus; q: string; researchType?: ResearchType }) {
  const clauses = ['r.status = ?'];
  const values: unknown[] = [filters.status];
  if (filters.researchType) { clauses.push('r.research_type = ?'); values.push(filters.researchType); }
  if (filters.q) {
    clauses.push(`(r.title LIKE ? OR EXISTS (SELECT 1 FROM research_members rm_search WHERE rm_search.research_id = r.id AND rm_search.member_name LIKE ?))`);
    const term = `%${filters.q}%`;
    values.push(term, term);
  }
  return { sql: clauses.join(' AND '), values };
}

async function replaceMembers(researchId: string, members: string[], connection: PoolConnection) {
  await connection.query('DELETE FROM research_members WHERE research_id = ?', [researchId]);
  for (const [index, name] of members.entries()) {
    await connection.query('INSERT INTO research_members (research_id, member_name, display_order) VALUES (?, ?, ?)', [researchId, name.trim(), index]);
  }
}

export const adminResearchModel = {
  async list(filters: { status: ResearchStatus; q: string; researchType?: ResearchType; page: number; pageSize: number }, executor: DatabaseExecutor = getDatabasePool()) {
    const condition = where(filters);
    const offset = (filters.page - 1) * filters.pageSize;
    const totalRows = await executor.query<{ total: bigint }[]>(`SELECT COUNT(*) AS total FROM research r WHERE ${condition.sql}`, condition.values);
    const rows = await executor.query<AdminResearchRow[]>(`SELECT r.id, r.title, r.research_type AS researchType, r.abstract, r.keywords, r.adviser,
      r.grade_level AS gradeLevel, r.section, r.academic_year AS academicYear, r.date_published AS datePublished, r.page_count AS pageCount,
      r.pdf_path AS pdfPath, r.original_filename AS originalFilename, r.pdf_size_bytes AS pdfSizeBytes, r.uploaded_by_admin_id AS uploadedByAdminId,
      a.full_name AS uploadedByAdminName, r.status, r.created_at AS createdAt, r.updated_at AS updatedAt, r.archived_at AS archivedAt,
      COALESCE(GROUP_CONCAT(rm.member_name ORDER BY rm.display_order SEPARATOR '\u001f'), '') AS members,
      (SELECT COUNT(*) FROM research_views rv WHERE rv.research_id = r.id) AS viewCount,
      (SELECT COUNT(*) FROM research_downloads rd WHERE rd.research_id = r.id) AS downloadCount
      FROM research r JOIN admins a ON a.id = r.uploaded_by_admin_id LEFT JOIN research_members rm ON rm.research_id = r.id
      WHERE ${condition.sql} GROUP BY r.id ORDER BY r.updated_at DESC, r.id DESC LIMIT ? OFFSET ?`, [...condition.values, filters.pageSize, offset]);
    const totalItems = Number(totalRows[0]?.total ?? 0);
    return { items: rows.map(map), pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / filters.pageSize)) } };
  },

  async findById(id: string, executor: DatabaseExecutor = getDatabasePool()) {
    const rows = await executor.query<AdminResearchRow[]>(`SELECT r.id, r.title, r.research_type AS researchType, r.abstract, r.keywords, r.adviser,
      r.grade_level AS gradeLevel, r.section, r.academic_year AS academicYear, r.date_published AS datePublished, r.page_count AS pageCount,
      r.pdf_path AS pdfPath, r.original_filename AS originalFilename, r.pdf_size_bytes AS pdfSizeBytes, r.uploaded_by_admin_id AS uploadedByAdminId,
      a.full_name AS uploadedByAdminName, r.status, r.created_at AS createdAt, r.updated_at AS updatedAt, r.archived_at AS archivedAt,
      COALESCE(GROUP_CONCAT(rm.member_name ORDER BY rm.display_order SEPARATOR '\u001f'), '') AS members,
      (SELECT COUNT(*) FROM research_views rv WHERE rv.research_id = r.id) AS viewCount,
      (SELECT COUNT(*) FROM research_downloads rd WHERE rd.research_id = r.id) AS downloadCount
      FROM research r JOIN admins a ON a.id = r.uploaded_by_admin_id LEFT JOIN research_members rm ON rm.research_id = r.id WHERE r.id = ? GROUP BY r.id`, [id]);
    return rows[0] ? map(rows[0]) : null;
  },

  async create(input: AdminResearchInput & AdminResearchFileInput & { uploadedByAdminId: string }, connection: PoolConnection) {
    const result = await connection.query<UpsertResult>(`INSERT INTO research
      (title, research_type, abstract, keywords, adviser, grade_level, section, academic_year, date_published, pdf_path, original_filename, pdf_size_bytes, page_count, uploaded_by_admin_id)
      VALUES (?, ?, NULL, NULL, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)`, [input.title, input.researchType, input.adviser ?? null, input.gradeLevel, input.academicYear ?? null, input.datePublished, input.pdfPath, input.originalFilename, input.pdfSizeBytes, input.pageCount ?? null, input.uploadedByAdminId]);
    const id = String(result.insertId);
    await replaceMembers(id, input.members, connection);
    return id;
  },

  async updateMetadata(id: string, input: AdminResearchInput, connection: PoolConnection) {
    await connection.query(`UPDATE research SET title = ?, research_type = ?, abstract = NULL, keywords = NULL, adviser = ?, grade_level = ?, section = NULL, academic_year = ?, date_published = ?, page_count = ? WHERE id = ?`,
      [input.title, input.researchType, input.adviser ?? null, input.gradeLevel, input.academicYear ?? null, input.datePublished, input.pageCount ?? null, id]);
    await replaceMembers(id, input.members, connection);
  },

  async replacePdf(id: string, file: AdminResearchFileInput, connection: PoolConnection) {
    await connection.query('UPDATE research SET pdf_path = ?, original_filename = ?, pdf_size_bytes = ? WHERE id = ?', [file.pdfPath, file.originalFilename, file.pdfSizeBytes, id]);
  },

  async archive(id: string, connection: PoolConnection) {
    await connection.query("UPDATE research SET status = 'ARCHIVED', archived_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND status = 'ACTIVE'", [id]);
  },

  async restore(id: string, connection: PoolConnection) {
    await connection.query("UPDATE research SET status = 'ACTIVE', archived_at = NULL WHERE id = ? AND status = 'ARCHIVED'", [id]);
  },

  async remove(id: string, connection: PoolConnection) {
    await connection.query('DELETE FROM research WHERE id = ? AND status = \'ARCHIVED\'', [id]);
  },
};
