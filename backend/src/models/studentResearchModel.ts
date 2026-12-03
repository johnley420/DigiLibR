import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor, ResearchType } from '../types/database.js';

export interface ResearchListFilters {
  type: ResearchType;
  q: string;
  dateFrom?: string;
  dateTo?: string;
  gradeLevel: string;
  sort: 'newest' | 'oldest' | 'title-az' | 'title-za' | 'most-viewed' | 'most-downloaded';
  page: number;
  pageSize: number;
}

export interface ResearchCardRecord {
  id: string;
  title: string;
  researchType: ResearchType;
  abstract: string | null;
  keywords: string | null;
  adviser: string | null;
  gradeLevel: string;
  section: string | null;
  academicYear: string | null;
  datePublished: string;
  pageCount: number | null;
  uploadedByAdminName: string;
  createdAt: string;
  members: string[];
  viewCount: number;
  downloadCount: number;
}

export interface ResearchDocumentRecord {
  id: string;
  title: string;
  researchType: ResearchType;
  pdfPath: string;
  originalFilename: string;
  pdfSizeBytes: number;
}

interface ResearchCardRow extends Omit<ResearchCardRecord, 'id' | 'members' | 'viewCount' | 'downloadCount'> {
  id: bigint;
  members: string | null;
  viewCount: bigint;
  downloadCount: bigint;
}

interface ResearchDocumentRow extends Omit<ResearchDocumentRecord, 'id' | 'pdfSizeBytes'> { id: bigint; pdfSizeBytes: bigint }

const sortSql: Record<ResearchListFilters['sort'], string> = {
  newest: 'r.date_published DESC, r.id DESC',
  oldest: 'r.date_published ASC, r.id ASC',
  'title-az': 'r.title ASC, r.id ASC',
  'title-za': 'r.title DESC, r.id DESC',
  'most-viewed': 'viewCount DESC, r.date_published DESC, r.id DESC',
  'most-downloaded': 'downloadCount DESC, r.date_published DESC, r.id DESC',
};

function where(filters: ResearchListFilters): { sql: string; values: unknown[] } {
  const clauses = ['r.status = \'ACTIVE\'', 'r.research_type = ?'];
  const values: unknown[] = [filters.type];
  if (filters.q) {
    clauses.push(`(r.title LIKE ? OR EXISTS (
      SELECT 1 FROM research_members rm_search WHERE rm_search.research_id = r.id AND rm_search.member_name LIKE ?
    ))`);
    const term = `%${filters.q}%`;
    values.push(term, term);
  }
  if (filters.dateFrom) { clauses.push('r.date_published >= ?'); values.push(filters.dateFrom); }
  if (filters.dateTo) { clauses.push('r.date_published <= ?'); values.push(filters.dateTo); }
  if (filters.gradeLevel) { clauses.push('r.grade_level = ?'); values.push(filters.gradeLevel); }
  return { sql: clauses.join(' AND '), values };
}

function map(row: ResearchCardRow): ResearchCardRecord {
  return { ...row, id: String(row.id), members: row.members ? row.members.split('\u001f') : [], viewCount: Number(row.viewCount), downloadCount: Number(row.downloadCount) };
}

export const studentResearchModel = {
  async typeCounts(executor: DatabaseExecutor = getDatabasePool()) {
    const rows = await executor.query<{ researchType: ResearchType; total: bigint }[]>(`
      SELECT research_type AS researchType, COUNT(*) AS total FROM research WHERE status = 'ACTIVE' GROUP BY research_type`);
    return {
      qualitative: Number(rows.find((row) => row.researchType === 'QUALITATIVE')?.total ?? 0),
      quantitative: Number(rows.find((row) => row.researchType === 'QUANTITATIVE')?.total ?? 0),
    };
  },

  async list(filters: ResearchListFilters, executor: DatabaseExecutor = getDatabasePool()) {
    const condition = where(filters);
    const offset = (filters.page - 1) * filters.pageSize;
    const totalRows = await executor.query<{ total: bigint }[]>(`SELECT COUNT(*) AS total FROM research r WHERE ${condition.sql}`, condition.values);
    const rows = await executor.query<ResearchCardRow[]>(`
      SELECT r.id, r.title, r.research_type AS researchType, r.abstract, r.keywords, r.adviser,
        r.grade_level AS gradeLevel, r.section, r.academic_year AS academicYear, r.date_published AS datePublished,
        r.page_count AS pageCount, a.full_name AS uploadedByAdminName, r.created_at AS createdAt,
        COALESCE(GROUP_CONCAT(rm.member_name ORDER BY rm.display_order SEPARATOR '\u001f'), '') AS members,
        (SELECT COUNT(*) FROM research_views rv WHERE rv.research_id = r.id) AS viewCount,
        (SELECT COUNT(*) FROM research_downloads rd WHERE rd.research_id = r.id) AS downloadCount
      FROM research r
      JOIN admins a ON a.id = r.uploaded_by_admin_id
      LEFT JOIN research_members rm ON rm.research_id = r.id
      WHERE ${condition.sql}
      GROUP BY r.id
      ORDER BY ${sortSql[filters.sort]}
      LIMIT ? OFFSET ?`, [...condition.values, filters.pageSize, offset]);
    const totalItems = Number(totalRows[0]?.total ?? 0);
    return { items: rows.map(map), pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / filters.pageSize)) } };
  },

  async gradeLevels(executor: DatabaseExecutor = getDatabasePool()): Promise<string[]> {
    const rows = await executor.query<{ gradeLevel: string }[]>("SELECT DISTINCT grade_level AS gradeLevel FROM research WHERE status = 'ACTIVE' ORDER BY grade_level");
    return rows.map((row) => row.gradeLevel);
  },

  async findActiveDocument(id: string, executor: DatabaseExecutor = getDatabasePool()): Promise<ResearchDocumentRecord | null> {
    const rows = await executor.query<ResearchDocumentRow[]>(`SELECT id, title, research_type AS researchType, pdf_path AS pdfPath,
      original_filename AS originalFilename, pdf_size_bytes AS pdfSizeBytes FROM research WHERE id = ? AND status = 'ACTIVE'`, [id]);
    return rows[0] ? { ...rows[0], id: String(rows[0].id), pdfSizeBytes: Number(rows[0].pdfSizeBytes) } : null;
  },
};
