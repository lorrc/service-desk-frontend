import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';
import { AppLayout } from '@/layouts';

const tabs = [
  { label: 'Analytics', to: '/admin', end: true },
  { label: 'Users', to: '/admin/users' },
];

export const AdminLayout = () => {
  const location = useLocation();
  const activeTab = tabs.find((tab) =>
    tab.end ? location.pathname === tab.to : location.pathname.startsWith(tab.to)
  );
  const breadcrumbs =
    activeTab && activeTab.to !== '/admin'
      ? [{ label: 'Admin', href: '/admin' }, { label: activeTab.label }]
      : [{ label: 'Admin' }];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ui-text)]">Admin</h1>
          <p className="text-[var(--ui-muted)]">Manage access, permissions, and team insights.</p>
        </div>

        <nav className="flex flex-wrap gap-2 border-b border-[var(--ui-border)]">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                clsx(
                  'px-4 py-2 text-sm font-medium border-b-2 transition-colors',
                  isActive
                    ? 'border-[var(--ui-primary)] text-[var(--ui-primary)]'
                    : 'border-transparent text-[var(--ui-muted)] hover:text-[var(--ui-text)]'
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>

        <Outlet />
      </div>
    </AppLayout>
  );
};
