// Comment types matching backend domain/comments.go

import type { UserInfo } from './user';

export interface Comment {
  id: string;
  ticketId: number;
  authorId: string;
  author?: UserInfo;
  body: string;
  createdAt: string;
}

// Request types matching backend comment_handler.go
export interface CreateCommentRequest {
  body: string;
}
