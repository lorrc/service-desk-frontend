// User types matching backend domain/user.go

export interface UserInfo {
  id: string;
  fullName: string;
  email: string;
}

export interface User {
  id: string;
  organizationId: string;
  organizationName?: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface Assignee {
  id: string;
  fullName: string;
  email: string;
}

export interface AuthTokenPayload {
  user_id: string;
  org_id: string;
  exp: number;
  sub: string;
}

// Request/Response types matching backend auth_handler.go
export interface LoginRequest {
  email: string;
  password: string;
}

interface RegisterAccount {
  fullName: string;
  email: string;
  password: string;
}

export type RegisterRequest = RegisterAccount & (
  | { organizationName: string; invitationToken?: never }
  | { invitationToken: string; organizationName?: never }
);

export interface InvitationPreview {
  organizationName: string;
  email: string;
  expiresAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Profile extends User {
  isActive: boolean;
  lastSignInAt: string | null;
  roles: string[];
  permissions: string[];
}
