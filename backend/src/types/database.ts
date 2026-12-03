import type { Connection } from 'mariadb';

export type DatabaseExecutor = Pick<Connection, 'query'>;
export type AccountStatus = 'ACTIVE' | 'SUSPENDED';
export type AdminStatus = AccountStatus | 'TERMINATED';
export type ResearchType = 'QUALITATIVE' | 'QUANTITATIVE';
export type ResearchStatus = 'ACTIVE' | 'ARCHIVED';
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

// BIGINT keys become strings before leaving the persistence layer. This avoids
// both JSON serialization failures and loss of precision above 2^53 - 1.
export interface StudentRecord {
  id: string;
  fullName: string;
  lrn: string;
  status: AccountStatus;
  gradeLevel: string | null;
  section: string | null;
  academicYear: string | null;
  profilePicture: string | null;
  createdByAdminId: string | null;
  createdBySuperadmin: boolean;
  createdAt: string;
}

export interface AdminRecord {
  id: string;
  fullName: string;
  email: string;
  contactNumber: string | null;
  profilePicture: string | null;
  status: AdminStatus;
  createdAt: string;
}

export interface ResearchRecord {
  id: string;
  title: string;
  researchType: ResearchType;
  gradeLevel: string;
  datePublished: string;
  uploadedByAdminId: string;
  status: ResearchStatus;
  pageCount: number | null;
  createdAt: string;
}
