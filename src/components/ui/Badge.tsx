import type { ReactNode } from 'react';
import { clsx } from 'clsx';

export type BadgeColor = 
  | 'gray' 
  | 'red' 
  | 'yellow' 
  | 'green' 
  | 'blue' 
  | 'indigo' 
  | 'purple' 
  | 'pink'
  | 'amber'
  | 'zinc';

export interface BadgeProps {
  children: ReactNode;
  color?: BadgeColor;
  size?: 'sm' | 'md';
  className?: string;
}

const colorStyles: Record<BadgeColor, string> = {
  gray: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-200',
  zinc: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300',
  red: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
  yellow: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  blue: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
  indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-200',
  pink: 'bg-pink-100 text-pink-800 dark:bg-pink-500/20 dark:text-pink-200',
};

export const Badge = ({
  children,
  color = 'gray',
  size = 'sm',
  className,
}: BadgeProps) => {
  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-full',
        colorStyles[color],
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
        className
      )}
    >
      {children}
    </span>
  );
};
