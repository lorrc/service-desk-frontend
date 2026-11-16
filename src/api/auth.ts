import apiClient from './client';
import type { LoginRequest, RegisterRequest, AuthResponse, InvitationPreview, MessageResponse } from '@/types';

export const authApi = {
  forgotPassword: (email: string) =>
    apiClient.post<MessageResponse>('/auth/forgot-password', { email }, { quiet: true }),
  resetPassword: (token: string, newPassword: string, signal?: AbortSignal) =>
    apiClient.post<void>('/auth/reset-password', { token, newPassword }, { signal, quiet: true }),
  previewInvitation: (token: string, signal?: AbortSignal) =>
    apiClient.post<InvitationPreview>('/auth/invitations/preview', { token }, { signal, quiet: true }),
  login: (data: LoginRequest) =>
    apiClient.post<AuthResponse>('/auth/login', data),

  register: (data: RegisterRequest) =>
    apiClient.post<AuthResponse>('/auth/register', data, { quiet: true }),
};
