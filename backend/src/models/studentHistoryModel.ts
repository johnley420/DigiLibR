import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor, ResearchType } from '../types/database.js';

export interface HistoryFilters {
  studentId: string;
  q: string;
  researchType?: ResearchType;
  dateFrom?: string;
  dateTo?: string;
  gradeLevel: string;
  page: number;
  pageSize: number;
}

export interface HistoryRecord {
  id: string;
  source: 'SEARCH' | 'VIEW' | 'DOWNLOAD';
  title: string;
  researchType: ResearchType | null;
  gradeLevel: string | null;
  occurredAt: string;
  searchQuery: string | null;
}

interface HistoryRow extends Omit<HistoryRecord, 'id'> { id: string | bigint }

function where(filters: HistoryFilters) {
  const clauses = ['student_id = ?'];
  const values: unknown[] = [filters.studentId];
  if (filters.researchType) { clauses.push('research_type = ?'); values.push(filters.researchType); }
  if (filters.dateFrom) { clauses.push('occurred_at >= ?'); values.push(`${filters.dateFrom} 00:00:00.000`); }
  if (filters.dateTo) { clauses.push('occurred_at <= ?'); values.push(`${filters.dateTo} 23:59:59.999`); }
  if (filters.gradeLevel) { clauses.push('grade_level = ?'); values.push(filters.gradeLevel); }
  if (filters.q) {
    clauses.push('(title LIKE ? OR search_query LIKE ?)');
    values.push(`%${filters.q}%`, `%${filters.q}%`);
  }
  return { sql: clauses.join(' AND '), values };
}

const unionSql = `
  SELECT CONCAT('search-', ssh.id) AS id, 'SEARCH' AS source, COALESCE(NULLIF(ssh.search_query, ''), 'Research search') AS title,
    ssh.research_type AS research_type, JSON_UNQUOTE(JSON_EXTRACT(ssh.filters, '$.gradeLevel')) AS grade_level,
    ssh.searched_at AS occurred_at, ssh.search_query AS search_query, ssh.student_id
  FROM student_search_history ssh
  UNION ALL
  SELECT CONCAT('view-', rv.id), 'VIEW', rv.research_title, rv.research_type, r.grade_level, rv.viewed_at, NULL, rv.student_id
  FROM research_views rv LEFT JOIN research r ON r.id = rv.research_id
  UNION ALL
  SELECT CONCAT('download-', rd.id), 'DOWNLOAD', rd.research_title, rd.research_type, r.grade_level, rd.downloaded_at, NULL, rd.student_id
  FROM research_downloads rd LEFT JOIN research r ON r.id = rd.research_id`;

export const studentHistoryModel = {
  async list(filters: HistoryFilters, executor: DatabaseExecutor = getDatabasePool()) {
    const condition = where(filters);
    const countRows = await executor.query<{ total: bigint }[]>(`SELECT COUNT(*) AS total FROM (${unionSql}) history WHERE ${condition.sql}`, condition.values);
    const rows = await executor.query<HistoryRow[]>(`SELECT id, source, title, research_type AS researchType, grade_level AS gradeLevel,
      occurred_at AS occurredAt, search_query AS searchQuery FROM (${unionSql}) history
      WHERE ${condition.sql} ORDER BY occurred_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...condition.values, filters.pageSize, (filters.page - 1) * filters.pageSize]);
    const totalItems = Number(countRows[0]?.total ?? 0);
    return { items: rows.map((row) => ({ ...row, id: String(row.id) })), pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / filters.pageSize)) } };
  },
};
