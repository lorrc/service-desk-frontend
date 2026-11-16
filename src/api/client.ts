import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/authStore';
import { toast } from '@/stores/uiStore';
import type { ApiError } from '@/types';

declare module 'axios' {
  interface AxiosRequestConfig { quiet?: boolean }
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor: attach token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().token;
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (axios.isCancel(error)) return Promise.reject(error);
    const requestToken = error.config?.headers.Authorization;
    const currentToken = useAuthStore.getState().token;
    if (requestToken && requestToken !== `Bearer ${currentToken}`) return Promise.reject(error);
    const status = error.response?.status;
    const message = error.response?.data?.error || error.message;

    if (error.config?.quiet && status !== 401) return Promise.reject(error);

    switch (status) {
      case 401:
        // Unauthorized - clear auth and redirect
        useAuthStore.getState().logout();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        break;
      case 403:
        toast.error('You do not have permission to perform this action');
        break;
      case 404:
        // Don't show toast for 404s - let the component handle it
        break;
      case 500:
        toast.error('An unexpected server error occurred');
        break;
      default:
        if (message && status !== 401) {
          toast.error(message);
        }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
