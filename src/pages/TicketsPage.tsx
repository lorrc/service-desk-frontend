import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/layouts';
import { 
  Button, 
  Input,
  Select, 
  Card, 
  Badge, 
  FilterBar,
  TableSkeleton,
  Table, 
  TableHead, 
  TableBody, 
  TableRow, 
  TableHeader, 
  TableCell,
  EmptyState, Pagination, ConfirmModal,
} from '@/components/ui';
import { useAssignTicket, useAssignees, useTickets, useUpdateTicketStatus, useTicketCounts } from '@/hooks';
import { 
  VALID_STATUS_TRANSITIONS,
  STATUS_LABELS, 
  PRIORITY_LABELS,
  type TicketStatus,
  type TicketPriority,
  type ListTicketsParams,
} from '@/types';
import type { BadgeColor } from '@/components/ui';
import { Can } from '@/components/common';
import { useAuthStore } from '@/stores';
import { formatRelativeTime } from '@/utils';
import { useTicketFilters } from '@/hooks/useListFilters';

const isTicketStatus = (value: string): value is TicketStatus =>
  value === 'OPEN' || value === 'IN_PROGRESS' || value === 'CLOSED';

const isTicketPriority = (value: string): value is TicketPriority =>
  value === 'LOW' || value === 'MEDIUM' || value === 'HIGH';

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

export const TicketsPage = () => {
  const { filters, setFilters } = useTicketFilters();
  const { data: page, isLoading, isFetching, error, refetch } = useTickets(filters);
  const tickets = page?.data;
  const pageNumber = Math.floor((filters.offset ?? 0) / (filters.limit ?? 25)) + 1;
  const { data: counts } = useTicketCounts({ q: filters.q, createdFrom: filters.createdFrom, createdTo: filters.createdTo });
  const userId = useAuthStore((s) => s.user?.id);
  const canUpdateStatus = useAuthStore((s) => s.hasPermission('tickets:update:status'));
  const updateStatus = useUpdateTicketStatus();
  const [closingTicket, setClosingTicket] = useState<number | null>(null);
  const changeStatus = (id: number, status: TicketStatus) => {
    if (status === 'CLOSED') { setClosingTicket(id); return; }
    updateStatus.mutate({ id, status });
  };
  const preset = (values: Partial<ListTicketsParams>) => setFilters((previous) => ({
    ...previous, status: undefined, priority: undefined, assigneeId: undefined, unassigned: undefined, active: undefined, offset: 0, ...values,
  }));

  const assignTicket = useAssignTicket();
  const canAssign = useAuthStore((s) => s.hasPermission('tickets:assign'));
  const { data: assignees = [], isLoading: assigneesLoading } = useAssignees(canAssign);

  const assigneeFilterLabel = filters.unassigned
    ? 'Unassigned only'
    : assigneesLoading
      ? 'Loading assignees...'
      : assignees.length === 0
        ? 'No assignees available'
        : 'All assignees';

  const assigneeNameById = useMemo(() => {
    const map = new Map<string, string>();
    assignees.forEach((assignee) => {
      map.set(assignee.id, assignee.fullName || assignee.email);
    });
    return map;
  }, [assignees]);

  const handleStatusChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFilters((prev) => ({
      ...prev,
      status: value && isTicketStatus(value) ? value : undefined,
      active: value === 'CLOSED' ? undefined : prev.active,
      offset: 0,
    }));
  };

  const handlePriorityChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFilters((prev) => ({
      ...prev,
      priority: value && isTicketPriority(value) ? value : undefined,
      offset: 0,
    }));
  };

  const handleAssigneeFilterChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFilters((prev) => ({
      ...prev,
      assigneeId: value || undefined,
      unassigned: value ? undefined : prev.unassigned,
      offset: 0,
    }));
  };

  const handleUnassignedChange = (e: ChangeEvent<HTMLInputElement>) => {
    const checked = e.target.checked;
    setFilters((prev) => ({
      ...prev,
      unassigned: checked ? true : undefined,
      assigneeId: checked ? undefined : prev.assigneeId,
      offset: 0,
    }));
  };

  const handleCreatedFromChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFilters((prev) => ({
      ...prev,
      createdFrom: value || undefined,
      offset: 0,
    }));
  };

  const handleCreatedToChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFilters((prev) => ({
      ...prev,
      createdTo: value || undefined,
      offset: 0,
    }));
  };

  const handleAssigneeChange = async (ticketId: number, assigneeId: string) => {
    if (!assigneeId) return;
    const ticket = tickets?.find((item) => item.id === ticketId);
    if (ticket && ticket.assigneeId === assigneeId) return;
    await assignTicket.mutateAsync({ id: ticketId, assigneeId });
  };

  return (
    <AppLayout breadcrumbs={[{ label: 'Tickets' }]}>
      <div className="space-y-6">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--ui-text)]">Tickets</h1>
            <p className="text-[var(--ui-muted)]">Manage and track all support tickets</p>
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

        <div className="flex flex-wrap gap-2" aria-label="Ticket views">
          <Button variant="outline" onClick={() => preset({})}>All Tickets {counts ? `(${counts.all})` : ''}</Button>
          {canAssign && <>
            <Button variant="outline" onClick={() => preset({ unassigned: true })}>Unassigned {counts ? `(${counts.unassigned})` : ''}</Button>
            <Button variant="outline" onClick={() => preset({ assigneeId: userId })}>Assigned to Me {counts ? `(${counts.assignedToMe})` : ''}</Button>
          </>}
          <Button variant="outline" onClick={() => preset({ priority: 'HIGH', active: true })}>High Priority {counts ? `(${counts.highPriority})` : ''}</Button>
          <Button variant="outline" onClick={() => preset({ status: 'OPEN' })}>Open {counts ? `(${counts.open})` : ''}</Button>
        </div>
        {/* Filters */}
        <FilterBar actions={<Button variant="ghost" onClick={() => setFilters({ limit: filters.limit, offset: 0 })}>Clear filters</Button>}>
          <div className="w-48">
            <label htmlFor="ticket-status" className="block text-sm font-medium text-[var(--ui-text)] mb-1">
              Status
            </label>
            <Select id="ticket-status" onChange={handleStatusChange} value={filters.status || ''}>
              <option value="">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="CLOSED">Closed</option>
            </Select>
          </div>
          <div className="w-48">
            <label htmlFor="ticket-priority" className="block text-sm font-medium text-[var(--ui-text)] mb-1">
              Priority
            </label>
            <Select id="ticket-priority" onChange={handlePriorityChange} value={filters.priority || ''}>
              <option value="">All Priorities</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </Select>
          </div>
          {canAssign ? (
            <div className="w-60">
              <label className="block text-sm font-medium text-[var(--ui-text)] mb-1">
                Assignee
              </label>
              <Select
                id="ticket-assignee-filter"
                aria-label="Assignee filter"
                onChange={handleAssigneeFilterChange}
                value={filters.assigneeId || ''}
                disabled={assigneesLoading || assignees.length === 0 || filters.unassigned === true}
              >
                <option value="">{assigneeFilterLabel}</option>
                {assignees.map((assignee) => (
                  <option key={assignee.id} value={assignee.id}>
                    {assignee.fullName || assignee.email}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
          {canAssign ? (
            <div className="flex items-center gap-2 pt-6">
              <input
                aria-label="Unassigned only"
                type="checkbox"
                className="h-4 w-4 rounded border-[var(--ui-border)] text-[var(--ui-primary)] focus:ring-[var(--ui-ring)]"
                checked={filters.unassigned === true}
                onChange={handleUnassignedChange}
              />
              <span className="text-sm text-[var(--ui-text)]">Unassigned only</span>
            </div>
          ) : null}
          <div className="w-44">
            <label htmlFor="ticket-created-from" className="block text-sm font-medium text-[var(--ui-text)] mb-1">
              Created from
            </label>
            <Input
              id="ticket-created-from"
              type="date"
              value={filters.createdFrom || ''}
              onChange={handleCreatedFromChange}
            />
          </div>
          <div className="w-44">
            <label htmlFor="ticket-created-to" className="block text-sm font-medium text-[var(--ui-text)] mb-1">
              Created to
            </label>
            <Input
              id="ticket-created-to"
              type="date"
              value={filters.createdTo || ''}
              onChange={handleCreatedToChange}
            />
          </div>
        </FilterBar>

        {/* Tickets table */}
        <Card padding="none">
          {isLoading ? (
            <TableSkeleton columns={7} rows={6} />
          ) : error ? (
            <div className="p-6 text-center text-[var(--ui-danger)]">
              Failed to load tickets. <Button variant="outline" onClick={() => void refetch()}>Retry</Button>
            </div>
          ) : tickets && tickets.length > 0 ? (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>ID</TableHeader>
                  <TableHeader>Title</TableHeader>
                  <TableHeader>Status</TableHeader>
                  <TableHeader>Priority</TableHeader>
                  <TableHeader>Assignee</TableHeader>
                  <TableHeader>Created</TableHeader>
                  <TableHeader>Updated</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {tickets.map((ticket) => {
                  const assigneeLabel = ticket.assigneeId
                    ? assigneeNameById.get(ticket.assigneeId) || resolveUserLabel(ticket.assignee)
                    : undefined;
                  const isMissingAssignee = !!ticket.assigneeId
                    && !assigneeNameById.get(ticket.assigneeId);

                  return (
                    <TableRow key={ticket.id} className="hover:bg-[var(--ui-surface-muted)]">
                    <TableCell className="font-mono text-[var(--ui-muted)]">
                      #{ticket.id}
                    </TableCell>
                    <TableCell>
                      <Link
                        to={`/tickets/${ticket.id}`}
                        className="font-medium text-[var(--ui-text)] hover:text-[var(--ui-primary)]"
                      >
                        {ticket.title}
                      </Link>
                      {ticket.description && (
                        <p className="text-sm text-[var(--ui-muted)] truncate max-w-md">
                          {ticket.description}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {canUpdateStatus && VALID_STATUS_TRANSITIONS[ticket.status].length > 0 ? <Select aria-label={`Status for ticket ${ticket.id}`} value={ticket.status} disabled={updateStatus.isPending} onChange={(event) => { if (isTicketStatus(event.target.value)) changeStatus(ticket.id, event.target.value); }}>
                        <option value={ticket.status}>{STATUS_LABELS[ticket.status]}</option>
                        {VALID_STATUS_TRANSITIONS[ticket.status].map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                      </Select> : <Badge color={STATUS_BADGE_COLORS[ticket.status]}>{STATUS_LABELS[ticket.status]}</Badge>}
                    </TableCell>
                    <TableCell>
                      <Badge color={PRIORITY_BADGE_COLORS[ticket.priority]}>
                        {PRIORITY_LABELS[ticket.priority]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {canAssign ? (
                        <Select
                          className="min-w-[180px]"
                          aria-label={`Assignee for ticket ${ticket.id}`}
                          value={ticket.assigneeId ?? ''}
                          onChange={(event) => void handleAssigneeChange(ticket.id, event.target.value).catch(() => undefined)}
                          disabled={ticket.status === 'CLOSED' || assigneesLoading || assignTicket.isPending || assignees.length === 0}
                        >
                          <option value="" disabled>
                            {assigneesLoading
                              ? 'Loading assignees...'
                              : assignees.length === 0
                                ? 'No assignees available'
                                : 'Unassigned'}
                          </option>
                          {isMissingAssignee && ticket.assigneeId && (
                            <option value={ticket.assigneeId}>
                              {assigneeLabel ?? 'Unknown user'}
                            </option>
                          )}
                          {assignees.map((assignee) => (
                            <option key={assignee.id} value={assignee.id}>
                              {assignee.fullName || assignee.email}
                            </option>
                          ))}
                        </Select>
                      ) : ticket.assigneeId ? (
                        <span className="text-[var(--ui-text)]">
                          {assigneeLabel ?? 'Unknown user'}
                        </span>
                      ) : (
                        <span className="text-[var(--ui-muted)]">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell className="text-[var(--ui-muted)] whitespace-nowrap">
                      {formatRelativeTime(ticket.createdAt)}
                    </TableCell>
                    <TableCell className="text-[var(--ui-muted)] whitespace-nowrap">
                      {formatRelativeTime(ticket.updatedAt)}
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              icon={
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              }
              title="No tickets found"
              description="Try changing your filters or create a new support ticket."
              action={
                <Can permission="tickets:create">
                  <Link to="/tickets/new">
                    <Button>Create Ticket</Button>
                  </Link>
                </Can>
              }
            />
          )}
        </Card>

        <Pagination page={pageNumber} limit={filters.limit ?? 25} count={tickets?.length ?? 0} hasMore={page?.pagination.hasMore ?? false} isPending={isFetching}
          onPageChange={(next) => setFilters((previous) => ({ ...previous, offset: (next - 1) * (previous.limit ?? 25) }))}
          onLimitChange={(limit) => setFilters((previous) => ({ ...previous, limit, offset: 0 }))} />
        <ConfirmModal isOpen={closingTicket !== null} title="Close ticket" description="Closing this ticket is permanent. It cannot be reopened or reassigned." confirmLabel="Close ticket" isPending={updateStatus.isPending} onClose={() => setClosingTicket(null)} onConfirm={() => {
          if (closingTicket !== null) updateStatus.mutate({ id: closingTicket, status: 'CLOSED' }, { onSuccess: () => setClosingTicket(null) });
        }} />
      </div>
    </AppLayout>
  );
};
