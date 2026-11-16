import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commentsApi } from '@/api';
import { toast, useAuthStore } from '@/stores';
import { commentKeys } from '@/lib/queryKeys';
import type { Comment } from '@/types';

// Fetch comments for a ticket
export const useComments = (ticketId: number) => {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useQuery({
    queryKey: commentKeys.list(sessionId, ticketId),
    queryFn: ({ signal }) => commentsApi.list(ticketId, signal).then((res) => res.data.data),
    enabled: !!ticketId && ticketId > 0,
  });
};

// Create a new comment with optimistic update
export const useCreateComment = (ticketId: number) => {
  const sessionId = useAuthStore((s) => s.sessionId);
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  return useMutation({
    mutationFn: (body: string) =>
      commentsApi.create(ticketId, body).then((res) => res.data),

    // Optimistic update
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: commentKeys.list(sessionId, ticketId) });
      if (useAuthStore.getState().sessionId !== sessionId) throw new Error('Session changed');

      const previousComments = queryClient.getQueryData<Comment[]>(
        commentKeys.list(sessionId, ticketId)
      );

      // Create optimistic comment
      const optimisticComment: Comment = {
        id: `temp-${Date.now()}`,
        ticketId,
        authorId: currentUser?.id ?? '',
        author: currentUser
          ? {
              id: currentUser.id,
              fullName: currentUser.fullName,
              email: currentUser.email,
            }
          : undefined,
        body,
        createdAt: new Date().toISOString(),
      };

      queryClient.setQueryData<Comment[]>(
        commentKeys.list(sessionId, ticketId),
        (old) => [...(old || []), optimisticComment]
      );

      return { sessionId, ticketId, previousComments };
    },

    onError: (_err, _body, context) => {
      if (useAuthStore.getState().sessionId !== context?.sessionId) return;
      if (context?.previousComments) {
        queryClient.setQueryData(
          commentKeys.list(context.sessionId, context.ticketId),
          context.previousComments
        );
      }
      toast.error('Failed to add comment');
    },

    onSettled: (_data, _error, _body, context) => {
      if (!context || useAuthStore.getState().sessionId !== context.sessionId) return;
      queryClient.invalidateQueries({ queryKey: commentKeys.list(context.sessionId, context.ticketId) });
    },

    onSuccess: (_data, _body, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      toast.success('Comment added');
    },
  });
};
