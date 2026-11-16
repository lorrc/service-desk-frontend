// API response types
import type { Comment } from './comment';
import type { UserInfo } from './user';
import type { Ticket } from './ticket';

export interface ApiError {
  error: string;
  code?: string;
  fields?: Record<string, string[]>;
}

export interface MessageResponse {
  message: string;
}

export interface PermissionsResponse {
  permissions: string[];
}

export interface ListResponse<T> {
  data: T[];
  count: number;
}

// Ticket event types matching backend domain/events.go
export type TicketEventType =
  | 'COMMENT_ADDED'
  | 'STATUS_UPDATED'
  | 'TICKET_CREATED'
  | 'TICKET_ASSIGNED';

export type TicketEvent = { actor?: UserInfo; assignee?: UserInfo } & (
  | {
      id: number;
      ticketId: number;
      type: 'COMMENT_ADDED';
      payload: Comment;
      actorId: string;
      createdAt: string;
    }
  | {
      id: number;
      ticketId: number;
      type: 'STATUS_UPDATED' | 'TICKET_CREATED' | 'TICKET_ASSIGNED';
      payload: Ticket;
      actorId: string;
      createdAt: string;
    });

export interface TicketEventFeedResponse {
  data: TicketEvent[];
  nextCursor?: number;
  hasMore: boolean;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        limit: number;
        offset: number;
        totalCount?: number;
        hasMore: boolean;
    };
}
