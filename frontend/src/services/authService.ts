import { api } from './api';
import type { ApiResponse } from '../types/api';
import type { ChallengeData, Role, SessionData } from '../types/auth';

export const authService = {
  async getSession(signal?: AbortSignal): Promise<SessionData> {
    const response = await api.get<ApiResponse<SessionData>>('/auth/session', { signal });
    return response.data.data;
  },
  async loginStudent(input: Record<string, string>): Promise<SessionData> {
    return (await api.post<ApiResponse<SessionData>>('/auth/student', input)).data.data;
  },
  async beginVerification(role: Exclude<Role, 'student'>, input: Record<string, string>): Promise<ChallengeData> {
    return (await api.post<ApiResponse<ChallengeData>>(`/auth/${role}`, input)).data.data;
  },
  async verify(role: Exclude<Role, 'student'>, input: Record<string, string>): Promise<SessionData> {
    return (await api.post<ApiResponse<SessionData>>(`/auth/${role}/verify`, input)).data.data;
  },
  async cancelVerification(): Promise<void> { await api.post('/auth/challenge/cancel'); },
  async logout(): Promise<SessionData> {
    return (await api.post<ApiResponse<SessionData>>('/auth/logout')).data.data;
  },
};
