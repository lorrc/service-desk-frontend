import { Button } from './Button';
import { Select } from './Select';

interface PaginationProps {
  page: number;
  limit: number;
  count: number;
  hasMore: boolean;
  isPending?: boolean;
  label?: string;
  pageSizeLabel?: string;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

export const Pagination = ({ page, limit, count, hasMore, isPending = false, label = 'Pagination', pageSizeLabel = 'Results per page', onPageChange, onLimitChange }: PaginationProps) => (
  <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3 py-4">
    <p className="text-sm text-[var(--ui-muted)]" aria-live="polite">
      {count > 0 ? `Showing ${(page - 1) * limit + 1}–${(page - 1) * limit + count}` : 'No results on this page'} · Page {page}
    </p>
    <label className="flex items-center gap-2 text-sm">{pageSizeLabel}
      <Select value={limit} onChange={(event) => onLimitChange(Number(event.target.value))} disabled={isPending}>
        <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
      </Select>
    </label>
    <div className="flex gap-2">
      <Button variant="outline" size="sm" disabled={page <= 1 || isPending} onClick={() => onPageChange(1)}>First</Button>
      <Button variant="outline" size="sm" disabled={page <= 1 || isPending} onClick={() => onPageChange(page - 1)}>Previous</Button>
      <Button variant="outline" size="sm" disabled={!hasMore || isPending} onClick={() => onPageChange(page + 1)}>Next</Button>
    </div>
  </nav>
);
