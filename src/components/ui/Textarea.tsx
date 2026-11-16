import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <textarea
        className={clsx(
          'block w-full rounded-lg border px-3 py-2 text-sm shadow-sm transition-colors',
          'bg-[var(--ui-surface)] text-[var(--ui-text)] placeholder:text-[var(--ui-muted)]',
          'focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-[var(--ui-ring)]',
          error
            ? 'border-[var(--ui-danger)] text-[var(--ui-text)] focus:border-[var(--ui-danger)]'
            : 'border-[var(--ui-border)] focus:border-[var(--ui-ring)]',
          'disabled:cursor-not-allowed disabled:bg-[var(--ui-surface-muted)] disabled:text-[var(--ui-muted)]',
          'resize-none',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
