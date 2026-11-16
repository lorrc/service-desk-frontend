import apiClient from './client';
import type {
  Ticket,
  TicketCounts,
  CreateTicketRequest,
  ListTicketsParams,
  TicketStatus,
  PaginatedResponse,
  TicketEventFeedResponse,
} from '@/types';

export const ticketsApi = {
  counts: (params: Pick<ListTicketsParams, 'q' | 'createdFrom' | 'createdTo'> = {}, signal?: AbortSignal) => apiClient.get<TicketCounts>('/tickets/counts', { params, signal }),
  list: (params: ListTicketsParams = {}, signal?: AbortSignal) =>
      apiClient.get<PaginatedResponse<Ticket>>('/tickets', { params, signal }),

  get: (id: number, signal?: AbortSignal) =>
    apiClient.get<Ticket>(`/tickets/${id}`, { signal }),

  create: (data: CreateTicketRequest) =>
    apiClient.post<Ticket>('/tickets', data),

  updateStatus: (id: number, status: TicketStatus) =>
    apiClient.patch<Ticket>(`/tickets/${id}/status`, { status }),

  assign: (id: number, assigneeId: string) =>
    apiClient.patch<Ticket>(`/tickets/${id}/assignee`, { assigneeId }),

  listEvents: (ticketId: number, params: { after?: number; before?: number; direction?: 'backward'; limit?: number } = {}, signal?: AbortSignal) =>
    apiClient.get<TicketEventFeedResponse>(`/tickets/${ticketId}/events`, { params, signal, quiet: true }),
};
