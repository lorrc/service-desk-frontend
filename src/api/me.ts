import apiClient from './client';
import type { PermissionsResponse, Profile } from '@/types';

export const meApi = {
  profile: (signal?: AbortSignal) => apiClient.get<Profile>('/me', { signal }),
  changePassword: (currentPassword: string, newPassword: string) => apiClient.post<void>('/me/password', { currentPassword, newPassword }),
  signOutEverywhere: () => apiClient.post<void>('/me/sign-out-everywhere'),
  permissions: (token?: string) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
    return apiClient.get<PermissionsResponse>('/me/permissions', { headers });
  },
};
