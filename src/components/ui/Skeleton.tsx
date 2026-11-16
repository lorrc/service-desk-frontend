import type { HTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}

const roundedMap: Record<NonNullable<SkeletonProps['rounded']>, string> = {
  sm: 'rounded-md',
  md: 'rounded-lg',
  lg: 'rounded-xl',
  full: 'rounded-full',
};

export const Skeleton = ({ className, rounded = 'md', ...props }: SkeletonProps) => (
  <div
    className={clsx(
      'animate-pulse bg-[var(--ui-surface-muted)]/80',
      roundedMap[rounded],
      className
    )}
    {...props}
  />
);

export interface TableSkeletonProps {
  rows?: number;
  columns?: number;
}

export const TableSkeleton = ({ rows = 5, columns = 5 }: TableSkeletonProps) => {
  const template = `repeat(${columns}, minmax(0, 1fr))`;

  return (
    <div className="px-6 py-4 space-y-4">
      <div className="grid gap-4" style={{ gridTemplateColumns: template }}>
        {Array.from({ length: columns }, (_, index) => (
          <Skeleton key={`header-${index}`} className="h-3 w-24" rounded="sm" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <div key={`row-${rowIndex}`} className="grid gap-4" style={{ gridTemplateColumns: template }}>
          {Array.from({ length: columns }, (_, colIndex) => (
            <Skeleton key={`cell-${rowIndex}-${colIndex}`} className="h-3 w-full" rounded="sm" />
          ))}
        </div>
      ))}
    </div>
  );
};
