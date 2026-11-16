import type { ReactNode, HTMLAttributes } from 'react';
import { clsx } from 'clsx';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = ({
  children,
  className,
  padding = 'md',
  ...props
}: CardProps) => {
  const paddingStyles = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={clsx(
        'bg-[var(--ui-surface)] rounded-lg border border-[var(--ui-border)] shadow-sm',
        paddingStyles[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

export const CardHeader = ({ children, className }: CardHeaderProps) => (
  <div className={clsx('border-b border-[var(--ui-border)] pb-4 mb-4', className)}>
    {children}
  </div>
);

export const CardTitle = ({ children, className }: CardHeaderProps) => (
  <h3 className={clsx('text-lg font-semibold text-[var(--ui-text)]', className)}>
    {children}
  </h3>
);

export const CardDescription = ({ children, className }: CardHeaderProps) => (
  <p className={clsx('text-sm text-[var(--ui-muted)] mt-1', className)}>{children}</p>
);

export const CardContent = ({ children, className }: CardHeaderProps) => (
  <div className={clsx(className)}>{children}</div>
);

export const CardFooter = ({ children, className }: CardHeaderProps) => (
  <div className={clsx('border-t border-[var(--ui-border)] pt-4 mt-4', className)}>
    {children}
  </div>
);
