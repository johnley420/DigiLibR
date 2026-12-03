import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor } from '../types/database.js';

export interface StudentSummary {
  totalResearchViewed: number;
  qualitativeResearchViewed: number;
  quantitativeResearchViewed: number;
  researchDownloads: number;
}

export interface ActivityPoint { date: string; count: number }

export const studentAnalyticsModel = {
  async summary(studentId: string, executor: DatabaseExecutor = getDatabasePool()): Promise<StudentSummary> {
    const rows = await executor.query<{ totalViews: bigint; qualitativeViews: bigint; quantitativeViews: bigint; downloads: bigint }[]>(`
      SELECT
        (SELECT COUNT(*) FROM research_views WHERE student_id = ?) AS totalViews,
        (SELECT COUNT(*) FROM research_views WHERE student_id = ? AND research_type = 'QUALITATIVE') AS qualitativeViews,
        (SELECT COUNT(*) FROM research_views WHERE student_id = ? AND research_type = 'QUANTITATIVE') AS quantitativeViews,
        (SELECT COUNT(*) FROM research_downloads WHERE student_id = ?) AS downloads`, [studentId, studentId, studentId, studentId]);
    const row = rows[0]!;
    return {
      totalResearchViewed: Number(row.totalViews),
      qualitativeResearchViewed: Number(row.qualitativeViews),
      quantitativeResearchViewed: Number(row.quantitativeViews),
      researchDownloads: Number(row.downloads),
    };
  },

  async viewsOverTime(studentId: string, type: 'QUALITATIVE' | 'QUANTITATIVE', executor: DatabaseExecutor = getDatabasePool()): Promise<ActivityPoint[]> {
    const rows = await executor.query<{ date: string; count: bigint }[]>(`
      SELECT DATE(viewed_at) AS date, COUNT(*) AS count
      FROM research_views
      WHERE student_id = ? AND research_type = ? AND viewed_at >= DATE_SUB(UTC_DATE(), INTERVAL 29 DAY)
      GROUP BY DATE(viewed_at)
      ORDER BY DATE(viewed_at)`, [studentId, type]);
    return rows.map((row) => ({ date: row.date, count: Number(row.count) }));
  },
};
