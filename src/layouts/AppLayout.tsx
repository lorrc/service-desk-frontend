import { listSearchParams, readTicketFilters } from '@/lib/listState';
import { type ReactNode, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { useAuthStore, useUIStore } from '@/stores';
import { useLogout, useTheme } from '@/hooks';
import { Avatar, Button, Dropdown, DropdownItem, DropdownDivider } from '@/components/ui';
import { Breadcrumbs, Can } from '@/components/common';
import type { BreadcrumbItem } from '@/components/common/Breadcrumbs';

interface AppLayoutProps {
  children: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
}

interface NavItem {
  name: string;
  href: string;
  icon: ReactNode;
  permission?: string;
}

const navigation: NavItem[] = [
  {
    name: 'Dashboard',
    href: '/',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    name: 'Tickets',
    href: '/tickets',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      </svg>
    ),
  },
  {
    name: 'Admin',
    href: '/admin',
    permission: 'admin:access',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
      </svg>
    ),
  },
];

const Sidebar = ({ isOpen }: { isOpen: boolean }) => {
  const location = useLocation();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const visibleItems = navigation.filter(
    (item) => !item.permission || hasPermission(item.permission)
  );

  return (
    <aside
      className={clsx(
        'fixed inset-y-0 left-0 z-40 w-64 bg-[var(--ui-surface)] border-r border-[var(--ui-border)] transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:inset-auto',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 px-6 border-b border-[var(--ui-border)]">
        <div className="h-8 w-8 rounded-lg bg-[var(--ui-primary)] flex items-center justify-center">
          <svg
            className="h-5 w-5 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
            />
          </svg>
        </div>
        <span className="font-bold text-[var(--ui-text)]">Service Desk</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-1">
        {visibleItems.map((item) => {
          const isActive = location.pathname === item.href || 
            (item.href !== '/' && location.pathname.startsWith(item.href));
          
          return (
            <NavLink
              key={item.name}
              to={item.href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[var(--ui-primary-soft)] text-[var(--ui-primary)]'
                  : 'text-[var(--ui-text)] hover:bg-[var(--ui-surface-muted)]'
              )}
            >
              {item.icon}
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      {/* New Ticket Button */}
      <div className="px-4 pb-4">
        <Can permission="tickets:create">
          <Link to="/tickets/new">
            <Button className="w-full">
              <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Ticket
            </Button>
          </Link>
        </Can>
      </div>
    </aside>
  );
};

const Header = ({ onMenuClick }: { onMenuClick: () => void }) => {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const location = useLocation();
  const navigate = useNavigate();
  const setShortcutHelpOpen = useUIStore((state) => state.setShortcutHelpOpen);
  const filters = readTicketFilters(new URLSearchParams(location.pathname === '/tickets' ? location.search : ''));
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] backdrop-blur px-4 sm:px-6">
      {/* Mobile menu button */}
      <button
        onClick={onMenuClick}
        aria-label="Open navigation"
        className="lg:hidden p-2 rounded-md text-[var(--ui-muted)] hover:bg-[var(--ui-surface-muted)]"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Search */}
      <form role="search" className="flex-1 max-w-md flex items-center gap-2" onSubmit={(event) => {
        event.preventDefault();
        const q = new FormData(event.currentTarget).get('q');
        const params = listSearchParams({ ...filters, q: typeof q === 'string' ? q.trim() || undefined : undefined, offset: 0 });
        navigate({ pathname: '/tickets', search: params.toString() });
      }}>
        <div className="relative flex-1">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ui-muted)]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            key={filters.q ?? ''}
            name="q"
            type="search"
            aria-label="Search tickets"
            defaultValue={filters.q}
            maxLength={200}
            placeholder="Search tickets"
            data-search
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text)] placeholder:text-[var(--ui-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ui-ring)]"
          />
        </div>
        <Button variant="outline" size="sm" type="submit">Search</Button>
      </form>

      {/* User menu */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" aria-label="Keyboard shortcuts" onClick={() => setShortcutHelpOpen(true)}><kbd>?</kbd></Button>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--ui-border)] text-[var(--ui-muted)] transition-colors hover:bg-[var(--ui-surface-muted)] hover:text-[var(--ui-text)]"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 4.5a1 1 0 011 1V7a1 1 0 11-2 0V5.5a1 1 0 011-1zm0 12a1 1 0 011 1V19a1 1 0 11-2 0v-1.5a1 1 0 011-1zM7 11a1 1 0 100 2H5.5a1 1 0 100-2H7zm11.5 0a1 1 0 100 2H19a1 1 0 100-2h-.5zM7.8 7.8a1 1 0 011.4 0l.9.9a1 1 0 01-1.4 1.4l-.9-.9a1 1 0 010-1.4zm7.1 7.1a1 1 0 011.4 0l.9.9a1 1 0 01-1.4 1.4l-.9-.9a1 1 0 010-1.4zM16.2 7.8a1 1 0 010 1.4l-.9.9a1 1 0 01-1.4-1.4l.9-.9a1 1 0 011.4 0zm-7.1 7.1a1 1 0 010 1.4l-.9.9a1 1 0 01-1.4-1.4l.9-.9a1 1 0 011.4 0zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" />
            </svg>
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M21 14.5A8.5 8.5 0 1110.5 4a.75.75 0 01.7 1.08A7 7 0 0019.92 14a.75.75 0 011.08.5z" />
            </svg>
          )}
        </button>
        <Dropdown
          trigger={
            <button aria-label="User menu" className="flex items-center gap-2 hover:opacity-80">
              <Avatar name={user?.fullName || user?.email || 'User'} size="sm" />
              <svg className="h-4 w-4 text-[var(--ui-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          }
        >
          <div className="px-4 py-2 border-b border-[var(--ui-border)]">
            <p className="text-sm font-medium text-[var(--ui-text)]">{user?.fullName || 'User'}</p>
            <p className="text-xs text-[var(--ui-muted)]">{user?.email}</p>
            {user?.organizationName && <p className="mt-1 text-xs text-[var(--ui-muted)]">{user.organizationName}</p>}
          </div>
          <DropdownItem onClick={() => navigate('/settings/profile')}>Settings</DropdownItem>
          <DropdownItem onClick={() => setShortcutHelpOpen(true)}>Help</DropdownItem>
          <DropdownDivider />
          <DropdownItem onClick={logout} danger>Sign out</DropdownItem>
        </Dropdown>
      </div>
    </header>
  );
};

export const AppLayout = ({ children, breadcrumbs }: AppLayoutProps) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen);

  return (
    <div className="flex h-screen bg-transparent text-[var(--ui-text)]">
      {/* Mobile menu overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-[var(--ui-overlay)] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <Sidebar isOpen={mobileMenuOpen || isSidebarOpen} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)} />
        
        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8 animate-fade-in-up">
          {breadcrumbs ? (
            <Breadcrumbs items={breadcrumbs} className="mb-4" />
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
};
