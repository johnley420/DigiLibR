export interface DashboardPoint { label: string; count: number }
export interface EngagementPoint { date: string; views: number; downloads: number }
export interface TopResearchPoint { id: string; title: string; views: number; downloads: number }

export interface AdminDashboardData {
  summary: { activeResearch: number; archivedResearch: number; totalViews: number; totalDownloads: number; managedStudents: number };
  researchByType: DashboardPoint[];
  uploadsByMonth: DashboardPoint[];
  studentStatus: DashboardPoint[];
  engagement: EngagementPoint[];
  topResearch: TopResearchPoint[];
}

export interface SuperadminDashboardData {
  summary: { activeResearch: number; archivedResearch: number; activeStudents: number; activeAdmins: number; totalViews: number; totalDownloads: number; announcements: number };
  researchByType: DashboardPoint[];
  uploadsByMonth: DashboardPoint[];
  studentStatus: DashboardPoint[];
  adminStatus: DashboardPoint[];
  emailStatus: DashboardPoint[];
  engagement: EngagementPoint[];
  topResearch: TopResearchPoint[];
}
