import type { ResearchType } from './student';

export type ResearchStatus = 'ACTIVE' | 'ARCHIVED';

export interface AdminResearchData {
  id: string;
  title: string;
  researchType: ResearchType;
  abstract?: string | null;
  keywords?: string | null;
  adviser?: string | null;
  gradeLevel: string;
  section?: string | null;
  academicYear?: string | null;
  datePublished: string;
  pageCount?: number | null;
  members: string[];
  pdfPath: string;
  originalFilename: string;
  pdfSizeBytes: number;
  status: ResearchStatus;
  uploadedByAdminId: string;
  uploadedByAdminName: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  viewCount: number;
  downloadCount: number;
}

export interface AdminResearchFormValues {
  title: string;
  researchType: ResearchType;
  adviser: string;
  gradeLevel: string;
  academicYear: string;
  datePublished: string;
  pageCount: string;
  members: string[];
}

export type StudentStatus = 'ACTIVE' | 'SUSPENDED';

export interface AdminStudentData {
  id: string;
  fullName: string;
  lrn: string;
  gradeLevel: string | null;
  section: string | null;
  academicYear: string | null;
  status: StudentStatus;
  createdByAdminId: string | null;
  createdBySuperadmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminStudentFormValues {
  fullName: string;
  lrn: string;
}

export interface AdminStudentListData {
  items: AdminStudentData[];
  pagination: { page: number; pageSize: number; totalItems: number; totalPages: number };
}

export interface StudentActivityLogData {
  id: string;
  studentId: string;
  studentName: string;
  action: string;
  researchId: string | null;
  researchTitle: string | null;
  researchType: ResearchType | null;
  metadata: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}
