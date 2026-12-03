import type { PoolConnection, UpsertResult } from 'mariadb';
import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor, ResearchRecord, ResearchType } from '../types/database.js';

export interface CreateResearchInput {
  title: string;
  researchType: ResearchType;
  abstract?: string;
  keywords?: string;
  adviser?: string;
  gradeLevel: string;
  section?: string;
  academicYear?: string;
  datePublished: string;
  pdfPath: string;
  originalFilename: string;
  pdfSizeBytes: number;
  pageCount?: number;
  uploadedByAdminId: string;
  members: string[];
}

interface ResearchRow extends Omit<ResearchRecord, 'id' | 'uploadedByAdminId'> { id: bigint; uploadedByAdminId: bigint }

export const researchModel = {
  // Invoke inside withTransaction so document metadata and members are atomic.
  async createWithMembers(input: CreateResearchInput, connection: PoolConnection): Promise<string> {
    if (!input.members.length || input.members.length > 100 || input.members.some((name) => !name.trim())) {
      throw new RangeError('Research requires between 1 and 100 nonempty member names.');
    }
    const result = await connection.query<UpsertResult>(`INSERT INTO research
      (title, research_type, abstract, keywords, adviser, grade_level, section, academic_year,
       date_published, pdf_path, original_filename, pdf_size_bytes, page_count, uploaded_by_admin_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.title, input.researchType, input.abstract ?? null, input.keywords ?? null, input.adviser ?? null,
      input.gradeLevel, input.section ?? null, input.academicYear ?? null, input.datePublished, input.pdfPath,
      input.originalFilename, input.pdfSizeBytes, input.pageCount ?? null, input.uploadedByAdminId]);
    const id = String(result.insertId);
    for (const [index, name] of input.members.entries()) {
      await connection.query('INSERT INTO research_members (research_id, member_name, display_order) VALUES (?, ?, ?)', [id, name.trim(), index]);
    }
    return id;
  },

  async findById(id: string, executor: DatabaseExecutor = getDatabasePool()): Promise<ResearchRecord | null> {
    const rows = await executor.query<ResearchRow[]>(`SELECT id, title, research_type AS researchType, grade_level AS gradeLevel,
      date_published AS datePublished, uploaded_by_admin_id AS uploadedByAdminId, status, page_count AS pageCount,
      created_at AS createdAt FROM research WHERE id = ?`, [id]);
    return rows[0] ? { ...rows[0], id: String(rows[0].id), uploadedByAdminId: String(rows[0].uploadedByAdminId) } : null;
  },
};
