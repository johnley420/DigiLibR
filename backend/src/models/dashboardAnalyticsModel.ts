import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor } from '../types/database.js';

export interface DashboardPoint { label: string; count: number }
export interface EngagementPoint { date: string; views: number; downloads: number }
export interface TopResearchPoint { id: string; title: string; views: number; downloads: number }

function adminClause(adminId?: string) {
  return adminId ? { sql: 'AND r.uploaded_by_admin_id = ?', values: [adminId] } : { sql: '', values: [] };
}

function mapPoints(rows: { label: string; count: bigint | number }[]): DashboardPoint[] {
  return rows.map((row) => ({ label: row.label, count: Number(row.count) }));
}

export const dashboardAnalyticsModel = {
  async adminDashboard(adminId: string, executor: DatabaseExecutor = getDatabasePool()) {
    const scope = adminClause(adminId);
    const [summaryRows, typeRows, uploadRows, engagementRows, topRows, studentRows] = await Promise.all([
      executor.query<{ activeResearch: bigint; archivedResearch: bigint; totalViews: bigint; totalDownloads: bigint; managedStudents: bigint }[]>(`
        SELECT
          (SELECT COUNT(*) FROM research WHERE uploaded_by_admin_id = ? AND status = 'ACTIVE') AS activeResearch,
          (SELECT COUNT(*) FROM research WHERE uploaded_by_admin_id = ? AND status = 'ARCHIVED') AS archivedResearch,
          (SELECT COUNT(*) FROM research_views rv JOIN research r ON r.id = rv.research_id WHERE r.uploaded_by_admin_id = ?) AS totalViews,
          (SELECT COUNT(*) FROM research_downloads rd JOIN research r ON r.id = rd.research_id WHERE r.uploaded_by_admin_id = ?) AS totalDownloads,
          (SELECT COUNT(*) FROM students WHERE created_by_admin_id = ?) AS managedStudents`, [adminId, adminId, adminId, adminId, adminId]),
      executor.query<{ label: string; count: bigint }[]>("SELECT research_type AS label, COUNT(*) AS count FROM research r WHERE uploaded_by_admin_id = ? GROUP BY research_type ORDER BY research_type", [adminId]),
      executor.query<{ label: string; count: bigint }[]>("SELECT DATE_FORMAT(created_at, '%Y-%m') AS label, COUNT(*) AS count FROM research WHERE uploaded_by_admin_id = ? AND created_at >= DATE_SUB(UTC_DATE(), INTERVAL 11 MONTH) GROUP BY DATE_FORMAT(created_at, '%Y-%m') ORDER BY label", [adminId]),
      executor.query<{ date: string; views: bigint; downloads: bigint }[]>(`
        SELECT day AS date, SUM(views) AS views, SUM(downloads) AS downloads FROM (
          SELECT DATE(rv.viewed_at) AS day, COUNT(*) AS views, 0 AS downloads FROM research_views rv JOIN research r ON r.id = rv.research_id WHERE rv.viewed_at >= DATE_SUB(UTC_DATE(), INTERVAL 29 DAY) ${scope.sql} GROUP BY DATE(rv.viewed_at)
          UNION ALL
          SELECT DATE(rd.downloaded_at) AS day, 0 AS views, COUNT(*) AS downloads FROM research_downloads rd JOIN research r ON r.id = rd.research_id WHERE rd.downloaded_at >= DATE_SUB(UTC_DATE(), INTERVAL 29 DAY) ${scope.sql} GROUP BY DATE(rd.downloaded_at)
        ) activity GROUP BY day ORDER BY day`, [...scope.values, ...scope.values]),
      executor.query<{ id: bigint; title: string; views: bigint; downloads: bigint }[]>(`
        SELECT r.id, r.title, COUNT(DISTINCT rv.id) AS views, COUNT(DISTINCT rd.id) AS downloads
        FROM research r LEFT JOIN research_views rv ON rv.research_id = r.id LEFT JOIN research_downloads rd ON rd.research_id = r.id
        WHERE r.uploaded_by_admin_id = ? GROUP BY r.id ORDER BY (COUNT(DISTINCT rv.id) + COUNT(DISTINCT rd.id)) DESC, r.created_at DESC LIMIT 5`, [adminId]),
      executor.query<{ label: string; count: bigint }[]>("SELECT status AS label, COUNT(*) AS count FROM students WHERE created_by_admin_id = ? GROUP BY status ORDER BY status", [adminId]),
    ]);
    const summary = summaryRows[0]!;
    return {
      summary: { activeResearch: Number(summary.activeResearch), archivedResearch: Number(summary.archivedResearch), totalViews: Number(summary.totalViews), totalDownloads: Number(summary.totalDownloads), managedStudents: Number(summary.managedStudents) },
      researchByType: mapPoints(typeRows), uploadsByMonth: mapPoints(uploadRows), studentStatus: mapPoints(studentRows),
      engagement: engagementRows.map((row) => ({ date: row.date, views: Number(row.views), downloads: Number(row.downloads) })),
      topResearch: topRows.map((row) => ({ id: String(row.id), title: row.title, views: Number(row.views), downloads: Number(row.downloads) })),
    };
  },

  async superadminDashboard(executor: DatabaseExecutor = getDatabasePool()) {
    const [summaryRows, typeRows, uploadRows, engagementRows, topRows, studentRows, adminRows, emailRows] = await Promise.all([
      executor.query<{ activeResearch: bigint; archivedResearch: bigint; activeStudents: bigint; activeAdmins: bigint; totalViews: bigint; totalDownloads: bigint; announcements: bigint }[]>(`
        SELECT
          (SELECT COUNT(*) FROM research WHERE status = 'ACTIVE') AS activeResearch,
          (SELECT COUNT(*) FROM research WHERE status = 'ARCHIVED') AS archivedResearch,
          (SELECT COUNT(*) FROM students WHERE status = 'ACTIVE') AS activeStudents,
          (SELECT COUNT(*) FROM admins WHERE status = 'ACTIVE') AS activeAdmins,
          (SELECT COUNT(*) FROM research_views) AS totalViews,
          (SELECT COUNT(*) FROM research_downloads) AS totalDownloads,
          (SELECT COUNT(*) FROM email_announcements) AS announcements`),
      executor.query<{ label: string; count: bigint }[]>("SELECT research_type AS label, COUNT(*) AS count FROM research GROUP BY research_type ORDER BY research_type"),
      executor.query<{ label: string; count: bigint }[]>("SELECT DATE_FORMAT(created_at, '%Y-%m') AS label, COUNT(*) AS count FROM research WHERE created_at >= DATE_SUB(UTC_DATE(), INTERVAL 11 MONTH) GROUP BY DATE_FORMAT(created_at, '%Y-%m') ORDER BY label"),
      executor.query<{ date: string; views: bigint; downloads: bigint }[]>(`
        SELECT day AS date, SUM(views) AS views, SUM(downloads) AS downloads FROM (
          SELECT DATE(viewed_at) AS day, COUNT(*) AS views, 0 AS downloads FROM research_views WHERE viewed_at >= DATE_SUB(UTC_DATE(), INTERVAL 29 DAY) GROUP BY DATE(viewed_at)
          UNION ALL
          SELECT DATE(downloaded_at) AS day, 0 AS views, COUNT(*) AS downloads FROM research_downloads WHERE downloaded_at >= DATE_SUB(UTC_DATE(), INTERVAL 29 DAY) GROUP BY DATE(downloaded_at)
        ) activity GROUP BY day ORDER BY day`),
      executor.query<{ id: bigint; title: string; views: bigint; downloads: bigint }[]>(`
        SELECT r.id, r.title, COUNT(DISTINCT rv.id) AS views, COUNT(DISTINCT rd.id) AS downloads
        FROM research r LEFT JOIN research_views rv ON rv.research_id = r.id LEFT JOIN research_downloads rd ON rd.research_id = r.id
        GROUP BY r.id ORDER BY (COUNT(DISTINCT rv.id) + COUNT(DISTINCT rd.id)) DESC, r.created_at DESC LIMIT 5`),
      executor.query<{ label: string; count: bigint }[]>("SELECT status AS label, COUNT(*) AS count FROM students GROUP BY status ORDER BY status"),
      executor.query<{ label: string; count: bigint }[]>("SELECT status AS label, COUNT(*) AS count FROM admins GROUP BY status ORDER BY status"),
      executor.query<{ label: string; count: bigint }[]>("SELECT status AS label, COUNT(*) AS count FROM email_logs GROUP BY status ORDER BY status"),
    ]);
    const summary = summaryRows[0]!;
    return {
      summary: { activeResearch: Number(summary.activeResearch), archivedResearch: Number(summary.archivedResearch), activeStudents: Number(summary.activeStudents), activeAdmins: Number(summary.activeAdmins), totalViews: Number(summary.totalViews), totalDownloads: Number(summary.totalDownloads), announcements: Number(summary.announcements) },
      researchByType: mapPoints(typeRows), uploadsByMonth: mapPoints(uploadRows), studentStatus: mapPoints(studentRows), adminStatus: mapPoints(adminRows), emailStatus: mapPoints(emailRows),
      engagement: engagementRows.map((row) => ({ date: row.date, views: Number(row.views), downloads: Number(row.downloads) })),
      topResearch: topRows.map((row) => ({ id: String(row.id), title: row.title, views: Number(row.views), downloads: Number(row.downloads) })),
    };
  },
};
