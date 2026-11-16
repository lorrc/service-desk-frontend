import type { TicketStatus } from './ticket';

export type AdminRole = 'admin' | 'agent' | 'customer';

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  roles: AdminRole[];
  isActive: boolean;
  createdAt: string;
  lastActiveAt?: string | null;
}

export interface StatusCount {
  status: TicketStatus;
  count: number;
}

export interface WorkloadItem {
  assigneeId?: string | null;
  fullName: string;
  email: string;
  count: number;
}

export interface VolumePoint {
  day: string;
  createdCount: number;
  resolvedCount: number;
}

export interface AnalyticsOverview {
  statusCounts: StatusCount[];
  workload: WorkloadItem[];
  volume: VolumePoint[];
  mttrHours: number;
}

export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';
export type InvitationEmailStatus = 'queued' | 'sent' | 'failed' | 'not_sent';

export interface Invitation {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  status: InvitationStatus;
  emailStatus: InvitationEmailStatus;
}

export interface CreatedInvitation {
  invitation: Invitation;
  token: string;
}
