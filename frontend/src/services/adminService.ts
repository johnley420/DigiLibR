import { api } from './api';
import type { ApiResponse, PaginatedData } from '../types/api';
import type { AdminResearchData, AdminResearchFormValues, AdminStudentData, AdminStudentFormValues, AdminStudentListData, ResearchStatus, StudentActivityLogData, StudentStatus } from '../types/admin';
import type { AdminDashboardData } from '../types/dashboard';

function toResearchFormData(values: AdminResearchFormValues, pdf?: File | null) {
  const form = new FormData();
  form.set('title', values.title);
  form.set('researchType', values.researchType);
  form.set('adviser', values.adviser);
  form.set('gradeLevel', values.gradeLevel);
  form.set('academicYear', values.academicYear);
  form.set('datePublished', values.datePublished);
  form.set('pageCount', values.pageCount);
  form.set('members', JSON.stringify(values.members.map((name) => name.trim()).filter(Boolean)));
  if (pdf) form.set('pdf', pdf);
  return form;
}

export const adminService = {
  async dashboard(signal?: AbortSignal): Promise<AdminDashboardData> {
    return (await api.get<ApiResponse<AdminDashboardData>>('/admin/dashboard', { signal })).data.data;
  },
  async researchList(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedData<AdminResearchData>> {
    return (await api.get<ApiResponse<PaginatedData<AdminResearchData>>>('/admin/research', { params, signal })).data.data;
  },
  async researchDetail(id: string, signal?: AbortSignal): Promise<AdminResearchData> {
    return (await api.get<ApiResponse<AdminResearchData>>(`/admin/research/${id}`, { signal })).data.data;
  },
  async createResearch(values: AdminResearchFormValues, pdf: File): Promise<AdminResearchData> {
    return (await api.post<ApiResponse<AdminResearchData>>('/admin/research', toResearchFormData(values, pdf))).data.data;
  },
  async updateResearch(id: string, values: AdminResearchFormValues): Promise<AdminResearchData> {
    return (await api.put<ApiResponse<AdminResearchData>>(`/admin/research/${id}`, toResearchFormData(values))).data.data;
  },
  async replacePdf(id: string, pdf: File): Promise<AdminResearchData> {
    const form = new FormData(); form.set('pdf', pdf);
    return (await api.put<ApiResponse<AdminResearchData>>(`/admin/research/${id}/pdf`, form)).data.data;
  },
  async archiveResearch(id: string): Promise<AdminResearchData> {
    return (await api.post<ApiResponse<AdminResearchData>>(`/admin/research/${id}/archive`)).data.data;
  },
  async restoreResearch(id: string): Promise<AdminResearchData> {
    return (await api.post<ApiResponse<AdminResearchData>>(`/admin/research/${id}/restore`)).data.data;
  },
  async deleteResearch(id: string): Promise<void> { await api.delete(`/admin/research/${id}`); },
  statusParams(status: ResearchStatus): URLSearchParams { const params = new URLSearchParams(); params.set('status', status); return params; },
  async studentList(params: URLSearchParams, signal?: AbortSignal): Promise<AdminStudentListData> {
    return (await api.get<ApiResponse<AdminStudentListData>>('/admin/students', { params, signal })).data.data;
  },
  async studentDetail(id: string, signal?: AbortSignal): Promise<AdminStudentData> {
    return (await api.get<ApiResponse<AdminStudentData>>(`/admin/students/${id}`, { signal })).data.data;
  },
  async createStudent(values: AdminStudentFormValues): Promise<AdminStudentData> {
    return (await api.post<ApiResponse<AdminStudentData>>('/admin/students', values)).data.data;
  },
  async updateStudent(id: string, values: AdminStudentFormValues): Promise<AdminStudentData> {
    return (await api.put<ApiResponse<AdminStudentData>>(`/admin/students/${id}`, values)).data.data;
  },
  async setStudentStatus(id: string, status: StudentStatus): Promise<AdminStudentData> {
    return (await api.post<ApiResponse<AdminStudentData>>(`/admin/students/${id}/status`, { status })).data.data;
  },
  async studentLogs(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedData<StudentActivityLogData>> {
    return (await api.get<ApiResponse<PaginatedData<StudentActivityLogData>>>('/admin/student-logs', { params, signal })).data.data;
  },
};
