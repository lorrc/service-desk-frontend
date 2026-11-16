import type { ReactNode, HTMLAttributes, ThHTMLAttributes, TdHTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { Link } from 'react-router-dom';

export interface TableProps extends HTMLAttributes<HTMLTableElement> {
  children: ReactNode;
}

export const Table = ({ children, className, ...props }: TableProps) => (
  <div className="overflow-x-auto">
    <table
      className={clsx('min-w-full divide-y divide-[var(--ui-border)]', className)}
      {...props}
    >
      {children}
    </table>
  </div>
);

export const TableHead = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className={clsx('bg-[var(--ui-surface-muted)]', className)} {...props}>
    {children}
  </thead>
);

export const TableBody = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody
    className={clsx('divide-y divide-[var(--ui-border)] bg-[var(--ui-surface)]', className)}
    {...props}
  >
    {children}
  </tbody>
);

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  children: ReactNode;
  href?: string;
}

export const TableRow = ({ children, className, href, ...props }: TableRowProps) => {
  const rowClass = clsx(
    href && 'hover:bg-[var(--ui-surface-muted)] cursor-pointer transition-colors',
    className
  );

  if (href) {
    return (
      <tr className={rowClass} {...props}>
        {children}
      </tr>
    );
  }

  return (
    <tr className={rowClass} {...props}>
      {children}
    </tr>
  );
};

export const TableHeader = ({
  children,
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) => (
  <th
    className={clsx(
      'px-6 py-3 text-left text-xs font-medium text-[var(--ui-muted)] uppercase tracking-wider',
      className
    )}
    {...props}
  >
    {children}
  </th>
);

export interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  children: ReactNode;
  href?: string;
}

export const TableCell = ({ children, className, href, ...props }: TableCellProps) => {
  const content = href ? (
    <Link to={href} className="block">
      {children}
    </Link>
  ) : (
    children
  );

  return (
    <td
      className={clsx(
        'px-6 py-4 whitespace-nowrap text-sm text-[var(--ui-text)]',
        className
      )}
      {...props}
    >
      {content}
    </td>
  );
};
