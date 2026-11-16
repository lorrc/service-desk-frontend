import apiClient from './client';
import type { Comment, ListResponse } from '@/types';

export const commentsApi = {
  list: (ticketId: number, signal?: AbortSignal) =>
    apiClient.get<ListResponse<Comment>>(`/tickets/${ticketId}/comments`, { signal }),

  create: (ticketId: number, body: string) =>
    apiClient.post<Comment>(`/tickets/${ticketId}/comments`, { body }),
};
