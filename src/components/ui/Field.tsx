import type { ReactNode, LabelHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface FieldProps {
  children: ReactNode;
  className?: string;
  error?: string;
}

export const Field = ({ children, className, error }: FieldProps) => (
  <div className={clsx('space-y-1', className)}>
    {children}
    {error && (
      <p className="text-sm text-[var(--ui-danger)]" role="alert">
        {error}
      </p>
    )}
  </div>
);

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children: ReactNode;
  required?: boolean;
}

export const Label = ({ children, className, required, ...props }: LabelProps) => (
  <label
    className={clsx('block text-sm font-medium text-[var(--ui-text)]', className)}
    {...props}
  >
    {children}
    {required && <span className="text-[var(--ui-danger)] ml-1">*</span>}
  </label>
);

export interface FieldsetProps {
  children: ReactNode;
  legend?: string;
  className?: string;
}

export const Fieldset = ({ children, legend, className }: FieldsetProps) => (
  <fieldset className={clsx('space-y-4', className)}>
    {legend && (
      <legend className="text-base font-semibold text-[var(--ui-text)]">{legend}</legend>
    )}
    {children}
  </fieldset>
);
