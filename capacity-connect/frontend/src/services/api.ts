import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import type { Tokens } from '@/types/api';

const ACCESS = 'cc_access_token';
const REFRESH = 'cc_refresh_token';
const USER = 'cc_user';

export const tokenStore = {
  getAccess: () => localStorage.getItem(ACCESS),
  getRefresh: () => localStorage.getItem(REFRESH),
  getUser: () => {
    const raw = localStorage.getItem(USER);
    try { return raw ? JSON.parse(raw) as Tokens['user'] : null; } catch { return null; }
  },
  save: (tokens: Tokens) => {
    localStorage.setItem(ACCESS, tokens.access_token);
    localStorage.setItem(REFRESH, tokens.refresh_token);
    localStorage.setItem(USER, JSON.stringify(tokens.user));
  },
  setUser: (user: Tokens['user']) => localStorage.setItem(USER, JSON.stringify(user)),
  clear: () => { localStorage.removeItem(ACCESS); localStorage.removeItem(REFRESH); localStorage.removeItem(USER); },
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 30_000,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

type RetryConfig = AxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;
    if (error.response?.status === 401 && original && !original._retry && tokenStore.getRefresh()) {
      original._retry = true;
      try {
        const refresh = tokenStore.getRefresh();
        const { data } = await axios.post<Tokens>(
          `${import.meta.env.VITE_API_BASE_URL || '/api/v1'}/auth/refresh`,
          { refresh_token: refresh },
        );
        tokenStore.save(data);
        original.headers = { ...original.headers, Authorization: `Bearer ${data.access_token}` };
        return api.request(original);
      } catch {
        tokenStore.clear();
        window.dispatchEvent(new Event('cc:unauthorized'));
      }
    }
    const detail = (error.response?.data as { detail?: string })?.detail;
    return Promise.reject(new Error(detail || error.message || 'Request failed'));
  },
);

export async function httpGet<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  return (await api.get<T>(url, { params })).data;
}
export async function httpPost<T>(url: string, data?: unknown, params?: Record<string, unknown>): Promise<T> {
  return (await api.post<T>(url, data, { params })).data;
}
export async function httpPut<T>(url: string, data?: unknown): Promise<T> {
  return (await api.put<T>(url, data)).data;
}
export async function httpPatch<T>(url: string, data?: unknown): Promise<T> {
  return (await api.patch<T>(url, data)).data;
}
export async function httpDelete<T>(url: string): Promise<T> {
  return (await api.delete<T>(url)).data;
}
export async function httpPostForm<T>(url: string, form: FormData): Promise<T> {
  return (await api.post<T>(url, form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
}
export async function downloadFile(url: string, filename: string): Promise<void> {
  const res = await api.get<Blob>(url, { responseType: 'blob' });
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(href);
}
