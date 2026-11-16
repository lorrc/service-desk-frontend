import { Fragment, type ReactNode } from 'react';
import { Menu, MenuButton, MenuItem, MenuItems, Transition } from '@headlessui/react';
import { clsx } from 'clsx';

export interface DropdownProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
}

export const Dropdown = ({ trigger, children, align = 'right' }: DropdownProps) => {
  return (
    <Menu as="div" className="relative inline-block text-left">
      <MenuButton as={Fragment}>{trigger}</MenuButton>
      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="transform opacity-0 scale-95"
        enterTo="transform opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="transform opacity-100 scale-100"
        leaveTo="transform opacity-0 scale-95"
      >
        <MenuItems
          className={clsx(
            'absolute z-10 mt-2 w-56 origin-top-right rounded-lg bg-[var(--ui-surface)] shadow-lg ring-1 ring-[var(--ui-border)] focus:outline-none',
            align === 'left' ? 'left-0' : 'right-0'
          )}
        >
          <div className="py-1">{children}</div>
        </MenuItems>
      </Transition>
    </Menu>
  );
};

export interface DropdownItemProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
}

export const DropdownItem = ({
  children,
  onClick,
  disabled,
  danger,
}: DropdownItemProps) => {
  return (
    <MenuItem disabled={disabled}>
      {({ focus }) => (
        <button
          onClick={onClick}
          disabled={disabled}
          className={clsx(
            'flex w-full items-center px-4 py-2 text-sm',
            focus && 'bg-[var(--ui-surface-muted)]',
            danger ? 'text-[var(--ui-danger)]' : 'text-[var(--ui-text)]',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {children}
        </button>
      )}
    </MenuItem>
  );
};

export const DropdownDivider = () => (
  <div className="border-t border-[var(--ui-border)] my-1" />
);
