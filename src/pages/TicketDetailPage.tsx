import { useState, useRef, type ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { AppLayout } from '@/layouts';
import {
  Button,
  Card,
  Badge,
  Avatar,
  Select,
  Textarea,
  EmptyState,
  Skeleton,
  ConfirmModal,
} from '@/components/ui';
import { ActivityTimeline } from '@/components/tickets/ActivityTimeline';
import { ConnectionStatus, Can } from '@/components/common';
import {
  useTicket,
  useUpdateTicketStatus,
  useComments,
  useCreateComment,
  useTicketEvents,
  useAssignTicket,
  useAssignees,
} from '@/hooks';
import {
  STATUS_LABELS,
  PRIORITY_LABELS,
  VALID_STATUS_TRANSITIONS,
  type TicketStatus,
  type TicketPriority,
} from '@/types';
import type { BadgeColor } from '@/components/ui';
import { useAuthStore } from '@/stores';
import { formatDateTime } from '@/utils';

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

const TicketMetadata = ({ label, value }: { label: string; value: ReactNode }) => (
  <div>
    <dt className="text-sm font-medium text-[var(--ui-muted)]">{label}</dt>
    <dd className="mt-1 text-sm text-[var(--ui-text)]">{value}</dd>
  </div>
);

const TicketDetailContent = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const ticketId = Number(id);

  const { data: ticket, isLoading: ticketLoading, error: ticketError } = useTicket(ticketId);
  const { data: comments = [], isLoading: commentsLoading, isError: commentsError, refetch: refetchComments } = useComments(ticketId);
  const updateStatus = useUpdateTicketStatus();
  const createComment = useCreateComment(ticketId);
  const assignTicket = useAssignTicket();
  const canAssign = useAuthStore((s) => s.hasPermission('tickets:assign'));
  const { data: assignees = [], isLoading: assigneesLoading } = useAssignees(canAssign);

  const currentUserId = useAuthStore((state) => state.user?.id);
  const [externalUpdate, setExternalUpdate] = useState<{ ticketId: number; message: string } | null>(null);
  // Poll ticket events for real-time updates
  const { status: eventStatus } = useTicketEvents({
    ticketId,
    onEvent: (event) => {
      if (event.actorId !== currentUserId) setExternalUpdate({ ticketId, message: `${event.actor?.fullName || event.actor?.email || 'Another user'} updated this ticket.` });
    },
  });

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<{ body: string }>();

  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const submittingComment = useRef(false);
  const onSubmitComment = async (data: { body: string }) => {
    if (!data.body.trim() || submittingComment.current) return;
    submittingComment.current = true;
    try {
      await createComment.mutateAsync(data.body);
      reset();
    } catch {
      // Keep the draft so the user can retry the failed request.
    } finally {
      submittingComment.current = false;
    }
  };

  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!ticket) return;
    if (newStatus === 'CLOSED') { setConfirmClose(true); setIsStatusDropdownOpen(false); return; }
    await updateStatus.mutateAsync({ id: ticket.id, status: newStatus });
    setIsStatusDropdownOpen(false);
  };

  const handleAssigneeChange = async (assigneeId: string) => {
    if (!ticket || !assigneeId || assigneeId === ticket.assigneeId) return;
    await assignTicket.mutateAsync({ id: ticket.id, assigneeId });
  };

  if (ticketLoading) {
    return (
      <AppLayout breadcrumbs={[{ label: 'Tickets', href: '/tickets' }, { label: 'Loading' }]}>
        <div className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex-1 space-y-3">
              <Skeleton className="h-8 w-64" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-20" rounded="full" />
                <Skeleton className="h-6 w-28" rounded="full" />
              </div>
            </div>
            <Skeleton className="h-9 w-40" />
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card>
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-4 h-24 w-full" />
            </Card>
            <Card>
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-4 h-24 w-full" />
            </Card>
            <Card>
              <Skeleton className="h-4 w-24" />
              <div className="mt-4 space-y-3">
                <Skeleton className="h-3 w-32" rounded="sm" />
                <Skeleton className="h-3 w-40" rounded="sm" />
                <Skeleton className="h-3 w-28" rounded="sm" />
              </div>
            </Card>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (ticketError || !ticket) {
    return (
      <AppLayout breadcrumbs={[{ label: 'Tickets', href: '/tickets' }, { label: 'Not found' }]}>
        <EmptyState
          title="Ticket not found"
          description="The ticket you're looking for doesn't exist or you don't have permission to view it."
          action={
            <Button onClick={() => navigate('/tickets')}>Back to Tickets</Button>
          }
        />
      </AppLayout>
    );
  }

  const availableTransitions = VALID_STATUS_TRANSITIONS[ticket.status];
  const requesterLabel = resolveUserLabel(ticket.requester);
  const assigneeLabel = ticket.assigneeId ? resolveUserLabel(ticket.assignee) : 'Unassigned';
  const isMissingAssignee = !!ticket.assigneeId
    && assignees.every((assignee) => assignee.id !== ticket.assigneeId);

  return (
    <AppLayout
      breadcrumbs={[
        { label: 'Tickets', href: '/tickets' },
        { label: `#${ticket.id}` },
      ]}
    >
      <div className="space-y-6">
        {externalUpdate?.ticketId === ticketId && <div role="status" className="flex items-center justify-between rounded-lg border border-[var(--ui-border)] p-3"><p>{externalUpdate.message} Your comment draft has been kept.</p><Button variant="ghost" size="sm" onClick={() => setExternalUpdate(null)}>Dismiss</Button></div>}
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-[var(--ui-text)]">{ticket.title}</h1>
              <ConnectionStatus status={eventStatus} showLabel={false} />
            </div>
            <div className="mt-2 flex items-center gap-3">
              <Badge color={STATUS_BADGE_COLORS[ticket.status]} size="md">
                {STATUS_LABELS[ticket.status]}
              </Badge>
              <Badge color={PRIORITY_BADGE_COLORS[ticket.priority]} size="md">
                {PRIORITY_LABELS[ticket.priority]} Priority
              </Badge>
            </div>
          </div>

          {/* Status change dropdown */}
          <Can permission="tickets:update:status">
            {availableTransitions.length > 0 && (
              <div className="relative">
                <Button
                  variant="outline"
                  onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                >
                  Change Status
                  <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </Button>
                {isStatusDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsStatusDropdownOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-48 bg-[var(--ui-surface)] rounded-lg shadow-lg border border-[var(--ui-border)] z-20">
                      {availableTransitions.map((status) => (
                        <button
                          key={status}
                          onClick={() => void handleStatusChange(status).catch(() => undefined)}
                          disabled={updateStatus.isPending}
                          className="block w-full px-4 py-2 text-left text-sm text-[var(--ui-text)] hover:bg-[var(--ui-surface-muted)] first:rounded-t-lg last:rounded-b-lg"
                        >
                          {STATUS_LABELS[status]}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </Can>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <Card>
              <h2 className="text-lg font-semibold text-[var(--ui-text)] mb-4">Description</h2>
              <p className="text-[var(--ui-text)]/90 whitespace-pre-wrap">
                {ticket.description || 'No description provided.'}
              </p>
            </Card>

            <Card>
              <h2 className="text-lg font-semibold text-[var(--ui-text)] mb-4">Activity & Discussion</h2>
              <ActivityTimeline key={ticketId} ticketId={ticketId} comments={comments} commentsLoading={commentsLoading} commentsError={commentsError} retryComments={() => void refetchComments()} />

              {/* Add comment form */}
              <Can permission="comments:create">
                <form className="mt-6" onSubmit={(event) => { void handleSubmit(onSubmitComment)(event); }} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.nativeEvent.isComposing && !createComment.isPending && !isSubmitting) { event.preventDefault(); event.currentTarget.requestSubmit(); } }}>
                  <Textarea
                    aria-label="Add a comment"
                    placeholder="Add a comment..."
                    rows={3}
                    {...register('body')}
                  />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--ui-muted)]">Ctrl / Cmd + Enter to submit</span>
                    <Button
                      type="submit"
                      isLoading={createComment.isPending || isSubmitting}
                    >
                      Add Comment
                    </Button>
                  </div>
                </form>
              </Can>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <h2 className="text-lg font-semibold text-[var(--ui-text)] mb-4">Details</h2>
              <dl className="space-y-4">
                <TicketMetadata
                  label="Ticket ID"
                  value={<span className="font-mono">#{ticket.id}</span>}
                />
                <TicketMetadata
                  label="Status"
                  value={
                    <Badge color={STATUS_BADGE_COLORS[ticket.status]}>
                      {STATUS_LABELS[ticket.status]}
                    </Badge>
                  }
                />
                <TicketMetadata
                  label="Priority"
                  value={
                    <Badge color={PRIORITY_BADGE_COLORS[ticket.priority]}>
                      {PRIORITY_LABELS[ticket.priority]}
                    </Badge>
                  }
                />
                <TicketMetadata
                  label="Requester"
                  value={
                    <div className="flex items-center gap-2">
                      <Avatar name={requesterLabel} size="sm" />
                      <span>{requesterLabel}</span>
                    </div>
                  }
                />
                <TicketMetadata
                  label="Assignee"
                  value={
                    canAssign ? (
                      <Select
                        aria-label="Assignee"
                        value={ticket.assigneeId ?? ''}
                        onChange={(event) => void handleAssigneeChange(event.target.value).catch(() => undefined)}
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
                            {assigneeLabel}
                          </option>
                        )}
                        {assignees.map((assignee) => (
                          <option key={assignee.id} value={assignee.id}>
                            {assignee.fullName || assignee.email}
                          </option>
                        ))}
                      </Select>
                    ) : ticket.assigneeId ? (
                      <div className="flex items-center gap-2">
                        <Avatar name={assigneeLabel} size="sm" />
                        <span>{assigneeLabel}</span>
                      </div>
                    ) : (
                      <span className="text-[var(--ui-muted)]">Unassigned</span>
                    )
                  }
                />
                <TicketMetadata
                  label="Created"
                  value={formatDateTime(ticket.createdAt)}
                />
                {ticket.updatedAt && (
                  <TicketMetadata
                    label="Last Updated"
                    value={formatDateTime(ticket.updatedAt)}
                  />
                )}
              </dl>
            </Card>
          </div>
        </div>
        <ConfirmModal isOpen={confirmClose} title="Close ticket" description="Closing this ticket is permanent. It cannot be reopened or reassigned." confirmLabel="Close ticket" isPending={updateStatus.isPending} onClose={() => setConfirmClose(false)} onConfirm={() => updateStatus.mutate({ id: ticket.id, status: 'CLOSED' }, { onSuccess: () => setConfirmClose(false) })} />
      </div>
    </AppLayout>
  );
};

export const TicketDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  return <TicketDetailContent key={id} />;
};
