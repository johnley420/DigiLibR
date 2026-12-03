import { api } from './api';
import type { ApiResponse, PaginatedData } from '../types/api';
import type { HistoryRecordData, ResearchCardData, ResearchOptionsData, StudentDashboardData } from '../types/student';

export type StudentResearchTypeParam = 'qualitative' | 'quantitative';

function studentDocumentUrl(id: string, action: 'view' | 'download'): string {
  const baseUrl = api.defaults.baseURL || '/api';
  const path = `/student/research/${encodeURIComponent(id)}/${action}`;
  return baseUrl.startsWith('http') ? new URL(`${baseUrl.replace(/\/$/, '')}${path}`).toString() : `${baseUrl.replace(/\/$/, '')}${path}`;
}

export const studentService = {
  async dashboard(signal?: AbortSignal): Promise<StudentDashboardData> {
    return (await api.get<ApiResponse<StudentDashboardData>>('/student/dashboard', { signal })).data.data;
  },
  async researchOptions(signal?: AbortSignal): Promise<ResearchOptionsData> {
    return (await api.get<ApiResponse<ResearchOptionsData>>('/student/research/options', { signal })).data.data;
  },
  async selectResearchType(type: StudentResearchTypeParam): Promise<void> {
    await api.post(`/student/research/${type}/select`);
  },
  async researchList(type: StudentResearchTypeParam, params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedData<ResearchCardData>> {
    return (await api.get<ApiResponse<PaginatedData<ResearchCardData>>>(`/student/research/${type}`, { params, signal })).data.data;
  },
  async history(params: URLSearchParams, signal?: AbortSignal): Promise<PaginatedData<HistoryRecordData>> {
    return (await api.get<ApiResponse<PaginatedData<HistoryRecordData>>>('/student/history', { params, signal })).data.data;
  },
  researchViewUrl(id: string): string { return studentDocumentUrl(id, 'view'); },
  researchDownloadUrl(id: string): string { return studentDocumentUrl(id, 'download'); },
};
