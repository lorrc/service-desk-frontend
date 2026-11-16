import { forwardRef, type SelectHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, children, ...props }, ref) => {
    return (
      <select
        className={clsx(
          'block w-full rounded-lg border px-3 py-2 text-sm shadow-sm transition-colors',
          'bg-[var(--ui-surface)] text-[var(--ui-text)]',
          'focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-[var(--ui-ring)]',
          error
            ? 'border-[var(--ui-danger)] text-[var(--ui-text)] focus:border-[var(--ui-danger)]'
            : 'border-[var(--ui-border)] focus:border-[var(--ui-ring)]',
          'disabled:cursor-not-allowed disabled:bg-[var(--ui-surface-muted)] disabled:text-[var(--ui-muted)]',
          className
        )}
        ref={ref}
        {...props}
      >
        {children}
      </select>
    );
  }
);

Select.displayName = 'Select';
