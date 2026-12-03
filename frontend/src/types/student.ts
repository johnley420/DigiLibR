export type ResearchType = 'QUALITATIVE' | 'QUANTITATIVE';

export interface StudentDashboardData {
  summary: {
    totalResearchViewed: number;
    qualitativeResearchViewed: number;
    quantitativeResearchViewed: number;
    researchDownloads: number;
  };
  typeViews: { name: string; views: number }[];
  qualitativeActivity: { date: string; count: number }[];
  quantitativeActivity: { date: string; count: number }[];
}

export interface ResearchOptionsData {
  counts: { qualitative: number; quantitative: number };
  gradeLevels: string[];
}

export interface ResearchCardData {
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

export interface HistoryRecordData {
  id: string;
  source: 'SEARCH' | 'VIEW' | 'DOWNLOAD';
  title: string;
  researchType: ResearchType | null;
  gradeLevel: string | null;
  occurredAt: string;
  searchQuery: string | null;
}
