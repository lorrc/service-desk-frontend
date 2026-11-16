import type { ListTicketsParams, TicketPriority, TicketStatus } from '@/types/ticket';
import type { AdminRole } from '@/types/admin';

const positiveInteger = (value: string | null, fallback: number) => {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
};
const status = (value: string | null): TicketStatus | undefined => value === 'OPEN' || value === 'IN_PROGRESS' || value === 'CLOSED' ? value : undefined;
const priority = (value: string | null): TicketPriority | undefined => value === 'LOW' || value === 'MEDIUM' || value === 'HIGH' ? value : undefined;
const role = (value: string | null): AdminRole | undefined => value === 'admin' || value === 'agent' || value === 'customer' ? value : undefined;
const date = (value: string | null) => value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value ? value : undefined;
const uuid = (value: string | null) => value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : undefined;

export const readPage = (params: URLSearchParams) => {
  const requestedLimit = positiveInteger(params.get('limit'), 25);
  const limit = [10, 25, 50].includes(requestedLimit) ? requestedLimit : 25;
  const page = Math.min(positiveInteger(params.get('page'), 1), Math.floor(2147483647 / limit) + 1);
  return { page, limit, offset: (page - 1) * limit };
};
export const readTicketFilters = (params: URLSearchParams): ListTicketsParams => {
  const { limit, offset } = readPage(params);
  const unassigned = params.get('unassigned') === 'true' || undefined;
  const selectedStatus = status(params.get('status'));
  return {
    limit, offset, q: params.get('q')?.trim().slice(0, 200) || undefined,
    status: selectedStatus, priority: priority(params.get('priority')),
    assigneeId: unassigned ? undefined : uuid(params.get('assigneeId')), unassigned,
    createdFrom: date(params.get('createdFrom')), createdTo: date(params.get('createdTo')),
    active: selectedStatus === 'CLOSED' ? undefined : params.get('active') === 'true' || undefined,
  };
};
export interface AdminUserFilters { limit?: number; offset?: number; q?: string; role?: AdminRole; isActive?: boolean }
export const readAdminFilters = (params: URLSearchParams): AdminUserFilters => {
  const { limit, offset } = readPage(params);
  return { limit, offset, q: params.get('q')?.trim().slice(0, 200) || undefined, role: role(params.get('role')), isActive: params.get('isActive') === 'true' ? true : params.get('isActive') === 'false' ? false : undefined };
};
export const listSearchParams = (filters: ListTicketsParams | AdminUserFilters) => {
  const params = new URLSearchParams();
  const limit = filters.limit ?? 25;
  const page = Math.floor((filters.offset ?? 0) / limit) + 1;
  if (page > 1) params.set('page', String(page));
  if (limit !== 25) params.set('limit', String(limit));
  for (const [key, value] of Object.entries(filters)) {
    if (key !== 'limit' && key !== 'offset' && value !== undefined && value !== '') params.set(key, String(value));
  }
  params.sort();
  return params;
};
