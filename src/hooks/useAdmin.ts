import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { toast, useAuthStore } from '@/stores';
import type { AdminRole } from '@/types';

import type { AdminUserFilters } from '@/lib/listState';
import { adminKeys } from '@/lib/queryKeys';

export const useAdminUsers = (filters: AdminUserFilters = {}) => {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useQuery({
    queryKey: adminKeys.userList(sessionId, filters),
    queryFn: ({ signal }) => adminApi.users.list(filters, signal).then((res) => res.data),
  });
};

export const useUpdateUserRole = () => {
  const sessionId = useAuthStore((s) => s.sessionId);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: AdminRole }) =>
      adminApi.users.updateRole(id, role),

    onMutate: () => ({ sessionId }),

    onSuccess: (_data, variables, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      if (useAuthStore.getState().user?.id === variables.id) {
        useAuthStore.getState().logout();
        toast.success('Your role changed. Sign in again to continue.');
        return;
      }
      queryClient.invalidateQueries({ queryKey: adminKeys.users(context.sessionId) });
      toast.success('User role updated');
    },

    onError: (_error, _variables, context) => {
      if (useAuthStore.getState().sessionId !== context?.sessionId) return;
      toast.error('Failed to update role');
    },
  });
};

export const useUpdateUserStatus = () => {
  const sessionId = useAuthStore((s) => s.sessionId);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.users.updateStatus(id, isActive),

    onMutate: () => ({ sessionId }),

    onSuccess: (_data, _variables, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      queryClient.invalidateQueries({ queryKey: adminKeys.users(context.sessionId) });
      toast.success('User status updated');
    },

    onError: (_error, _variables, context) => {
      if (useAuthStore.getState().sessionId !== context?.sessionId) return;
      toast.error('Failed to update user status');
    },
  });
};

export const useAdminAnalytics = (days = 30) => {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useQuery({
    queryKey: adminKeys.analytics(sessionId, days),
    queryFn: ({ signal }) => adminApi.analytics.overview(days, signal).then((res) => res.data),
  });
};

export const useResetUserPassword = () => {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useMutation({
    mutationFn: (id: string) => adminApi.users.resetPassword(id).then((res) => res.data),
    onMutate: () => ({ sessionId }),
  });
};
