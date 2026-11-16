import type { HTMLAttributes, ReactNode } from 'react';
import { clsx } from 'clsx';
import { Card } from './Card';

export interface FilterBarProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  actions?: ReactNode;
}

export const FilterBar = ({ children, actions, className, ...props }: FilterBarProps) => (
  <Card className={clsx(className)} {...props}>
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        {children}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  </Card>
);
