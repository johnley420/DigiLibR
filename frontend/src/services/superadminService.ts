import { api } from './api';
import type { ApiResponse, PaginatedData } from '../types/api';
import type { AdminResearchData, AdminStudentData, AdminStudentFormValues, AdminStudentListData, StudentStatus } from '../types/admin';
import type { SuperadminDashboardData } from '../types/dashboard';

export type AdminStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED';

export interface ManagedAdminData {
  id: string;
  fullName: string;
  email: string;
  contactNumber: string | null;
  profilePicture: string | null;
  status: AdminStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ManagedAdminFormValues {
  fullName: string;
  email: string;
  password: string;
  contactNumber: string;
}

export interface AdminAuditLogData {
  id: string;
  adminId: string | null;
  actorRole: 'ADMIN' | 'SUPERADMIN';
  adminName: string;
  action: string;
  targetType: string;
  targetId: string | null;
  targetLabel: string | null;
  description: string;
  metadata: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface EmailLogData {
  id: string;
  announcementId: string;
  recipientAdminId: string;
  recipientEmail: string;
  subject: string;
  senderName: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  attempts: number;
  providerMessageId: string | null;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementData {
  id: string;
  senderName: string;
  audience: 'ALL_ACTIVE_ADMINS' | 'SPECIFIC_ADMIN';
  recipientAdminId: string | null;
  subject: string;
  message: string;
  status: 'DRAFT' | 'QUEUED' | 'SENDING' | 'SENT' | 'PARTIAL' | 'FAILED';
  createdAt: string;
  updatedAt: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  logs?: EmailLogData[];
}

export interface AnnouncementRecipient { id: string; fullName: string; email: string }

export const superadminService = {
  async dashboard(signal?: AbortSignal): Promise<SuperadminDashboardData> {
    return (await api.get<ApiResponse<SuperadminDashboardData>>('/superadmin/dashboard', { signal })).data.data;
  },
  async adminList(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedData<ManagedAdminData>> {
    return (await api.get<ApiResponse<PaginatedData<ManagedAdminData>>>('/superadmin/admins', { params, signal })).data.data;
  },
  async adminDetail(id: string, signal?: AbortSignal): Promise<ManagedAdminData> {
    return (await api.get<ApiResponse<ManagedAdminData>>(`/superadmin/admins/${id}`, { signal })).data.data;
  },
  async createAdmin(values: ManagedAdminFormValues): Promise<ManagedAdminData> {
    return (await api.post<ApiResponse<ManagedAdminData>>('/superadmin/admins', values)).data.data;
  },
  async updateAdmin(id: string, values: Omit<ManagedAdminFormValues, 'password'>): Promise<ManagedAdminData> {
    return (await api.put<ApiResponse<ManagedAdminData>>(`/superadmin/admins/${id}`, values)).data.data;
  },
  async setAdminStatus(id: string, status: AdminStatus): Promise<ManagedAdminData> {
    return (await api.post<ApiResponse<ManagedAdminData>>(`/superadmin/admins/${id}/status`, { status })).data.data;
  },
  async researchOverview(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedData<AdminResearchData>> {
    return (await api.get<ApiResponse<PaginatedData<AdminResearchData>>>('/superadmin/research', { params, signal })).data.data;
  },
  async studentList(params: URLSearchParams, signal?: AbortSignal): Promise<AdminStudentListData> {
    return (await api.get<ApiResponse<AdminStudentListData>>('/superadmin/students', { params, signal })).data.data;
  },
  async studentDetail(id: string, signal?: AbortSignal): Promise<AdminStudentData> {
    return (await api.get<ApiResponse<AdminStudentData>>(`/superadmin/students/${id}`, { signal })).data.data;
  },
  async createStudent(values: AdminStudentFormValues): Promise<AdminStudentData> {
    return (await api.post<ApiResponse<AdminStudentData>>('/superadmin/students', values)).data.data;
  },
  async updateStudent(id: string, values: AdminStudentFormValues): Promise<AdminStudentData> {
    return (await api.put<ApiResponse<AdminStudentData>>(`/superadmin/students/${id}`, values)).data.data;
  },
  async setStudentStatus(id: string, status: StudentStatus): Promise<AdminStudentData> {
    return (await api.post<ApiResponse<AdminStudentData>>(`/superadmin/students/${id}/status`, { status })).data.data;
  },
  async adminLogs(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedData<AdminAuditLogData>> {
    return (await api.get<ApiResponse<PaginatedData<AdminAuditLogData>>>('/superadmin/admin-logs', { params, signal })).data.data;
  },
  async announcements(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedData<AnnouncementData>> {
    return (await api.get<ApiResponse<PaginatedData<AnnouncementData>>>('/superadmin/announcements', { params, signal })).data.data;
  },
  async announcementRecipients(signal?: AbortSignal): Promise<AnnouncementRecipient[]> {
    return (await api.get<ApiResponse<AnnouncementRecipient[]>>('/superadmin/announcement-recipients', { signal })).data.data;
  },
  async sendAnnouncement(values: { audience: 'ALL_ACTIVE_ADMINS' | 'SPECIFIC_ADMIN'; recipientAdminId?: string; subject: string; message: string }): Promise<AnnouncementData> {
    return (await api.post<ApiResponse<AnnouncementData>>('/superadmin/announcements', values)).data.data;
  },
};
