// Ticket types matching backend domain/ticket.go

import type { UserInfo } from './user';

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Ticket {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  requesterId: string;
  requester?: UserInfo;
  assigneeId?: string | null;
  assignee?: UserInfo | null;
  createdAt: string;
  updatedAt?: string | null;
  closedAt?: string | null;
}

// Valid state transitions from backend domain/ticket.go
export const VALID_STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ['IN_PROGRESS', 'CLOSED'],
  IN_PROGRESS: ['OPEN', 'CLOSED'],
  CLOSED: [],
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  CLOSED: 'Closed',
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

export const STATUS_COLORS: Record<TicketStatus, string> = {
  OPEN: 'green',
  IN_PROGRESS: 'blue',
  CLOSED: 'zinc',
};

export const PRIORITY_COLORS: Record<TicketPriority, string> = {
  LOW: 'zinc',
  MEDIUM: 'amber',
  HIGH: 'red',
};

// Request/Response types
export interface CreateTicketRequest {
  title: string;
  description: string;
  priority: TicketPriority;
}

export interface UpdateStatusRequest {
  status: TicketStatus;
}

export interface AssignTicketRequest {
  assigneeId: string;
}

export interface ListTicketsParams {
  q?: string;
  active?: boolean;
  limit?: number;
  offset?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  assigneeId?: string;
  unassigned?: boolean;
  createdFrom?: string;
  createdTo?: string;
}

export interface TicketCounts {
  all: number;
  unassigned: number;
  assignedToMe: number;
  open: number;
  inProgress: number;
  closed: number;
  highPriority: number;
}
