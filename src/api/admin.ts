import type { AdminUserFilters } from '@/lib/listState';
import apiClient from './client';
import type { AdminUser, AdminRole, AnalyticsOverview, PaginatedResponse, MessageResponse, Invitation, CreatedInvitation } from '@/types';

export const adminApi = {
  invitations: {
    list: (params: { limit: number; offset: number }, signal?: AbortSignal) =>
      apiClient.get<PaginatedResponse<Invitation>>('/admin/invitations', { params, signal, quiet: true }),
    create: (email: string, signal?: AbortSignal) =>
      apiClient.post<CreatedInvitation>('/admin/invitations', { email }, { signal, quiet: true }),
    revoke: (id: string) => apiClient.delete<void>(`/admin/invitations/${id}`, { quiet: true }),
  },
  users: {
    list: (params: AdminUserFilters = {}, signal?: AbortSignal) => apiClient.get<PaginatedResponse<AdminUser>>('/admin/users', { params, signal }),
    updateRole: (id: string, role: AdminRole) =>
      apiClient.patch<void>(`/admin/users/${id}/role`, { role }),
    updateStatus: (id: string, isActive: boolean) =>
      apiClient.patch<void>(`/admin/users/${id}/status`, { isActive }),
    resetPassword: (id: string) =>
      apiClient.post<MessageResponse>(`/admin/users/${id}/reset-password`, undefined, { quiet: true }),
  },
  analytics: {
    overview: (days = 30, signal?: AbortSignal) =>
      apiClient.get<AnalyticsOverview>('/admin/analytics/overview', { params: { days }, signal }),
  },
};
