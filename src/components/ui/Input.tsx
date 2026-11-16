import { forwardRef, type InputHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, type = 'text', ...props }, ref) => {
    return (
      <input
        type={type}
        className={clsx(
          'block w-full rounded-lg border px-3 py-2 text-sm shadow-sm transition-colors',
          'bg-[var(--ui-surface)] text-[var(--ui-text)] placeholder:text-[var(--ui-muted)]',
          'focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-[var(--ui-ring)]',
          error
            ? 'border-[var(--ui-danger)] text-[var(--ui-text)] focus:border-[var(--ui-danger)]'
            : 'border-[var(--ui-border)] focus:border-[var(--ui-ring)]',
          'disabled:cursor-not-allowed disabled:bg-[var(--ui-surface-muted)] disabled:text-[var(--ui-muted)]',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
