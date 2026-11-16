import apiClient from './client';
import type { Assignee, ListResponse } from '@/types';

export const assigneesApi = {
  list: (signal?: AbortSignal) => apiClient.get<ListResponse<Assignee>>('/assignees', { signal }),
};
