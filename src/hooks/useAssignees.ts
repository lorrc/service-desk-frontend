import { useQuery } from '@tanstack/react-query';
import { assigneesApi } from '@/api';
import type { Assignee } from '@/types';

import { assigneeKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/stores';

export const useAssignees = (enabled: boolean) => {
  const sessionId = useAuthStore((s) => s.sessionId);
  return useQuery<Assignee[]>({
    queryKey: assigneeKeys.all(sessionId),
    queryFn: ({ signal }) => assigneesApi.list(signal).then((res) => res.data.data),
    enabled,
  });
};
