import type { PaginatedResponse } from '../types/api';

export const paginationState = (page: PaginatedResponse<unknown> | undefined, offset: number) => ({
  visible: offset > 0 || (page?.data.length ?? 0) > 0,
  canPrevious: offset > 0,
  canNext: page?.pagination.hasMore ?? false,
});
