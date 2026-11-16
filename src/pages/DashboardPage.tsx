import { Link } from 'react-router-dom';
import { AppLayout } from '@/layouts';
import { Card, CardTitle, Badge, Button, Table, TableHead, TableBody, TableRow, TableHeader, TableCell, TableSkeleton, EmptyState, Skeleton } from '@/components/ui';
import { useTickets, useTicketCounts } from '@/hooks';
import { STATUS_LABELS, PRIORITY_LABELS, type TicketStatus, type TicketPriority } from '@/types';
import type { BadgeColor } from '@/components/ui';
import { Can } from '@/components/common';
import { formatRelativeTime } from '@/utils';

const STATUS_BADGE_COLORS: Record<TicketStatus, BadgeColor> = {
  OPEN: 'green',
  IN_PROGRESS: 'blue',
  CLOSED: 'zinc',
};

const PRIORITY_BADGE_COLORS: Record<TicketPriority, BadgeColor> = {
  LOW: 'zinc',
  MEDIUM: 'amber',
  HIGH: 'red',
};

const resolveUserLabel = (user?: { fullName: string; email: string } | null) =>
  user?.fullName || user?.email || 'Unknown user';

const StatCard = ({ title, value, change, changeType, isLoading }: { 
  title: string; 
  value: string | number; 
  change?: string;
  changeType?: 'increase' | 'decrease';
  isLoading?: boolean;
}) => (
  <Card>
    {isLoading ? (
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" rounded="sm" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-3 w-20" rounded="sm" />
      </div>
    ) : (
      <>
        <p className="text-sm font-medium text-[var(--ui-muted)]">{title}</p>
        <p className="mt-2 text-3xl font-bold text-[var(--ui-text)]">{value}</p>
        {change && (
          <p className={`mt-2 text-sm ${changeType === 'increase' ? 'text-emerald-600' : 'text-rose-600'}`}>
            {changeType === 'increase' ? '↑' : '↓'} {change}
          </p>
        )}
      </>
    )}
  </Card>
);

export const DashboardPage = () => {
  const { data: page, isLoading: loadingAll, error: ticketsError } = useTickets({ active: true, limit: 5 });
  const { data: counts, isLoading: loadingCounts, error: countsError } = useTicketCounts();
  const allTickets = page?.data;

  const isLoading = loadingAll || loadingCounts;

  // Calculate stats
  const openCount = counts?.open ?? 0;
  const inProgressCount = counts?.inProgress ?? 0;
  const closedCount = counts?.closed ?? 0;
  const highPriorityCount = counts?.highPriority ?? 0;
  const recentTickets = allTickets ?? [];

  if (ticketsError || countsError) {
    return <AppLayout breadcrumbs={[{ label: 'Dashboard' }]}>
      <EmptyState title="Dashboard unavailable" description="Could not load your ticket summary. Please try again." />
    </AppLayout>;
  }

  return (
    <AppLayout breadcrumbs={[{ label: 'Dashboard' }]}>
      <div className="space-y-6">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--ui-text)]">Dashboard</h1>
            <p className="text-[var(--ui-muted)]">Welcome back! Here's what's happening with your tickets.</p>
          </div>
          <Can permission="tickets:create">
            <Link to="/tickets/new">
              <Button>
                <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Ticket
              </Button>
            </Link>
          </Can>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 stagger-fade">
          <StatCard title="Open Tickets" value={openCount} isLoading={isLoading} />
          <StatCard title="In Progress" value={inProgressCount} isLoading={isLoading} />
          <StatCard title="Resolved" value={closedCount} isLoading={isLoading} />
          <StatCard 
            title="High Priority" 
            value={highPriorityCount}
            isLoading={isLoading}
          />
        </div>

        {/* Recent tickets */}
        <Card padding="none">
          <div className="px-6 py-4 border-b border-[var(--ui-border)] flex items-center justify-between">
            <CardTitle>Recent Active Tickets</CardTitle>
            <Link to="/tickets" className="text-sm text-[var(--ui-primary)] hover:text-[var(--ui-primary-strong)]">
              View all →
            </Link>
          </div>
          
          {isLoading ? (
            <TableSkeleton columns={5} rows={5} />
          ) : recentTickets.length > 0 ? (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Ticket</TableHeader>
                  <TableHeader>Requester</TableHeader>
                  <TableHeader>Status</TableHeader>
                  <TableHeader>Priority</TableHeader>
                  <TableHeader>Created</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {recentTickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell>
                      <Link 
                        to={`/tickets/${ticket.id}`}
                        className="font-medium text-[var(--ui-text)] hover:text-[var(--ui-primary)]"
                      >
                        #{ticket.id} - {ticket.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-[var(--ui-muted)]">
                      {resolveUserLabel(ticket.requester)}
                    </TableCell>
                    <TableCell>
                      <Badge color={STATUS_BADGE_COLORS[ticket.status]}>
                        {STATUS_LABELS[ticket.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge color={PRIORITY_BADGE_COLORS[ticket.priority]}>
                        {PRIORITY_LABELS[ticket.priority]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[var(--ui-muted)]">
                      {formatRelativeTime(ticket.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              title="No active tickets"
              description="Great job! There are no active tickets at the moment."
              action={
                <Can permission="tickets:create">
                  <Link to="/tickets/new">
                    <Button>Create your first ticket</Button>
                  </Link>
                </Can>
              }
            />
          )}
        </Card>
      </div>
    </AppLayout>
  );
};
