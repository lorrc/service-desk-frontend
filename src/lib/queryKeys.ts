import type { AdminUserFilters } from './listState';
import type { ListTicketsParams } from '../types/ticket';

export const ticketKeys = {
  all: (sessionId: string) => ['session', sessionId, 'tickets'],
  lists: (sessionId: string) => [...ticketKeys.all(sessionId), 'list'],
  list: (sessionId: string, filters: ListTicketsParams) => [...ticketKeys.lists(sessionId), filters],
  events: (sessionId: string, id: number) => [...ticketKeys.all(sessionId), 'events', id],
  detail: (sessionId: string, id: number) => [...ticketKeys.all(sessionId), 'detail', id],
  counts: (sessionId: string) => [...ticketKeys.all(sessionId), 'counts'],
  count: (sessionId: string, filters: Pick<ListTicketsParams, 'q' | 'createdFrom' | 'createdTo'>) => [...ticketKeys.counts(sessionId), filters],
};

export const commentKeys = {
  list: (sessionId: string, id: number) => [...ticketKeys.detail(sessionId, id), 'comments'],
};

export const adminKeys = {
  invitations: (sessionId: string) => ['session', sessionId, 'admin', 'invitations'],
  invitationList: (sessionId: string, limit: number, offset: number) => [...adminKeys.invitations(sessionId), { limit, offset }],
  users: (sessionId: string) => ['session', sessionId, 'admin', 'users'],
  userList: (sessionId: string, filters: AdminUserFilters) => [...adminKeys.users(sessionId), filters],
  analytics: (sessionId: string, days: number) => ['session', sessionId, 'admin', 'analytics', days],
};

export const assigneeKeys = {
  all: (sessionId: string) => ['session', sessionId, 'assignees'],
};

export const profileKeys = { detail: (sessionId: string) => ['session', sessionId, 'profile'] };
