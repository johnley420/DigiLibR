import axios from 'axios';
import type { ApiErrorResponse } from '../types/api';

let csrfToken: string | null = null;
export function setCsrfToken(value: string | null): void { csrfToken = value; }

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15_000,
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
  if (csrfToken && !['get', 'head', 'options'].includes(config.method?.toLowerCase() ?? 'get')) {
    config.headers.set('X-CSRF-Token', csrfToken);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError<ApiErrorResponse>(error) && error.response?.status === 401
        && error.response.data?.error?.code === 'UNAUTHENTICATED') {
      window.dispatchEvent(new Event('session-expired'));
    }
    return Promise.reject(error);
  },
);

export function getApiErrorDetails(error: unknown): { code?: string; fields: Record<string, string> } {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) return { fields: {} };
  const details = error.response?.data?.error;
  return { code: details?.code, fields: Object.fromEntries(Object.entries(details?.fields ?? {}).map(([key, values]) => [key, values[0] ?? 'Please check this field.'])) };
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (!error.response) return 'Unable to reach the server. Check your connection and try again.';
    return error.response.data?.error?.message || 'The request could not be completed. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}
