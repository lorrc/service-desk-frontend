import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ticketsApi } from '@/api';
import { toast, useAuthStore } from '@/stores';
import type { Ticket, TicketStatus, ListTicketsParams, CreateTicketRequest } from '@/types';

import { ticketKeys } from '@/lib/queryKeys';

// Fetch all tickets with optional filters
export const useTickets = (filters: ListTicketsParams = {}) => {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useQuery({
    queryKey: ticketKeys.list(sessionId, filters),
    queryFn: ({ signal }) => ticketsApi.list(filters, signal).then((res) => res.data),
  });
};

// Fetch a single ticket
export const useTicket = (id: number) => {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useQuery({
    queryKey: ticketKeys.detail(sessionId, id),
    queryFn: ({ signal }) => ticketsApi.get(id, signal).then((res) => res.data),
    enabled: !!id && id > 0,
  });
};

// Create a new ticket
export const useCreateTicket = () => {
  const sessionId = useAuthStore((s) => s.sessionId);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateTicketRequest) =>
      ticketsApi.create(data).then((res) => res.data),
    onMutate: () => ({ sessionId }),

    onSuccess: (_data, _variables, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists(context.sessionId) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.counts(context.sessionId) });
      toast.success('Ticket created successfully');
    },

    onError: (_error, _variables, context) => {
      if (useAuthStore.getState().sessionId !== context?.sessionId) return;
      toast.error('Failed to create ticket');
    },
  });
};

// Update ticket status with optimistic update
export const useUpdateTicketStatus = () => {
  const sessionId = useAuthStore((s) => s.sessionId);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TicketStatus }) =>
      ticketsApi.updateStatus(id, status).then((res) => res.data),

    // Optimistic update
    onMutate: async ({ id, status }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ticketKeys.detail(sessionId, id) });
      if (useAuthStore.getState().sessionId !== sessionId) throw new Error('Session changed');

      // Snapshot the previous value
      const previousTicket = queryClient.getQueryData<Ticket>(ticketKeys.detail(sessionId, id));

      // Optimistically update to the new value
      if (previousTicket) {
        queryClient.setQueryData<Ticket>(ticketKeys.detail(sessionId, id), {
          ...previousTicket,
          status,
          updatedAt: new Date().toISOString(),
        });
      }

      return { sessionId, previousTicket };
    },

    // Rollback on error
    onError: (_err, variables, context) => {
      if (useAuthStore.getState().sessionId !== context?.sessionId) return;
      if (context?.previousTicket) {
        queryClient.setQueryData(ticketKeys.detail(context.sessionId, variables.id), context.previousTicket);
      }
      toast.error('Failed to update ticket status');
    },

    // Always refetch after error or success
    onSettled: (_data, _error, variables, context) => {
      if (!context || useAuthStore.getState().sessionId !== context.sessionId) return;
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists(context.sessionId) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.counts(context.sessionId) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.detail(context.sessionId, variables.id) });
    },

    onSuccess: (_data, _variables, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      toast.success('Status updated successfully');
    },
  });
};

// Assign ticket to user
export const useAssignTicket = () => {
  const sessionId = useAuthStore((s) => s.sessionId);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, assigneeId }: { id: number; assigneeId: string }) =>
      ticketsApi.assign(id, assigneeId).then((res) => res.data),
    onMutate: () => ({ sessionId }),

    onSuccess: (_data, variables, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists(context.sessionId) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.counts(context.sessionId) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.detail(context.sessionId, variables.id) });
      toast.success('Ticket assigned successfully');
    },

    onError: (_error, _variables, context) => {
      if (useAuthStore.getState().sessionId !== context?.sessionId) return;
      toast.error('Failed to assign ticket');
    },
  });
};

export const useTicketCounts = (filters: Pick<ListTicketsParams, 'q' | 'createdFrom' | 'createdTo'> = {}) => {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useQuery({
    queryKey: ticketKeys.count(sessionId, filters),
    queryFn: ({ signal }) => ticketsApi.counts(filters, signal).then((res) => res.data),
  });
};
